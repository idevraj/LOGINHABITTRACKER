import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export function SupportPopover() {
  const navigate = useNavigate();

  return (
    <Button 
      variant="outline" 
      size="sm"
      className="glass-button p-2 group haptic-btn"
      onClick={() => navigate('/support')}
      title="Settings"
    >
      <Settings className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:rotate-45 transition-all duration-300" />
    </Button>
  );
}
