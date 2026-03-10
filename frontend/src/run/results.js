// the last class is the one the threshold applies to
export function positive(window) {
  return window.probabilities[window.probabilities.length - 1];
}

export function atOrAbove(windows, threshold) {
  return windows.filter((window) => positive(window) >= threshold).length;
}

// counts against the file's labels, null without labels
export function confusion(windows, threshold) {
  if (windows.length === 0 || windows[0].label === null) return null;

  const counts = { tp: 0, fp: 0, tn: 0, fn: 0 };

  for (const window of windows) {
    const called = positive(window) >= threshold;

    if (called && window.label === 1) counts.tp += 1;
    if (called && window.label === 0) counts.fp += 1;
    if (!called && window.label === 0) counts.tn += 1;
    if (!called && window.label === 1) counts.fn += 1;
  }

  return counts;
}

export function topClass(probabilities) {
  return probabilities.indexOf(Math.max(...probabilities));
}

function csvField(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function csvText(rows) {
  return rows.map((row) => row.map(csvField).join(',')).join('\r\n') + '\r\n';
}

export function eegResultsCsv(windows, manifest, modelLabel) {
  const names = manifest.classes.map((name) => `probability_${name}`);
  const header = ['window', 'line_in_file', ...names, 'at_or_above_threshold', 'label', 'model'];

  const rows = windows.map((window, index) => [
    index + 1,
    window.line,
    ...window.probabilities.map((value) => value.toFixed(6)),
    positive(window) >= manifest.threshold ? 1 : 0,
    window.label === null ? '' : window.label,
    modelLabel,
  ]);

  return csvText([header, ...rows]);
}

export function mriResultsCsv(images, manifest, modelLabel) {
  const names = manifest.classes.map((name) => `probability_${name}`);
  const header = ['file', ...names, 'top_class', 'error', 'model'];

  const rows = images.map((image) => {
    if (image.error) return [image.name, ...names.map(() => ''), '', image.error, modelLabel];

    const values = image.probabilities.map((value) => value.toFixed(6));
    const top = manifest.classes[topClass(image.probabilities)];

    return [image.name, ...values, top, '', modelLabel];
  });

  return csvText([header, ...rows]);
}
