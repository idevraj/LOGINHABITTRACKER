import { useState, useEffect } from 'react';
import { AppSection } from '@/types/goal';
import { CheckSquare, Target, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SectionToggleProps {
  section: AppSection;
  onSectionChange: (section: AppSection) => void;
}

export function SectionToggle({ section, onSectionChange }: SectionToggleProps) {
  const [animatingSection, setAnimatingSection] = useState<AppSection | null>(null);

  const handleClick = (newSection: AppSection) => {
    if (newSection === section) return;
    setAnimatingSection(newSection);
    onSectionChange(newSection);
  };

  useEffect(() => {
    if (animatingSection) {
      const timer = setTimeout(() => setAnimatingSection(null), 600);
      return () => clearTimeout(timer);
    }
  }, [animatingSection]);

  const IconWrapper = ({ 
    icon: Icon, 
    isActive, 
    isAnimating 
  }: { 
    icon: typeof CheckSquare; 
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
    <div className="section-toggle-container p-1 sm:p-1.5 flex gap-1 sm:gap-2 rounded-xl sm:rounded-2xl overflow-hidden animate-fade-in">
      <button
        onClick={() => handleClick('habits')}
        className={cn(
          "flex-1 py-2.5 sm:py-3 px-4 sm:px-6 rounded-lg sm:rounded-xl transition-all duration-300 flex items-center justify-center gap-2 sm:gap-2.5 text-xs sm:text-sm font-medium haptic-btn",
          section === 'habits' ? 'section-toggle-active' : 'section-toggle-inactive',
          animatingSection === 'habits' && 'scale-[1.02]'
        )}
      >
        <IconWrapper 
          icon={CheckSquare} 
          isActive={section === 'habits'} 
          isAnimating={animatingSection === 'habits'} 
        />
        <TextWrapper text="Habits" isAnimating={animatingSection === 'habits'} />
      </button>
      <button
        onClick={() => handleClick('journal')}
        className={cn(
          "flex-1 py-2.5 sm:py-3 px-4 sm:px-6 rounded-lg sm:rounded-xl transition-all duration-300 flex items-center justify-center gap-2 sm:gap-2.5 text-xs sm:text-sm font-medium haptic-btn",
          section === 'journal' ? 'section-toggle-active' : 'section-toggle-inactive',
          animatingSection === 'journal' && 'scale-[1.02]'
        )}
      >
        <IconWrapper 
          icon={BookOpen} 
          isActive={section === 'journal'} 
          isAnimating={animatingSection === 'journal'} 
        />
        <TextWrapper text="Journal" isAnimating={animatingSection === 'journal'} />
      </button>
      <button
        onClick={() => handleClick('goals')}
        className={cn(
          "flex-1 py-2.5 sm:py-3 px-4 sm:px-6 rounded-lg sm:rounded-xl transition-all duration-300 flex items-center justify-center gap-2 sm:gap-2.5 text-xs sm:text-sm font-medium haptic-btn",
          section === 'goals' ? 'section-toggle-active' : 'section-toggle-inactive',
          animatingSection === 'goals' && 'scale-[1.02]'
        )}
      >
        <IconWrapper 
          icon={Target} 
          isActive={section === 'goals'} 
          isAnimating={animatingSection === 'goals'} 
        />
        <TextWrapper text="Goals" isAnimating={animatingSection === 'goals'} />
      </button>
    </div>
  );
}
