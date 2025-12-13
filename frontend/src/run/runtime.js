import * as ort from 'onnxruntime-web/wasm';

// one thread works without cross-origin isolation headers
ort.env.wasm.numThreads = 1;

// the wasm files come from this site, see copy-ort.mjs
if (typeof document !== 'undefined') {
  ort.env.wasm.wasmPaths = `${window.location.origin}/ort/${ort.env.versions.web}/`;
}

export const runtimeVersion = ort.env.versions.web;

export function openSession(bytes) {
  return ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
}

// runs one batch and gives back the flat output values
export async function runBatch(session, data, shape) {
  const input = new ort.Tensor('float32', data, shape);
  const outputs = await session.run({ [session.inputNames[0]]: input });

  return outputs[session.outputNames[0]].data;
}
