import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    // the onnxruntime build that fetches its wasm from /ort
    conditions: ['onnxruntime-web-use-extern-wasm'],
  },
});
