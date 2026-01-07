import { useState, useEffect } from 'react';
import { ViewMode } from '@/types/habit';
import { BarChart3, Calendar, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ViewToggleProps {
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
}

export function ViewToggle({ mode, onModeChange }: ViewToggleProps) {
  const [animatingMode, setAnimatingMode] = useState<ViewMode | null>(null);

  const handleClick = (newMode: ViewMode) => {
    if (newMode === mode) return;
    setAnimatingMode(newMode);
    onModeChange(newMode);
  };

  useEffect(() => {
    if (animatingMode) {
      const timer = setTimeout(() => setAnimatingMode(null), 600);
      return () => clearTimeout(timer);
    }
  }, [animatingMode]);

  const IconWrapper = ({ 
    icon: Icon, 
    isActive, 
    isAnimating 
  }: { 
    icon: typeof Calendar; 
    isActive: boolean; 
    isAnimating: boolean;
  }) => (
    <span className={cn(
      "inline-flex transition-all duration-300",
      isAnimating && "animate-icon-pop"
    )}>
      <Icon 
        className={cn(
          "w-3.5 h-3.5 sm:w-4 sm:h-4 transition-all duration-300",
          isAnimating && "animate-icon-spin",
          isActive && "drop-shadow-[0_0_8px_currentColor]"
        )} 
      />
    </span>
  );

  const TextWrapper = ({ 
    text, 
    isAnimating 
  }: { 
    text: string; 
    isAnimating: boolean;
  }) => (
    <span 
      className={cn(
        "transition-all duration-300 inline-block overflow-hidden"
      )}
    >
      {text.split('').map((char, i) => (
        <span
          key={i}
          className={cn(
            "inline-block transition-all",
            isAnimating && "animate-char-fade"
          )}
          style={{
            animationDelay: isAnimating ? `${i * 40}ms` : '0ms'
          }}
        >
          {char}
        </span>
      ))}
    </span>
  );

  return (
    <div className="card-neon p-1.5 sm:p-2 flex gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl overflow-hidden animate-fade-in">
      <button
        onClick={() => handleClick('monthly')}
        className={cn(
          "flex-1 py-2.5 sm:py-3 px-3 sm:px-6 rounded-lg sm:rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium haptic-btn",
          mode === 'monthly' ? 'toggle-active' : 'toggle-inactive',
          animatingMode === 'monthly' && 'scale-[1.02]'
        )}
      >
        <IconWrapper 
          icon={Calendar} 
          isActive={mode === 'monthly'} 
          isAnimating={animatingMode === 'monthly'} 
        />
        <TextWrapper text="Monthly" isAnimating={animatingMode === 'monthly'} />
      </button>
      <button
        onClick={() => handleClick('weekly')}
        className={cn(
          "flex-1 py-2.5 sm:py-3 px-3 sm:px-6 rounded-lg sm:rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium haptic-btn",
          mode === 'weekly' ? 'toggle-active' : 'toggle-inactive',
          animatingMode === 'weekly' && 'scale-[1.02]'
        )}
      >
        <IconWrapper 
          icon={CalendarDays} 
          isActive={mode === 'weekly'} 
          isAnimating={animatingMode === 'weekly'} 
        />
        <TextWrapper text="Weekly" isAnimating={animatingMode === 'weekly'} />
      </button>
      <button
        onClick={() => handleClick('analytics')}
        className={cn(
          "flex-1 py-2.5 sm:py-3 px-3 sm:px-6 rounded-lg sm:rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium haptic-btn",
          mode === 'analytics' ? 'toggle-active' : 'toggle-inactive',
          animatingMode === 'analytics' && 'scale-[1.02]'
        )}
      >
        <IconWrapper 
          icon={BarChart3} 
          isActive={mode === 'analytics'} 
          isAnimating={animatingMode === 'analytics'} 
        />
        <TextWrapper text="Analytics" isAnimating={animatingMode === 'analytics'} />
      </button>
    </div>
  );
}
