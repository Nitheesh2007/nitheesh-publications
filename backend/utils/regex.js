export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function caseInsensitiveExactRegex(value = '') {
  return new RegExp(`^${escapeRegex(value.trim())}$`, 'i');
}

export function caseInsensitiveContainsRegex(value = '') {
  return new RegExp(escapeRegex(value.trim()), 'i');
}
