import { useId } from 'react';

// A labelled form control with an error message underneath.
// useId() generates a unique id that links <label>, input and error together,
// so clicking the label focuses the input and screen readers read the error.
export default function Field({ label, error, hint, children, className = '' }) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {hint && <p id={`${id}-hint`} className="field__hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="field__error">{error}</p>}
    </div>
  );
}

// An error for the whole form (not one field), e.g. "Wrong email or password".
export function FormError({ error }) {
  if (!error) return null;
  return (
    <div className="alert alert--error" role="alert">
      {typeof error === 'string' ? error : error.message}
    </div>
  );
}
