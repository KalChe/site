export function percent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

export function count(value) {
  return value.toLocaleString('en-US');
}

export function millions(value) {
  return `${(value / 1e6).toFixed(2)} M`;
}
