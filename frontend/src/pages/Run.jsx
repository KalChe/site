import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import DropZone from '../components/run/DropZone';
import EegResults from '../components/run/EegResults';
import HubLoader from '../components/run/HubLoader';
import MriResults from '../components/run/MriResults';
import { count } from '../format';
import { downloadText } from '../run/download';
import { openModelBytes, openModelFile } from '../run/modelFile';
import { loadModels, megabytes } from '../run/models';
import { canvasReadsExactly, decodeImage, sizeLimit } from '../run/mriImage';
import { eegResultsCsv, mriResultsCsv } from '../run/results';
import { runEeg } from '../run/runEeg';
import { runMri } from '../run/runMri';
import { runtimeVersion } from '../run/runtime';

// bytes of a csv read between two repaints
const READ_BYTES = 1 << 20;

const IDLE = { state: 'idle' };

// one plain line beside a synthetic sample, by kind of data
const SAMPLE_LABEL = {
  'eeg-csv': 'Sample of made-up numbers, not a recording.',
  'mri-image': 'Sample of made-up images, not brain scans.',
};

function modelLabel(model) {
  if (model.status !== 'verified') return 'unverified file';

  return `${model.manifest.name} ${model.manifest.version}`;
}

async function fetchSampleFiles(samples) {
  const files = [];

  for (const sample of samples) {
    const response = await fetch(sample.url);
    if (!response.ok) throw new Error(`${sample.name} could not be loaded.`);

    files.push(new File([await response.blob()], sample.name));
  }

  return files;
}

const ModelChoice = ({ models, chosenId, onChoose }) => (
  <fieldset aria-label="Model">
    {models.map((model) => (
      <label key={model.id} className="choice">
        <input
          type="radio"
          name="model"
          value={model.id}
          checked={model.id === chosenId}
          disabled={!model.available}
          onChange={() => onChoose(model.id)}
        />
        <span>
          <strong>
            {model.name}
            {model.available && ` ${model.manifest.version}`}
          </strong>
          <br />
          {model.available ? model.manifest.task : `Not available yet. ${model.reason}`}
        </span>
      </label>
    ))}
  </fieldset>
);

const ModelStatus = ({ model }) => {
  if (!model) return null;

  const fetched = model.from ? ` Fetched from ${model.from} on Hugging Face.` : '';

  if (model.status === 'opening') {
    return <p>Checking {model.fileName}.</p>;
  }

  if (model.status === 'error') {
    return <p className="error">{model.message}</p>;
  }

  if (model.status === 'verified') {
    return (
      <p>
        <strong>
          {model.manifest.name} {model.manifest.version}.
        </strong>{' '}
        The SHA-256 of {model.fileName} matches the published file.{fetched}
      </p>
    );
  }

  return (
    <p>
      <strong>Unverified file.</strong> {model.fileName} is not a file published on this site. Its
      input fits {model.manifest.name}, so it will run. Its SHA-256 is <code>{model.sha256}</code>.
      {fetched}
    </p>
  );
};

const Progress = ({ run, onStop }) => {
  const eeg = run.kind === 'eeg-csv';
  const value = eeg ? run.read : run.done;
  const text = eeg
    ? `${megabytes(run.read)} of ${megabytes(run.total)} read, ${count(run.windows)} windows scored`
    : `${count(run.done)} of ${count(run.total)} images`;

  return (
    <>
      <label htmlFor="run-progress">Running. {text}</label>
      <progress id="run-progress" value={value} max={run.total} />
      <button type="button" onClick={onStop}>
        Stop
      </button>
    </>
  );
};

