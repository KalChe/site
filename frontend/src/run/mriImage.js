import { count } from '../format';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// a canvas past its browser's size limit reads back blank
const MAX_PIXELS = 4096 * 4096;
const MAX_SIDE = 8192;

export function isPng(bytes) {
  return PNG_SIGNATURE.every((value, index) => bytes[index] === value);
}

export function toGray(rgba, width, height, weights) {
  const gray = new Uint8Array(width * height);

  for (let i = 0; i < gray.length; i++) {
    const r = rgba[4 * i];
    const g = rgba[4 * i + 1];
    const b = rgba[4 * i + 2];
    const total = r * weights.r + g * weights.g + b * weights.b + weights.add;

    gray[i] = total >> weights.shift;
  }

  return gray;
}

function roundHalfEven(value) {
  const floor = Math.floor(value);
  const rest = value - floor;

  if (rest > 0.5) return floor + 1;
  if (rest < 0.5) return floor;

  return floor % 2 === 0 ? floor : floor + 1;
}

// two source pixels and their weights per output pixel
export function axisTaps(source, target, zeroAtEdges, one) {
  const scale = 1 / (target / source);
  const taps = { i0: [], i1: [], w0: [], w1: [] };

  for (let d = 0; d < target; d++) {
    // opencv keeps the position and the fraction in float32
    const pos = Math.fround((d + 0.5) * scale - 0.5);
    const first = Math.floor(pos);

    let frac = Math.fround(pos - first);
    if (zeroAtEdges && (first < 0 || first >= source - 1)) frac = 0;

    taps.w1.push(roundHalfEven(frac * one));
    taps.w0.push(roundHalfEven(Math.fround(1 - frac) * one));
    taps.i0.push(Math.min(Math.max(first, 0), source - 1));
    taps.i1.push(Math.min(Math.max(first + 1, 0), source - 1));
  }

  return taps;
}

function halve(gray, width, outWidth, outHeight) {
  const out = new Uint8Array(outWidth * outHeight);

  for (let y = 0; y < outHeight; y++) {
    for (let x = 0; x < outWidth; x++) {
      const at = 2 * y * width + 2 * x;
      const total = gray[at] + gray[at + 1] + gray[at + width] + gray[at + width + 1];

      out[y * outWidth + x] = (total + 2) >> 2;
    }
  }

  return out;
}

// same integers as cv2.resize, see the manifest's steps
export function resizeLinear(gray, width, height, resize) {
  const outWidth = resize.width;
  const outHeight = resize.height;

  if (width === outWidth && height === outHeight) return gray.slice();
  if (width === 2 * outWidth && height === 2 * outHeight) {
    return halve(gray, width, outWidth, outHeight);
  }

  const h = axisTaps(width, outWidth, true, resize.coef_one);
  const v = axisTaps(height, outHeight, false, resize.coef_one);

  // horizontal pass over every source row, kept as integers
  const rows = new Int32Array(height * outWidth);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < outWidth; x++) {
      const left = gray[y * width + h.i0[x]] * h.w0[x];
      const right = gray[y * width + h.i1[x]] * h.w1[x];

      rows[y * outWidth + x] = left + right;
    }
  }

  // vertical pass, shifts as in the manifest's steps
  const out = new Uint8Array(outWidth * outHeight);
  for (let y = 0; y < outHeight; y++) {
    for (let x = 0; x < outWidth; x++) {
      const a = rows[v.i0[y] * outWidth + x] >> 4;
      const b = rows[v.i1[y] * outWidth + x] >> 4;

      out[y * outWidth + x] = (((v.w0[y] * a) >> 16) + ((v.w1[y] * b) >> 16) + 2) >> 2;
    }
  }

  return out;
}

// rgba at the file's size in, gray at the model's size out
export function modelPixels(rgba, width, height, png, spec) {
  const weights = png ? spec.gray.png : spec.gray.other;
  const gray = toGray(rgba, width, height, weights);

  return resizeLinear(gray, width, height, spec.resize);
}

function megapixels(pixels) {
  return (pixels / 1e6).toFixed(1);
}

export const sizeLimit =
  `This page reads images of up to ${megapixels(MAX_PIXELS)} megapixels ` +
  `and ${count(MAX_SIDE)} pixels on a side.`;

// null when the page can read an image of this size
export function sizeProblem(width, height) {
  const fits = width <= MAX_SIDE && height <= MAX_SIDE && width * height <= MAX_PIXELS;
  if (fits) return null;

  const size = `${count(width)} x ${count(height)} pixels`;

  return `It is too large: ${size} is ${megapixels(width * height)} megapixels. ${sizeLimit}`;
}

// browser only, the canvas reads pixels and never scales
export async function decodeImage(file) {
  const bitmap = await createImageBitmap(file, {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });

  const problem = sizeProblem(bitmap.width, bitmap.height);
  if (problem) {
    bitmap.close();
    throw new Error(problem);
  }

  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);

  return { rgba: pixels.data, width: canvas.width, height: canvas.height };
}

// some privacy settings change what a canvas reads back
export function canvasReadsExactly() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;

  const context = canvas.getContext('2d', { willReadFrequently: true });
  const written = context.createImageData(16, 16);

  for (let i = 0; i < written.data.length; i++) {
    written.data[i] = i % 4 === 3 ? 255 : (i * 7) % 256;
  }
  context.putImageData(written, 0, 0);

  const read = context.getImageData(0, 0, 16, 16).data;

  return written.data.every((value, index) => read[index] === value);
}
