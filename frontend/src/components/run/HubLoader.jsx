import React, { useEffect, useRef, useState } from 'react';
import {
  MAX_MODEL_BYTES,
  downloadFile,
  limitText,
  listOnnxFiles,
  parseSource,
  placeText,
  progressText,
  tooLarge,
} from '../../run/huggingFace';
import { megabytes } from '../../run/models';

const IDLE = { state: 'idle' };

const fits = (file) => file.bytes === null || file.bytes <= MAX_MODEL_BYTES;

const HubLoader = ({ stopKey, onModel }) => {
  const [text, setText] = useState('');
  const [hub, setHub] = useState(IDLE);

  const field = useRef(null);
  const request = useRef(null);

  // the page may have changed while the file came in
  const deliver = useRef(onModel);
  deliver.current = onModel;

  const cancel = () => {
    if (request.current) request.current.abort();
    request.current = null;
  };

  // a dropped file or leaving the page ends the download
  useEffect(() => {
    setHub(IDLE);

    return cancel;
  }, [stopKey]);

  const busy = hub.state === 'listing' || hub.state === 'downloading';

  const download = async (source, file, control) => {
    const name = file.path.split('/').pop();
    if (!fits(file)) throw new Error(tooLarge(name, file.bytes));

    const show = (received, total) => setHub({ state: 'downloading', name, received, total });
    show(0, 0);

    const bytes = await downloadFile(source, file.path, control.signal, show);
    if (control.signal.aborted) return;

    setHub(IDLE);
    deliver.current(bytes, name, placeText(source));
  };

  // one request at a time, and a cancelled one says nothing
  const attempt = async (work) => {
    cancel();

    const control = new AbortController();
    request.current = control;
    field.current.focus();

    try {
      await work(control);
    } catch (error) {
      if (!control.signal.aborted) setHub({ state: 'error', message: error.message });
    }
  };

  const submit = (event) => {
    event.preventDefault();
    if (busy) return;

    const source = parseSource(text);
    if (source.error) {
      setHub({ state: 'error', message: source.error });
      return;
    }

    attempt(async (control) => {
      let file = { path: source.path, bytes: null };

      if (!source.path) {
        setHub({ state: 'listing', source });
        const files = await listOnnxFiles(source, control.signal);
        if (control.signal.aborted) return;

        if (files.length > 1) {
          setHub({ state: 'choosing', source, files });
          return;
        }

        [file] = files;
      }

      await download(source, file, control);
    });
  };

  const choose = (file) => attempt((control) => download(hub.source, file, control));

  const stop = () => {
    cancel();
    setHub({ state: 'stopped' });
    field.current.focus();
  };

  return (
    <>
      <form onSubmit={submit} className="hub">
        <label htmlFor="hub-repo">Hugging Face repo</label>
        <p id="hub-repo-hint" className="hint">
          Type a public model repo, or paste the address of its .onnx file. Files up to {limitText}.
        </p>
        <input
          ref={field}
          id="hub-repo"
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          readOnly={busy}
          placeholder="user/repo"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="hub-repo-hint hub-status"
          aria-invalid={hub.state === 'error'}
        />
        <button type="submit" disabled={busy}>
          Fetch
        </button>
      </form>

      {hub.state === 'downloading' && (
        <>
          <label htmlFor="hub-progress">
            Fetching {hub.name}. {progressText(hub.received, hub.total)}
          </label>
          <progress
            id="hub-progress"
            value={hub.total ? hub.received : undefined}
            max={hub.total || undefined}
          />
        </>
      )}

      <div id="hub-status" role="status">
        {hub.state === 'listing' && (
          <p>Asking Hugging Face for the files of {placeText(hub.source)}.</p>
        )}

        {hub.state === 'choosing' && (
          <p>
            {placeText(hub.source)} has {hub.files.length} .onnx files. Choose one.
          </p>
        )}

        {hub.state === 'stopped' && <p>The fetch was cancelled.</p>}

        {hub.state === 'error' && <p className="error">{hub.message}</p>}
      </div>

      {busy && (
        <button type="button" onClick={stop}>
          Cancel
        </button>
      )}

      {hub.state === 'choosing' && (
        <ul>
          {hub.files.map((file) => (
            <li key={file.path}>
              {fits(file) ? (
                <button type="button" onClick={() => choose(file)} className="link">
                  <code>{file.path}</code>
                </button>
              ) : (
                <code>{file.path}</code>
              )}{' '}
              <span className="hint">
                {file.bytes !== null && megabytes(file.bytes)}
                {!fits(file) && `, over the ${limitText} limit`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default HubLoader;
