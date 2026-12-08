/*
  The listing filters (FR-G1, FR-S2). The search itself runs on the server:
  GET /api/listings takes these same names as query parameters (server/README.md).
*/
export const EMPTY_FILTERS = {
  q: '',
  major: '',
  city: '',
  type: '',
  duration: '',
  start: '',
  pay: '',
  mode: '',
}

export function hasActiveFilters(filters) {
  return Object.entries(filters).some(([key, value]) => key !== 'sort' && Boolean(value))
}
