import { useState, useEffect, useRef } from 'react';
import { Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);
  const [ripple, setRipple] = useState<{ x: number; y: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem('theme');
    if (stored === 'light') {
      setIsDark(false);
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      setIsDark(true);
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, []);

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setRipple({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }

    setIsAnimating(true);
    const newIsDark = !isDark;
    setIsDark(newIsDark);
    
    if (newIsDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
      localStorage.setItem('theme', 'light');
    }

    setTimeout(() => {
      setIsAnimating(false);
      setRipple(null);
    }, 600);
  };

  return (
    <Button
      ref={buttonRef}
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      className={cn(
        "glass-button p-2 transition-all duration-500 ease-out relative overflow-hidden haptic-btn",
        isAnimating && "scale-110"
      )}
    >
      {/* Ripple effect */}
      {ripple && (
        <span
          className="absolute rounded-full animate-ripple pointer-events-none"
          style={{
            left: ripple.x,
            top: ripple.y,
            background: isDark 
              ? 'radial-gradient(circle, hsl(var(--neon-yellow) / 0.4) 0%, transparent 70%)'
              : 'radial-gradient(circle, hsl(var(--neon-cyan) / 0.4) 0%, transparent 70%)',
          }}
        />
      )}
      <div className="relative w-4 h-4 z-10">
        <Sun 
          className={cn(
            "w-4 h-4 absolute inset-0 transition-all duration-500",
            isDark ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100',
            isAnimating && !isDark && 'animate-icon-pop',
            "text-neon-yellow"
          )}
        />
        <Moon 
          className={cn(
            "w-4 h-4 absolute inset-0 transition-all duration-500",
            isDark ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-0',
            isAnimating && isDark && 'animate-icon-pop',
            "text-neon-cyan"
          )}
        />
      </div>
    </Button>
  );
}
