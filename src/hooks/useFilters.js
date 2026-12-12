import { useSearchParams } from 'react-router';

// Filter and page state kept in the URL (?status=approved&page=2) instead of
// useState. That way a moderator can bookmark a view, share it with a colleague,
// or press Back after opening a listing and land on the same page of results.
export function useFilters(defaults = {}) {
  const [params, setParams] = useSearchParams();

  const values = { ...defaults };
  for (const [key, value] of params) values[key] = value;
  values.page = Number(values.page) || 1;

  // Changing any filter goes back to page 1; changing only the page doesn't.
  const set = (changes) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || value == null || value === defaults[key]) next.delete(key);
      else next.set(key, String(value));
    }
    if (!('page' in changes)) next.delete('page');
    if (next.get('page') === '1') next.delete('page');
    setParams(next);
  };

  return [values, set];
}
