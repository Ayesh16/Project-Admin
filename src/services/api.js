// The one place that talks HTTP to the EstateHub API.
// (Same file as in estatehub-customer-web. The apps are separate repos, so a
// small shared file is copied; a shared npm package would be the next step if
// more code needed sharing.)
//
// Every response from the API has the same shape:
//   success: { success: true, data, meta? }
//   failure: { success: false, error: { code, message, details? } }
// so one function can handle all of them, and the rest of the app only deals
// with plain data or an ApiError.

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api/v1';

export class ApiError extends Error {
  constructor(status, { code, message, details } = {}) {
    super(message ?? 'Something went wrong.');
    this.status = status; // HTTP status, 0 when the server could not be reached
    this.code = code ?? 'UNKNOWN';
    this.details = details ?? [];
  }

  // Turns validation details into { fieldName: message } for showing next to
  // inputs. A field can fail several rules; the first message is shown.
  fieldErrors() {
    const errors = {};
    for (const d of this.details) errors[d.field] ??= d.message;
    return errors;
  }
}

// Builds "?city=Chennai&page=2", skipping empty values so URLs stay clean.
export function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') qs.set(key, value);
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

/**
 * api('/properties', { query: { city: 'Chennai' } })  → { data, meta }
 * api('/auth/login', { method: 'POST', body: { email, password } })
 * api('/properties/1/images', { method: 'POST', body: formData })   (file upload)
 * Throws ApiError for any failure.
 */
export async function api(path, { method = 'GET', body, query } = {}) {
  // File uploads are sent as FormData (multipart/form-data). Do NOT set the
  // Content-Type yourself for those: the browser adds it together with the
  // "boundary" string that separates the parts, which only it knows.
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}${toQueryString(query)}`, {
      method,
      // Send and accept the httpOnly login cookie. JavaScript can never read
      // that cookie (which protects it from XSS); the browser just attaches it.
      credentials: 'include',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch() only throws when no response arrived at all (offline, server down).
    throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Cannot reach EstateHub. Check your connection and try again.' });
  }

  if (res.status === 204) return { data: null };

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new ApiError(res.status, json?.error ?? { code: 'BAD_RESPONSE', message: `Unexpected response (${res.status}).` });
  }
  return json;
}
