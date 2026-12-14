import clsx from 'clsx';
import { forwardRef } from 'react';

export function FieldWrapper({ label, error, required, hint, children, className }) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export const Input = forwardRef(function Input({ label, error, required, hint, className, wrapperClass, ...props }, ref) {
  return (
    <FieldWrapper label={label} error={error} required={required} hint={hint} className={wrapperClass}>
      <input ref={ref} className={clsx('input', error && 'border-rose-400 focus:ring-rose-500/20', className)} {...props} />
    </FieldWrapper>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, required, hint, className, wrapperClass, rows = 3, ...props }, ref) {
  return (
    <FieldWrapper label={label} error={error} required={required} hint={hint} className={wrapperClass}>
      <textarea ref={ref} rows={rows} className={clsx('input', error && 'border-rose-400', className)} {...props} />
    </FieldWrapper>
  );
});

export const Select = forwardRef(function Select({ label, error, required, hint, className, wrapperClass, children, ...props }, ref) {
  return (
    <FieldWrapper label={label} error={error} required={required} hint={hint} className={wrapperClass}>
      <select ref={ref} className={clsx('input', error && 'border-rose-400', className)} {...props}>
        {children}
      </select>
    </FieldWrapper>
  );
});