const Run = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [models, setModels] = useState(null);
  const [chosenId, setChosenId] = useState(null);
  const [model, setModel] = useState(null);
  const [data, setData] = useState(null);
  const [run, setRun] = useState(IDLE);
  const [hubStops, setHubStops] = useState(0);

  // a run stops once this id has changed
  const active = useRef({ id: 0, finished: Promise.resolve() });
  const opening = useRef(0);

  useEffect(() => {
    loadModels().then((loaded) => {
      const asked = loaded.find((item) => item.available && item.id === searchParams.get('model'));
      const first = loaded.find((item) => item.available);

      setModels(loaded);
      setChosenId((asked || first)?.id || null);
    });
  }, []);

  // a file dropped beside a zone must not open in the tab
  useEffect(() => {
    const ignore = (event) => event.preventDefault();

    window.addEventListener('dragover', ignore);
    window.addEventListener('drop', ignore);

    return () => {
      window.removeEventListener('dragover', ignore);
      window.removeEventListener('drop', ignore);
    };
  }, []);

  const cancelRun = () => {
    active.current.id += 1;
  };

  const startRun = (opened, input) => {
    const id = ++active.current.id;
    const before = active.current.finished;
    const manifest = opened.manifest;
    const current = () => active.current.id === id;

    // shows progress and lets the page repaint
    const show = async (progress) => {
      if (!current()) throw new Error('stopped');

      setRun({ ...progress });
      await new Promise((resolve) => setTimeout(resolve, 0));

      if (!current()) throw new Error('stopped');
    };

    const scoreCsv = (file) => {
      const progress = { state: 'running', kind: manifest.kind, read: 0, total: file.size };
      progress.windows = 0;
      setRun({ ...progress });

      async function* chunks() {
        for (let start = 0; start < file.size; start += READ_BYTES) {
          const piece = await file.slice(start, start + READ_BYTES).arrayBuffer();

          progress.read = Math.min(start + READ_BYTES, file.size);
          await show(progress);

          yield new Uint8Array(piece);
        }
      }

      return runEeg(opened.session, manifest, chunks(), async (windows) => {
        progress.windows = windows;
        await show(progress);
      });
    };

    const scoreImages = (files) => {
      const progress = { state: 'running', kind: manifest.kind, done: 0, total: files.length };
      setRun({ ...progress });

      return runMri(opened.session, manifest, files, decodeImage, async (done) => {
        progress.done = done;
        await show(progress);
      });
    };

    const work = async () => {
      // a session runs one batch at a time, so wait
      await before;
      if (!current()) return;

      const started = performance.now();

      try {
        const eeg = manifest.kind === 'eeg-csv';
        const results = eeg ? await scoreCsv(input.files[0]) : await scoreImages(input.files);
        if (!current()) return;

        setRun({
          state: 'done',
          kind: manifest.kind,
          results,
          files: input.files,
          manifest,
          label: modelLabel(opened),
          verified: opened.status === 'verified',
          canvasExact: eeg || canvasReadsExactly(),
          seconds: (performance.now() - started) / 1000,
        });
      } catch (error) {
        if (current()) setRun({ state: 'error', message: error.message });
      }
    };

    active.current.finished = work();
  };

  useEffect(() => {
    if (!model?.session || !data) return undefined;

    startRun(model, data);

    return cancelRun;
  }, [model, data]);

  // leaving the page ends the run and frees the model
  const session = useRef(null);
  session.current = model?.session || null;

  useEffect(() => {
    return () => {
      cancelRun();
      if (session.current) session.current.release();
    };
  }, []);

  const available = models ? models.filter((item) => item.available) : [];
  const chosen = available.find((item) => item.id === chosenId);
  const manifest = chosen?.manifest;

  const closeModel = () => {
    const old = model?.session;

    cancelRun();
    opening.current += 1;
    if (old) active.current.finished.then(() => old.release());
  };

  const choose = (id) => {
    closeModel();
    setChosenId(id);
    setModel(null);
    setData(null);
    setRun(IDLE);
    setSearchParams({ model: id }, { replace: true });
  };

  // a dropped file and a fetched one go through the same checks
  const openModel = async (fileName, from, open) => {
    closeModel();
    const turn = opening.current;
    setModel({ status: 'opening', fileName });
    setRun(IDLE);

    const manifests = available.map((item) => item.manifest);
    const opened = await open(manifests, manifest);

    // a newer drop or another choice has taken over
    if (turn !== opening.current) {
      if (opened.session) opened.session.release();
      return;
    }

    // a published file for the other model switches to it
    if (opened.status === 'verified' && opened.manifest.id !== chosenId) {
      setChosenId(opened.manifest.id);
      setData(null);
      setSearchParams({ model: opened.manifest.id }, { replace: true });
    }

    setModel({ ...opened, from });
  };

  const handleModelFiles = (files) => {
    if (files.length === 0 || !manifest) return;

    // the dropped file takes over from a download
    setHubStops((stops) => stops + 1);
    openModel(files[0].name, null, (...known) => openModelFile(files[0], ...known));
  };

  const handleHubModel = (bytes, fileName, from) => {
    if (!manifest) return;

    openModel(fileName, from, (...known) => openModelBytes(bytes, fileName, ...known));
  };

  const handleDataFiles = (files) => {
    if (files.length === 0 || !manifest) return;

    // one csv for eeg, any number of images for mri
    const used = manifest.kind === 'eeg-csv' ? files.slice(0, 1) : files;
    setRun(IDLE);
    setData({ files: used });
  };

  const loadSample = async () => {
    try {
      const files = await fetchSampleFiles(chosen.samples);
      handleDataFiles(files);
    } catch (error) {
      setRun({ state: 'error', message: error.message });
    }
  };

  const stop = () => {
    cancelRun();
    setRun({ state: 'stopped' });
  };

  const downloadResults = () => {
    const eeg = run.kind === 'eeg-csv';
    const text = eeg
      ? eegResultsCsv(run.results, run.manifest, run.label)
      : mriResultsCsv(run.results, run.manifest, run.label);

    downloadText(`${run.manifest.id}-results.csv`, text);
  };

  const eegChosen = manifest?.kind === 'eeg-csv';
  const waitingFor = !model?.session ? 'Load the model in step 2.' : 'Drop your data in step 3.';

  return (
    <>
      <h1>Run a model in your browser</h1>
      <p>
        Download a model or fetch one from a Hugging Face repo, then drop your data. The model runs
        in this tab.
      </p>

      {!models && <p>Loading the list of models.</p>}

      {models && !manifest && <p>No model can run in the browser yet.</p>}

      {manifest && (
        <>
          <section aria-labelledby="step-1">
            <h2 id="step-1">1. Choose a model</h2>
            <ModelChoice models={models} chosenId={chosenId} onChoose={choose} />

            <p>
              <a href={`/models/${manifest.file}`} download>
                Download {manifest.file}
              </a>{' '}
              ({megabytes(manifest.bytes)})
            </p>
            <p className="hint">
              SHA-256 <code>{manifest.sha256}</code>
            </p>
          </section>

          <section aria-labelledby="step-2">
            <h2 id="step-2">2. Load the model</h2>
            <DropZone
              id="model-file"
              label="Model file"
              hint={`Drag ${manifest.file} here, or choose it with the button.`}
              accept=".onnx"
              onFiles={handleModelFiles}
            />
            <p>or</p>
            <HubLoader stopKey={hubStops} onModel={handleHubModel} />
            <div id="model-status" role="status">
              <ModelStatus model={model} />
            </div>
          </section>

          <section aria-labelledby="step-3">
            <h2 id="step-3">3. Drop your data</h2>
            <DropZone
              id="data-file"
              label={eegChosen ? 'CSV file' : 'Image files'}
              hint={eegChosen ? manifest.data_format : `${manifest.data_format} ${sizeLimit}`}
              accept={eegChosen ? '.csv,text/csv' : 'image/png,image/jpeg'}
              multiple={!eegChosen}
              onFiles={(files) => handleDataFiles(files)}
            />

            {data && (
              <p>
                {data.files.length === 1 ? data.files[0].name : `${count(data.files.length)} files`}{' '}
                chosen.
              </p>
            )}

            {chosen.samples.length > 0 && (
              <>
                {chosen.samples[0].synthetic && <p>{SAMPLE_LABEL[manifest.kind]}</p>}
                <ul>
                  {chosen.samples.map((sample) => (
                    <li key={sample.url}>
                      <a href={sample.url} download>
                        <code>{sample.name}</code>
                      </a>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={loadSample}>
                  Use the {chosen.samples[0].synthetic ? 'synthetic' : 'real'} sample
                </button>
              </>
            )}
          </section>

          <section aria-labelledby="results-heading">
            <h2 id="results-heading">Results</h2>
            <p className="hint">Research use only. Not for diagnosis.</p>

            <div aria-live="polite">
              {run.state === 'idle' && <p>{waitingFor}</p>}

              {run.state === 'stopped' && (
                <>
                  <p>The run was stopped.</p>
                  <button type="button" onClick={() => setData({ ...data })}>
                    Run again
                  </button>
                </>
              )}

              {run.state === 'error' && (
                <p className="error">
                  <strong>The run stopped.</strong> {run.message}
                </p>
              )}
            </div>

            {run.state === 'running' && <Progress run={run} onStop={stop} />}

            {run.state === 'done' && (
              <>
                {!run.verified && (
                  <p>
                    <strong>Unverified file.</strong> These results come from a model file that is
                    not published on this site. The measurements on the {run.manifest.name} page
                    describe the published file, not that one.
                  </p>
                )}

                {!run.canvasExact && (
                  <p>
                    This browser changes the pixels a page reads back from an image, which is a
                    privacy setting in some browsers. The numbers below may differ from the same
                    image run in Python.
                  </p>
                )}

                {run.kind === 'eeg-csv' ? (
                  <EegResults windows={run.results} manifest={run.manifest} />
                ) : (
                  <MriResults images={run.results} files={run.files} manifest={run.manifest} />
                )}

                <p className="hint">
                  Run time {run.seconds.toFixed(2)} s for reading, preprocessing and inference, with
                  ONNX Runtime Web {runtimeVersion} on one thread. Model: {run.label}.
                </p>

                <div className="actions">
                  <button type="button" onClick={downloadResults}>
                    Download results (CSV)
                  </button>
                  <button type="button" onClick={() => setData({ ...data })}>
                    Run again
                  </button>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </>
  );
};

export default Run;
