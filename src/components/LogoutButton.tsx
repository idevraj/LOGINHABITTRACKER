import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export function LogoutButton() {
  const { signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    toast.success('Logged out successfully');
    window.location.href = '/auth';
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleLogout}
      className="glass-button p-2 haptic-btn"
      title="Sign out"
    >
      <LogOut className="w-4 h-4 text-muted-foreground" />
    </Button>
  );
}
