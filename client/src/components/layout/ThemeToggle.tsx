import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/hooks/useAuth';
import { useUpdateMeMutation } from '@/api/auth';

export function ThemeToggle() {
  const { resolved, setPreference } = useTheme();
  const { user } = useAuth();
  const updateMe = useUpdateMeMutation();
  const next = resolved === 'dark' ? 'light' : 'dark';

  const toggle = () => {
    setPreference(next);
    // Remember the choice on the account too (best effort, silent on failure).
    if (user) updateMe.mutate({ theme: next });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      {resolved === 'dark' ? (
        <Sun className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Moon className="h-5 w-5" aria-hidden="true" />
      )}
    </Button>
  );
}
