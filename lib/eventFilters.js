// Filter state is a list per group. An empty list means "any". Several choices
// in one group widen the results (Mumbai or Goa); different groups narrow them.

export const NO_FILTERS = { city: [], date: [], price: [] };

export function toggleChoice(selected, value) {
  return selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
}

export function hasFilters(filters) {
  return Object.values(filters).some((selected) => selected.length);
}
