import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  danger: 'btn-danger',
  ghost: 'btn-ghost',
};

export default function Button({
  as: Comp = 'button',
  variant = 'primary',
  loading = false,
  disabled = false,
  className,
  children,
  ...props
}) {
  return (
    <Comp
      className={clsx(VARIANTS[variant], className)}
      disabled={Comp === 'button' ? disabled || loading : undefined}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </Comp>
  );
}
