import { isPng, modelPixels } from './mriImage';
import { runBatch } from './runtime';

// decode turns a file into rgba pixels at the file's own size
export async function runMri(session, manifest, files, decode, onProgress) {
  const spec = manifest.preprocessing;
  const shape = [1, ...manifest.input.shape.slice(1)];
  const results = [];

  for (const file of files) {
    const result = { name: file.name, probabilities: null, error: null };

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const image = await decode(file);
      const pixels = modelPixels(image.rgba, image.width, image.height, isPng(bytes), spec);
      const output = await runBatch(session, Float32Array.from(pixels), shape);

      result.width = image.width;
      result.height = image.height;
      result.probabilities = Array.from(output);
    } catch (error) {
      result.error = `This file could not be read as an image. ${error.message}`;
    }

    results.push(result);
    if (onProgress) await onProgress(results.length);
  }

  return results;
}
