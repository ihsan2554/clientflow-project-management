import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { User, Lock, Palette, Phone, Building2, Sun, Moon, Check } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import { Card, CardBody } from '../components/ui/Card';
import { Input } from '../components/ui/Field';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { authApi } from '../services';
import { useToast } from '../context/ToastContext';

const THEMES = [
  { id: 'light', label: 'Light', icon: Sun, canvas: 'bg-slate-100', panel: 'bg-white' },
  { id: 'dark', label: 'Dark', icon: Moon, canvas: 'bg-slate-950', panel: 'bg-slate-800' },
];

const footerClass = 'mt-auto flex justify-end border-t border-slate-200/70 px-5 py-4 dark:border-slate-800';
const buttonClass = '!bg-blue-600 hover:!bg-blue-700';

// Didefinisikan di luar komponen agar input tidak kehilangan fokus saat render ulang
function Section({ icon: Icon, title, description, children }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
          <Icon size={18} />
        </span>
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Icon size={16} className="shrink-0 text-indigo-100 dark:text-indigo-300" />
      <dt className="text-sm text-indigo-100 dark:text-indigo-200">{label}</dt>
      <dd className="ml-auto min-w-0 truncate text-sm font-semibold text-white">{value || '-'}</dd>
    </div>
  );
}

export default function Settings() {
  const { user, refresh } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const profile = useForm({ values: { name: user?.name, email: user?.email, phone: user?.phone || '', department: user?.department || '' } });
  const pass = useForm();

  const saveProfile = async (values) => {
    setSavingProfile(true);
    try {
      await authApi.updateProfile(values);
      await refresh();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (values) => {
    setSavingPass(true);
    try {
      await authApi.updateProfile({ password: values.password });
      toast.success('Password changed');
      pass.reset();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div>
      <PageHeader title="Profile & settings" description="Manage your account and appearance." />

      {/* Empat kartu dalam satu grid agar tinggi tiap baris sejajar */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        {/*
          Warna kartu profil:
          - Terang : gradasi biru -> indigo -> violet yang cerah, senada dengan logo dan avatar
          - Gelap  : indigo pekat -> slate, lebih tenang supaya tidak lebih mencolok dari isi halaman
        */}
        <Card className="relative flex h-full flex-col overflow-hidden !border-indigo-400/30 bg-gradient-to-br from-blue-500 via-indigo-600 to-violet-700 shadow-lg shadow-indigo-500/20 dark:!border-indigo-300/15 dark:from-indigo-800 dark:via-indigo-900 dark:to-slate-900 dark:shadow-none">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full border-[24px] border-white/10 dark:border-indigo-300/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-white/10 blur-2xl dark:bg-violet-500/15" />
          <CardBody className="relative flex flex-1 flex-col">
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="rounded-full ring-4 ring-white/30 dark:ring-indigo-300/25">
                <Avatar name={user?.name} src={user?.avatar_url} size="lg" />
              </div>
              <p className="mt-3 text-lg font-semibold text-white">{user?.name}</p>
              <p className="max-w-full break-all text-sm text-indigo-100 dark:text-indigo-200">{user?.email}</p>
              <Badge value={user?.role} className="mt-3 !bg-white/20 !text-white dark:!bg-indigo-400/20 dark:!text-indigo-100" />
            </div>
            <dl className="mt-5 divide-y divide-white/15 rounded-xl bg-white/10 ring-1 ring-white/10 dark:divide-white/10 dark:bg-slate-950/40">
              <Detail icon={Phone} label="Phone" value={user?.phone} />
              <Detail icon={Building2} label="Department" value={user?.department} />
            </dl>
          </CardBody>
        </Card>

        <Section icon={User} title="Personal information" description="Update your name and contact details.">
          <form onSubmit={profile.handleSubmit(saveProfile)} className="flex flex-1 flex-col">
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" {...profile.register('name', { required: true })} />
              <Input label="Email" type="email" {...profile.register('email', { required: true })} />
              <Input label="Phone" {...profile.register('phone')} />
              <Input label="Department" {...profile.register('department')} />
            </CardBody>
            <div className={footerClass}>
              <Button type="submit" loading={savingProfile} className={buttonClass}>Save changes</Button>
            </div>
          </form>
        </Section>

        <Section icon={Palette} title="Appearance" description="Choose your theme.">
          <CardBody className="flex flex-1 items-center">
            <div className="grid w-full grid-cols-2 gap-3">
              {THEMES.map(({ id, label, icon: Icon, canvas, panel }) => {
                const active = theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(id)}
                    className={`rounded-xl border-2 p-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                      active
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15'
                        : 'border-slate-200 hover:border-blue-300 dark:border-slate-700 dark:hover:border-blue-700'
                    }`}
                  >
                    {/* Pratinjau mini tampilan aplikasi */}
                    <span className={`flex h-16 gap-1.5 rounded-lg p-1.5 ${canvas}`} aria-hidden="true">
                      <span className={`w-1/4 rounded ${panel}`} />
                      <span className="flex-1 space-y-1.5 pt-1">
                        <span className="block h-1.5 w-2/3 rounded-full bg-blue-500" />
                        <span className={`block h-6 rounded ${panel}`} />
                      </span>
                    </span>
                    <span
                      className={`mt-2 flex items-center gap-1.5 px-1 text-sm font-medium ${
                        active ? 'text-blue-700 dark:text-blue-200' : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Icon size={14} />
                      {label}
                      {active && <Check size={15} className="ml-auto" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Section>

        <Section icon={Lock} title="Change password" description="Use at least 6 characters.">
          <form onSubmit={pass.handleSubmit(savePassword)} className="flex flex-1 flex-col">
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Input
                label="New password"
                type="password"
                autoComplete="new-password"
                error={pass.formState.errors.password?.message}
                {...pass.register('password', { required: 'Required', minLength: { value: 6, message: 'Min 6 characters' } })}
              />
              <Input
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                error={pass.formState.errors.confirm?.message}
                {...pass.register('confirm', { validate: (v) => v === pass.watch('password') || 'Passwords do not match' })}
              />
            </CardBody>
            <div className={footerClass}>
              <Button type="submit" loading={savingPass} className={buttonClass}>Update password</Button>
            </div>
          </form>
        </Section>
      </div>
    </div>
  );
}