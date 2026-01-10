import { readWindows } from './eegCsv';
import { runBatch } from './runtime';

// scores a csv batch by batch, never held whole
export async function runEeg(session, manifest, chunks, onProgress) {
  const rules = manifest.preprocessing.in_browser;
  const width = rules.feature_columns;
  const classes = manifest.classes.length;
  const results = [];

  async function score(batch) {
    const data = new Float32Array(batch.length * width);
    batch.forEach((window, row) => data.set(window.values, row * width));

    const output = await runBatch(session, data, [batch.length, width]);

    batch.forEach((window, row) => {
      const probabilities = Array.from(output.subarray(row * classes, (row + 1) * classes));
      results.push({ line: window.line, label: window.label, probabilities });
    });

    if (onProgress) await onProgress(results.length);
  }

  let batch = [];
  for await (const window of readWindows(chunks, rules)) {
    batch.push(window);

    if (batch.length === rules.batch_rows) {
      await score(batch);
      batch = [];
    }
  }

  if (batch.length > 0) await score(batch);

  return results;
}
