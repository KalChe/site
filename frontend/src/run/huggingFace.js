// the only code on the site that asks hugging face for anything
export const HUB = 'https://huggingface.co';

// the largest model file the page will fetch: 100 MB, enforced here and while streaming
export const MAX_MODEL_BYTES = 100e6;
export const limitText = `${MAX_MODEL_BYTES / 1e6} MB`;

const HOST = 'huggingface.co';
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const MARKERS = ['blob', 'resolve', 'tree'];
const OTHER_REPOS = { datasets: 'dataset', spaces: 'Space' };

const HOW_TO_TYPE = 'Type a repo as user/repo, or paste a huggingface.co address.';
const UNREACHED = 'Hugging Face could not be reached. Check the connection and try again.';

function refused(error) {
  return { error };
}

function unreadable(text) {
  return refused(`${text} is not a repo the page can read. ${HOW_TO_TYPE}`);
}

// the part after the host, or what is wrong with the address
function pathOf(text) {
  if (!SCHEME.test(text)) {
    const bare = text.split(/[?#]/)[0];
    const hosted = bare.toLowerCase().startsWith(`${HOST}/`);

    return { path: hosted ? bare.slice(HOST.length) : bare };
  }

  let url;
  try {
    url = new URL(text);
  } catch {
    return unreadable(text);
  }

  if (url.protocol !== 'https:') {
    return refused(`This address starts with ${url.protocol} and only https addresses work here.`);
  }

  if (url.hostname !== HOST) {
    return refused(`Only huggingface.co addresses work here. ${url.hostname} is another site.`);
  }

  if (url.port || url.username || url.password) {
    return refused('Only a plain huggingface.co address works here, with no user name or port.');
  }

  return { path: url.pathname };
}

function decoded(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
}

// a file name may hold a space, but no backslash or control character
function sound(part) {
  if (part === null || part === '' || part === '.' || part === '..') return false;

  return !/[\\\u0000-\u001f]/.test(part);
}

// reads what the visitor typed into a repo, a revision and a file
export function parseSource(typed) {
  const text = typed.trim();
  if (text === '') return refused(HOW_TO_TYPE);
  if (/\s/.test(text)) return refused(`A repo has no spaces in it. ${HOW_TO_TYPE}`);

  // an address that starts with // is an https one
  const address = pathOf(text.startsWith('//') ? `https:${text}` : text);
  if (address.error) return address;

  const parts = address.path
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map(decoded);
  if (!parts.every(sound)) return unreadable(text);

  const other = OTHER_REPOS[parts[0]];
  if (other) return refused(`${text} is a ${other}. Only model repos work here.`);

  if (parts.length < 2) return refused(`${text} has no user name. Type a repo as user/repo.`);

  const [user, named, ...rest] = parts;
  const [name, ...pinned] = named.split('@');
  const marked = MARKERS.includes(rest[0]);

  if (!NAME.test(user) || !NAME.test(name) || pinned.length > 1 || !pinned.every(sound)) {
    return refused(`${user}/${named} is not a repo name. ${HOW_TO_TYPE}`);
  }

  if (marked && (rest.length < 2 || pinned.length > 0)) {
    return refused(`${text} does not name one revision. ${HOW_TO_TYPE}`);
  }

  const revision = marked ? rest[1] : pinned[0] || null;
  const below = marked ? rest.slice(2) : rest;
  const source = { repo: `${user}/${name}`, revision, path: null, folder: null };

  if (below.some((part) => part.includes('/'))) return unreadable(text);

  if (rest[0] === 'tree') return { ...source, folder: below.join('/') || null };

  if (marked && below.length === 0) {
    return refused(`${text} names no file. Type only the repo to see its .onnx files.`);
  }

  if (below.length === 0) return source;

  const file = below[below.length - 1];
  if (!file.toLowerCase().endsWith('.onnx')) {
    return refused(
      `${file} is not an .onnx file. This page runs ONNX files only. ` +
        `Type only the repo to see its .onnx files.`,
    );
  }

  return { ...source, path: below.join('/') };
}

function encoded(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

export function listUrl(source) {
  const revision = source.revision ? `/revision/${encodeURIComponent(source.revision)}` : '';

  return `${HUB}/api/models/${source.repo}${revision}?blobs=true`;
}

export function fileUrl(source, path) {
  const revision = encodeURIComponent(source.revision || 'main');

  return `${HUB}/${source.repo}/resolve/${revision}/${encoded(path)}`;
}

// the .onnx files of a repo, in the folder asked for if any
export function onnxFiles(siblings, folder = null) {
  const names = siblings.filter((item) => typeof item?.rfilename === 'string');
  const wanted = names.filter((item) => {
    const inFolder = !folder || item.rfilename.startsWith(`${folder}/`);
    return inFolder && item.rfilename.toLowerCase().endsWith('.onnx');
  });

  const files = wanted.map((item) => ({
    path: item.rfilename,
    bytes: Number.isFinite(item.size) ? item.size : null,
  }));

  return files.sort((a, b) => (a.path < b.path ? -1 : 1));
}

export function placeText(source) {
  return source.revision ? `${source.repo} at revision ${source.revision}` : source.repo;
}

// turns an answer that is not ok into a sentence
export function failure(status, code, source, path = null) {
  if (code === 'GatedRepo' || status === 403) {
    return 'This repo is private or gated. Only public repos work here.';
  }

  // hugging face answers 401 for a repo that does not exist
  if (status === 401) {
    return (
      `Hugging Face shows no public repo named ${source.repo}. Check the spelling. ` +
      `If the repo is private or gated, it cannot be used: only public repos work here.`
    );
  }

  if (code === 'RevisionNotFound') {
    return `${source.repo} has no revision named ${source.revision || 'main'}.`;
  }

  if (status === 404 && path) return `${placeText(source)} has no file named ${path}.`;
  if (status === 404) return `Hugging Face has no repo named ${source.repo}.`;

  if (status === 429) {
    return 'Hugging Face is limiting requests right now. Wait a minute and try again.';
  }

  return `Hugging Face answered with status ${status}. Try again later.`;
}

function megabytes(bytes) {
  return (bytes / 1e6).toFixed(1);
}

export function tooLarge(name, bytes = null) {
  const size = bytes ? `${megabytes(bytes)} MB` : `larger than ${limitText}`;

  return `${name} is ${size}. This page fetches model files of up to ${limitText}.`;
}

export function progressText(received, total) {
  if (!total || received > total) return `${megabytes(received)} MB`;

  return `${megabytes(received)} of ${megabytes(total)} MB`;
}

// no cookie and no referrer goes along
async function ask(url, signal) {
  if (!url.startsWith(`${HUB}/`)) throw new Error(`${url} is not a huggingface.co address.`);

  try {
    return await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error(UNREACHED);
  }
}

function errorCode(response) {
  return response.headers.get('x-error-code');
}

export async function listOnnxFiles(source, signal) {
  const response = await ask(listUrl(source), signal);
  if (!response.ok) throw new Error(failure(response.status, errorCode(response), source));

  let info;
  try {
    info = await response.json();
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error(`Hugging Face sent a file list for ${source.repo} that the page cannot read.`);
  }

  const files = onnxFiles(Array.isArray(info?.siblings) ? info.siblings : [], source.folder);
  if (files.length === 0) {
    const where = source.folder ? ` in the folder ${source.folder}` : '';
    throw new Error(`${placeText(source)} has no .onnx file${where}.`);
  }

  return files;
}

async function nextPiece(reader, name) {
  try {
    return await reader.read();
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error(`The download of ${name} broke off. Try again.`);
  }
}

// reads the file in pieces and stops at the size limit
export async function downloadFile(source, path, signal, onProgress) {
  const name = path.split('/').pop();
  const response = await ask(fileUrl(source, path), signal);

  if (!response.ok) {
    throw new Error(failure(response.status, errorCode(response), source, path));
  }

  const total = Number(response.headers.get('content-length')) || 0;
  const reader = response.body.getReader();
  const pieces = [];
  let received = 0;
  let over = total > MAX_MODEL_BYTES;

  while (!over) {
    onProgress(received, total);

    const { done, value } = await nextPiece(reader, name);
    if (done) break;

    received += value.length;
    over = received > MAX_MODEL_BYTES;
    if (!over) pieces.push(value);
  }

  if (over) {
    await reader.cancel();
    throw new Error(tooLarge(name, total > MAX_MODEL_BYTES ? total : null));
  }

  const bytes = new Uint8Array(received);
  let at = 0;

  for (const piece of pieces) {
    bytes.set(piece, at);
    at += piece.length;
  }

  return bytes;
}
