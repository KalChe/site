import { openSession } from './runtime';
import { sha256Hex } from './sha256';

// an unnamed free size arrives as a huge number
function sizeText(size) {
  return typeof size === 'number' && size > 2 ** 31 ? 'any' : size;
}

export function shapeText(shape) {
  return `[${shape.map(sizeText).join(', ')}]`;
}

// a model from elsewhere may take something other than a tensor
function inputText(session) {
  const input = session.inputMetadata[0];

  return input && input.isTensor ? shapeText(input.shape) : 'that is not a tensor';
}

// a named size, such as the batch, fits any size
function shapeFits(found, wanted) {
  if (found.length !== wanted.length) return false;

  return wanted.every((size, index) => {
    const both = typeof size === 'number' && typeof found[index] === 'number';
    return !both || size === found[index];
  });
}

export function fitsManifest(session, manifest) {
  if (session.inputNames.length !== 1) return false;

  const input = session.inputMetadata[0];
  const output = session.outputMetadata[0];
  if (!input.isTensor || !output.isTensor) return false;
  if (input.type !== manifest.input.dtype) return false;

  return (
    shapeFits(input.shape, manifest.input.shape) && shapeFits(output.shape, manifest.output.shape)
  );
}

function failed(message) {
  return { status: 'error', message };
}

// says what a dropped file is and opens it if it can run
export async function openModelFile(file, manifests, chosen) {
  const name = file.name.toLowerCase();

  if (name.endsWith('.pt') || name.endsWith('.pth')) {
    return failed(
      `${file.name} is a PyTorch checkpoint. Browsers cannot run PyTorch checkpoints. ` +
        `Download ${chosen.file} in step 1 and drop that file here.`,
    );
  }

  return openModelBytes(new Uint8Array(await file.arrayBuffer()), file.name, manifests, chosen);
}

// the same checks for a file the page fetched itself
export async function openModelBytes(bytes, fileName, manifests, chosen) {
  const name = fileName.toLowerCase();
  const sha256 = await sha256Hex(bytes);
  const known = manifests.find((manifest) => manifest.sha256 === sha256);

  if (!known && !name.endsWith('.onnx')) {
    return failed(`${fileName} is not an .onnx file. Drop the ${chosen.file} file from step 1.`);
  }

  let session;
  try {
    session = await openSession(bytes);
  } catch {
    // a published file is sound, so the fault is in the runtime
    if (known) {
      return failed(
        `The model runtime did not start, so ${fileName} was not opened. Reload the page ` +
          `and try again. If it keeps failing, the runtime files did not reach this browser ` +
          `or the browser cannot run them.`,
      );
    }

    return failed(
      `${fileName} could not be opened as an ONNX model. It may be damaged, or it is not ` +
        `an ONNX file. Download ${chosen.file} in step 1 and drop that file here.`,
    );
  }

  if (known) {
    return { status: 'verified', manifest: known, session, sha256, fileName };
  }

  if (!fitsManifest(session, chosen)) {
    const found = inputText(session);
    const wanted = shapeText(chosen.input.shape);
    await session.release();

    return failed(
      `${fileName} is not a file published on this site, and its input ${found} does not ` +
        `fit ${chosen.name}, which takes ${wanted}.`,
    );
  }

  return { status: 'unverified', manifest: chosen, session, sha256, fileName };
}
