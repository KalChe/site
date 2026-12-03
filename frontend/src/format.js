export function percent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

export function count(value) {
  return value.toLocaleString('en-US');
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

// a small count reads better as a word
export function word(value) {
  return WORDS[value] || count(value);
}

// 'a, b or c'
export function oneOf(names) {
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}
