// every model the runner knows about, in the order shown
export const MODELS = [
  { id: 'neuralgraph', name: 'NeuralGraph', manifest: '/models/neuralgraph.json' },
  {
    id: 'braingate',
    name: 'BrainGate',
    manifest: '/models/braingate.json',
    samples: '/samples/braingate_samples.json',
  },
  { id: 'echonet', name: 'EchoNet', reason: 'There is no browser export of EchoNet yet.' },
];

// a static host may answer a missing file with html
async function fetchJson(path) {
  try {
    const response = await fetch(path);
    if (!response.ok) return null;

    return await response.json();
  } catch {
    return null;
  }
}

export function parityHolds(manifest) {
  return manifest.parity.cases > 0 && manifest.parity.max_abs_diff <= manifest.parity.tolerance;
}

function samplesOf(manifest, list) {
  if (manifest.sample) {
    const { file, synthetic, note } = manifest.sample;
    return [{ url: `/${file}`, name: file.split('/').pop(), synthetic, note }];
  }

  if (!list) return [];

  return list.files.map((item) => ({
    url: `/samples/${item.file}`,
    name: item.file,
    synthetic: list.synthetic,
    note: list.note,
  }));
}

async function loadModel(entry) {
  if (!entry.manifest) return { ...entry, available: false };

  const manifest = await fetchJson(entry.manifest);
  if (!manifest) {
    return { ...entry, available: false, reason: 'Its export is not on this site.' };
  }

  if (!parityHolds(manifest)) {
    const reason = 'Its export does not match the PyTorch model within the tolerance.';
    return { ...entry, available: false, reason };
  }

  const list = entry.samples ? await fetchJson(entry.samples) : null;

  return { ...entry, available: true, manifest, samples: samplesOf(manifest, list) };
}

export function loadModels() {
  return Promise.all(MODELS.map(loadModel));
}

export function megabytes(bytes) {
  return `${(bytes / 1e6).toFixed(2)} MB`;
}
