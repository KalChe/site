import { count } from '../format';

const BOM = 0xfeff;

function columnCount(value) {
  return value === 1 ? '1 column' : `${count(value)} columns`;
}

function shorten(field) {
  return field.length > 20 ? `${field.slice(0, 20)}...` : field;
}

// built only for an error, it is slow per field
function place(line, column) {
  return `Line ${count(line)}, column ${count(column)}`;
}

function toNumber(field, pattern, line, column) {
  if (field === '') throw new Error(`${place(line, column)} is empty.`);

  if (!pattern.test(field)) {
    throw new Error(`${place(line, column)}: "${shorten(field)}" is not a number.`);
  }

  // the tensor is float32, so the value has to fit in one
  const value = Number(field);
  if (!Number.isFinite(Math.fround(value))) {
    const where = place(line, column);
    throw new Error(`${where}: ${shorten(field)} is too large for a 32-bit float.`);
  }

  return value;
}

// turns one line into a window, by the manifest's rules
function lineReader(rules) {
  const pattern = new RegExp(rules.number_pattern);
  const features = rules.feature_columns;
  const withLabel = rules.label_column.present_when_columns;

  let seenFirstLine = false;
  let headerColumns = null;
  let columns = null;

  function checkFirstRow(found, line) {
    if (found !== features && found !== withLabel) {
      throw new Error(
        `Line ${count(line)} has ${columnCount(found)}. Every line needs ` +
          `${count(features)} numbers, or ${count(withLabel)} with a label in the last column.`,
      );
    }

    if (headerColumns !== null && headerColumns !== found) {
      throw new Error(
        `The header has ${columnCount(headerColumns)} and the first data row, ` +
          `line ${count(line)}, has ${count(found)}.`,
      );
    }
  }

  return function read(text, line) {
    if (rules.skip_blank_lines && text.trim() === '') return null;

    const fields = text.split(rules.delimiter);
    const clean = (index) => (rules.trim_fields ? fields[index].trim() : fields[index]);

    // a header is a first line that does not start with a number
    if (!seenFirstLine) {
      seenFirstLine = true;

      if (!pattern.test(clean(0))) {
        headerColumns = fields.length;
        return null;
      }
    }

    if (columns === null) {
      checkFirstRow(fields.length, line);
      columns = fields.length;
    }

    if (fields.length !== columns) {
      throw new Error(
        `Line ${count(line)} has ${columnCount(fields.length)}. ` +
          `The lines before it have ${count(columns)}.`,
      );
    }

    const values = new Float32Array(features);
    for (let i = 0; i < features; i++) {
      values[i] = toNumber(clean(i), pattern, line, i + 1);
    }

    // the label never reaches the model
    let label = null;
    if (columns === withLabel) {
      label = toNumber(clean(features), pattern, line, withLabel);

      if (!rules.label_column.values.includes(label)) {
        const allowed = rules.label_column.values.join(' or ');
        throw new Error(`Line ${count(line)}: the label in the last column must be ${allowed}.`);
      }
    }

    return { line, label, values };
  };
}

// chunks is an async iterable of byte arrays
export async function* readWindows(chunks, rules) {
  const decoder = new TextDecoder(rules.encoding, { ignoreBOM: true });
  const read = lineReader(rules);

  let rest = '';
  let line = 0;
  let atStart = true;
  let found = 0;

  for await (const chunk of chunks) {
    let text = decoder.decode(chunk, { stream: true });

    if (atStart && text.length > 0) {
      if (rules.strip_bom && text.charCodeAt(0) === BOM) text = text.slice(1);
      atStart = false;
    }

    // the last piece may be half a line, keep it
    const lines = (rest + text).split(rules.line_split);
    rest = lines.pop();

    for (const piece of lines) {
      line += 1;

      const window = read(piece, line);
      if (window) {
        found += 1;
        yield window;
      }
    }
  }

  const last = read(rest + decoder.decode(), line + 1);
  if (last) {
    found += 1;
    yield last;
  }

  if (found === 0) throw new Error('The file has no data rows.');
}
