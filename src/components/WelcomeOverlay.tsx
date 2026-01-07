import { useState, useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function WelcomeOverlay() {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const { user, isLoading: authLoading } = useAuth();
  const hasInitialized = useRef(false);

  useEffect(() => {
    // Prevent re-initialization
    if (hasInitialized.current) return;
    
    // Check if user has seen welcome before in this session
    const hasSeenWelcome = sessionStorage.getItem('hasSeenWelcome');
    if (hasSeenWelcome) {
      return;
    }

    // Wait for auth to load before showing
    if (authLoading) return;

    // Mark as initialized and show overlay
    hasInitialized.current = true;
    setIsVisible(true);

    // Animate progress smoothly
    const progressInterval = setInterval(() => {
      setLoadProgress(prev => {
        if (prev >= 100) return 100;
        return prev + 3;
      });
    }, 30);

    // Start exit animation after delay
    const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, 1800);

    // Remove from DOM after animation
    const removeTimer = setTimeout(() => {
      setIsVisible(false);
      sessionStorage.setItem('hasSeenWelcome', 'true');
      
      // If not logged in, redirect to auth
      if (!user) {
        window.location.href = '/auth';
      }
    }, 2500);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [authLoading, user]);

  if (!isVisible) return null;

  return (
    <div 
      className={`fixed inset-0 z-[100] flex items-center justify-center transition-all duration-700 ease-out ${
        isExiting ? 'opacity-0 scale-110' : 'opacity-100 scale-100'
      }`}
      style={{
        background: 'linear-gradient(145deg, hsl(220 25% 4%) 0%, hsl(230 30% 6%) 35%, hsl(220 28% 5%) 65%, hsl(225 22% 3%) 100%)',
      }}
    >
      {/* Animated orbs - simplified for performance */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Red orb - top */}
        <div 
          className={`absolute w-64 h-64 rounded-full transition-all duration-1000 ease-out ${
            isExiting ? 'scale-150 opacity-0' : 'scale-100 opacity-100'
          }`}
          style={{
            top: '10%',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'radial-gradient(ellipse at 40% 40%, hsl(0 85% 55% / 0.4) 0%, hsl(0 80% 45% / 0.15) 40%, transparent 70%)',
            filter: 'blur(40px)',
          }}
        />
        
        {/* Primary blue orb */}
        <div 
          className={`absolute w-80 h-80 rounded-full transition-all duration-1000 ease-out ${
            isExiting ? 'scale-150 opacity-0' : 'scale-100 opacity-100'
          }`}
          style={{
            top: '15%',
            right: '10%',
            background: 'radial-gradient(ellipse at 35% 35%, hsl(220 90% 60% / 0.4) 0%, hsl(220 85% 50% / 0.15) 45%, transparent 70%)',
            filter: 'blur(50px)',
          }}
        />
        
        {/* Purple orb - center */}
        <div 
          className={`absolute w-96 h-96 rounded-full transition-all duration-1200 ease-out ${
            isExiting ? 'scale-200 opacity-0' : 'scale-100 opacity-100'
          }`}
          style={{
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'radial-gradient(ellipse at 50% 50%, hsl(260 80% 58% / 0.3) 0%, hsl(260 75% 50% / 0.1) 45%, transparent 65%)',
            filter: 'blur(60px)',
          }}
        />

        {/* Teal orb - bottom left */}
        <div 
          className={`absolute w-72 h-72 rounded-full transition-all duration-1000 ease-out ${
            isExiting ? 'scale-150 opacity-0' : 'scale-100 opacity-100'
          }`}
          style={{
            bottom: '10%',
            left: '10%',
            background: 'radial-gradient(ellipse at 45% 45%, hsl(180 85% 48% / 0.3) 0%, hsl(180 80% 40% / 0.1) 50%, transparent 70%)',
            filter: 'blur(45px)',
          }}
        />
      </div>

      {/* Glass card container */}
      <div 
        className={`relative z-10 text-center p-8 sm:p-10 rounded-3xl transition-all duration-600 ease-out ${
          isExiting ? 'translate-y-8 opacity-0 scale-95' : 'translate-y-0 opacity-100 scale-100'
        }`}
        style={{
          background: 'linear-gradient(145deg, hsl(220 30% 12% / 0.6), hsl(220 25% 8% / 0.4))',
          backdropFilter: 'blur(24px) saturate(150%)',
          WebkitBackdropFilter: 'blur(24px) saturate(150%)',
          border: '1px solid hsl(0 0% 100% / 0.1)',
          boxShadow: '0 0 60px hsl(220 90% 55% / 0.12), 0 20px 40px hsl(0 0% 0% / 0.3)',
        }}
      >
        {/* Sparkle icon with glow */}
        <div className="flex items-center justify-center mb-6">
          <div 
            className="p-4 rounded-2xl"
            style={{
              background: 'linear-gradient(145deg, hsl(220 85% 55% / 0.3), hsl(260 80% 55% / 0.2))',
              boxShadow: '0 0 20px hsl(220 90% 55% / 0.3)',
            }}
          >
            <Sparkles className="w-10 h-10 text-primary" style={{ filter: 'drop-shadow(0 0 6px hsl(220 90% 60%))' }} />
          </div>
        </div>
        
        {/* Welcome text */}
        <h1 
          className="text-4xl sm:text-5xl font-bold mb-4 tracking-tight"
          style={{ 
            background: 'linear-gradient(135deg, hsl(195 100% 60%) 0%, hsl(220 90% 65%) 25%, hsl(260 85% 68%) 50%, hsl(320 90% 65%) 75%, hsl(0 85% 60%) 100%)',
            backgroundSize: '200% 200%',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            animation: 'welcome-gradient-flow 3s ease-in-out infinite',
            filter: 'drop-shadow(0 2px 8px hsl(220 90% 55% / 0.25))',
          }}
        >
          {user ? 'Welcome Back' : 'Welcome'}
        </h1>
        
        <p className="text-lg text-muted-foreground/90 font-medium tracking-wide">
          {user ? "Let's build great habits today ✨" : 'Your journey to better habits starts here ✨'}
        </p>
      </div>

      {/* Loading bar */}
      <div 
        className="absolute bottom-12 left-1/2 -translate-x-1/2 w-48 h-1.5 rounded-full overflow-hidden"
        style={{
          background: 'hsl(220 30% 15% / 0.6)',
          border: '1px solid hsl(0 0% 100% / 0.06)',
        }}
      >
        <div 
          className="h-full rounded-full transition-all duration-75 ease-out"
          style={{
            width: `${loadProgress}%`,
            background: 'linear-gradient(90deg, hsl(220 90% 55%) 0%, hsl(260 85% 60%) 50%, hsl(320 85% 60%) 100%)',
            boxShadow: '0 0 12px hsl(220 90% 55% / 0.4)',
          }}
        />
      </div>

      <style>{`
        @keyframes welcome-gradient-flow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
    </div>
  );
}
