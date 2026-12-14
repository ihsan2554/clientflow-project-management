import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Briefcase, KeyRound, ShieldCheck, User } from 'lucide-react';
import { Input } from '../components/ui/Field';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO = [
  { label: 'Admin', email: 'admin@example.com', icon: ShieldCheck },
  { label: 'Manager', email: 'manager@example.com', icon: Briefcase },
  { label: 'Member', email: 'member@example.com', icon: User },
];

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { email: '', password: '' } });

  // Dipakai untuk menandai akun demo yang sedang dipilih
  const selectedEmail = watch('email');

  if (user) return <Navigate to={location.state?.from?.pathname || '/'} replace />;

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await login(values);
      toast.success('Welcome back!');
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (email) => {
    setValue('email', email);
    setValue('password', 'password123');
  };

  return (
    <AuthShell>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        Sign in to ClientFlow
      </h1>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Project & client management workspace
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          error={errors.password?.message}
          {...register('password', { required: 'Password is required' })}
        />
        <Button
          type="submit"
          loading={submitting}
          className="inline-flex w-full items-center justify-center gap-2 py-2.5 shadow-lg shadow-brand-600/25"
        >
          Sign in
        </Button>
      </form>

      <div className="mt-7 border-t border-slate-200 pt-5 dark:border-slate-800">
        <p className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <KeyRound size={13} />
          <span className="font-medium">Demo accounts</span>
          <span className="ml-auto">
            Password:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">password123</code>
          </span>
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO.map(({ label, email, icon: Icon }) => {
            const active = selectedEmail === email;
            return (
              <button
                key={email}
                type="button"
                aria-pressed={active}
                onClick={() => quickFill(email)}
                className={`flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  active
                    ? 'border-brand-600 bg-brand-600/10 text-brand-600 dark:text-indigo-300'
                    : 'border-slate-200 text-slate-600 hover:border-brand-600/50 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        No account?{' '}
        <Link to="/register" className="font-medium text-brand-600 hover:underline dark:text-indigo-400">
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-100 p-4 dark:bg-slate-950">
      <div className="w-full max-w-md py-4">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-brand-600 text-white shadow-lg shadow-brand-600/30 dark:ring-1 dark:ring-white/20">
            <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
              <path d="M8 23c9 0 7-14 16-14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <circle cx="8" cy="23" r="4" fill="currentColor" />
              <circle cx="24" cy="9" r="4" fill="currentColor" />
            </svg>
          </div>
          <span className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            ClientFlow
          </span>
        </div>
        <div className="card relative p-6 shadow-xl shadow-slate-900/5 sm:p-8 dark:shadow-black/40">
          <div
            aria-hidden="true"
            className="absolute inset-x-10 -top-px h-0.5 bg-gradient-to-r from-transparent via-brand-600 to-transparent"
          />
          {children}
        </div>
      </div>
    </div>
  );
}