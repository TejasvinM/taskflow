import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { LogOut, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useUpdateMeMutation } from '@/api/auth';
import { getErrorMessage } from '@/api/client';
import { cn } from '@/lib/utils';
import type { ThemePreference } from '@/types';

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80, 'Name is too long'),
});
type ProfileValues = z.infer<typeof profileSchema>;

const THEMES: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
      <div className="mt-5">{children}</div>
    </Card>
  );
}

export default function SettingsPage() {
  useDocumentTitle('Settings');
  const { user, logout } = useAuth();
  const { preference, setPreference } = useTheme();
  const updateMe = useUpdateMeMutation();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    values: { name: user?.name ?? '' },
  });

  const saveProfile = async ({ name }: ProfileValues) => {
    try {
      const updated = await updateMe.mutateAsync({ name });
      reset({ name: updated.name });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update profile'));
    }
  };

  const changeTheme = (theme: ThemePreference) => {
    const previous = preference;
    setPreference(theme); // apply instantly
    updateMe.mutate(
      { theme },
      {
        onSuccess: () => toast.success('Theme preference saved', { id: 'theme' }),
        onError: (err) => {
          setPreference(previous);
          toast.error(getErrorMessage(err, 'Could not save theme'), { id: 'theme' });
        },
      },
    );
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Signed out');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (!user) return null;

  return (
    <>
      <PageHeader title="Settings" description="Manage your profile and preferences." />
      <div className="max-w-2xl space-y-6">
        <Section title="Profile" description="This is how you appear in TaskFlow.">
          <form onSubmit={handleSubmit(saveProfile)} noValidate className="space-y-4">
            <Input
              label="Name"
              autoComplete="name"
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Email"
              type="email"
              value={user.email}
              readOnly
              disabled
              hint="Your email can't be changed."
            />
            <div className="flex justify-end">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                Save changes
              </Button>
            </div>
          </form>
        </Section>

        <Section
          title="Appearance"
          description="Choose how TaskFlow looks on this device and account."
        >
          <fieldset>
            <legend className="sr-only">Theme</legend>
            <div className="grid grid-cols-3 gap-3">
              {THEMES.map(({ value, label, icon: Icon }) => {
                const checked = preference === value;
                return (
                  <label
                    key={value}
                    className={cn(
                      'flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-colors',
                      'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500',
                      checked
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300',
                    )}
                  >
                    <input
                      type="radio"
                      name="theme"
                      value={value}
                      checked={checked}
                      onChange={() => changeTheme(value)}
                      className="sr-only"
                    />
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {label}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Section>

        <Section title="Session" description={`Signed in as ${user.email}.`}>
          <Button variant="secondary" onClick={handleLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
          </Button>
        </Section>
      </div>
    </>
  );
}
