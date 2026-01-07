import { useState, useEffect } from "react";
import { Stethoscope, Heart, Sparkles, Star, MessageCircle } from "lucide-react";

interface AnimatedMascotProps {
  variant?: "staff" | "admin";
}

const staffMessages = [
  { text: "Welcome back, healthcare hero! 💪", emoji: "👋" },
  { text: "Ready to make a difference today?", emoji: "✨" },
  { text: "Your patients are waiting for you!", emoji: "🏥" },
  { text: "Let's provide excellent care together!", emoji: "💙" },
  { text: "Every patient matters. You matter too!", emoji: "🌟" },
];

const adminMessages = [
  { text: "Welcome, Commander! 🎖️", emoji: "👋" },
  { text: "System is running smoothly!", emoji: "✅" },
  { text: "Ready to manage the clinic?", emoji: "⚙️" },
  { text: "All systems operational!", emoji: "🚀" },
  { text: "Your team is counting on you!", emoji: "👥" },
];

const AnimatedMascot = ({ variant = "staff" }: AnimatedMascotProps) => {
  const [currentMessage, setCurrentMessage] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isWaving, setIsWaving] = useState(false);
  const [isJumping, setIsJumping] = useState(false);

  const messages = variant === "admin" ? adminMessages : staffMessages;

  useEffect(() => {
    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setCurrentMessage((prev) => (prev + 1) % messages.length);
        setIsVisible(true);
      }, 300);
    }, 5000);

    return () => clearInterval(interval);
  }, [messages.length]);

  // Random wave animation
  useEffect(() => {
    const waveInterval = setInterval(() => {
      if (!isHovered) {
        setIsWaving(true);
        setTimeout(() => setIsWaving(false), 1000);
      }
    }, 8000);

    return () => clearInterval(waveInterval);
  }, [isHovered]);

  // Random jump animation
  useEffect(() => {
    const jumpInterval = setInterval(() => {
      if (!isHovered) {
        setIsJumping(true);
        setTimeout(() => setIsJumping(false), 500);
      }
    }, 12000);

    return () => clearInterval(jumpInterval);
  }, [isHovered]);

  const handleClick = () => {
    setIsJumping(true);
    setTimeout(() => setIsJumping(false), 500);
  };

  const isAdminVariant = variant === "admin";

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Message Bubble */}
      <div 
        className={`
          relative px-6 py-4 rounded-2xl max-w-xs text-center
          transition-all duration-300 ease-out
          ${isVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'}
          ${isAdminVariant 
            ? 'bg-gradient-to-br from-slate-700/80 to-slate-800/80 backdrop-blur-sm border border-slate-600/50' 
            : 'bg-white/20 backdrop-blur-sm border border-white/30'
          }
        `}
      >
        <div className="flex items-center gap-2 justify-center">
          <span className="text-2xl animate-bounce">{messages[currentMessage].emoji}</span>
          <p className={`font-medium ${isAdminVariant ? 'text-white' : 'text-white'}`}>
            {messages[currentMessage].text}
          </p>
        </div>
        {/* Bubble Tail */}
        <div 
          className={`
            absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45
            ${isAdminVariant 
              ? 'bg-gradient-to-br from-slate-700/80 to-slate-800/80 border-r border-b border-slate-600/50' 
              : 'bg-white/20 border-r border-b border-white/30'
            }
          `}
        />
        {/* Sparkles */}
        <Sparkles 
          className={`
            absolute -top-2 -right-2 w-5 h-5 
            ${isAdminVariant ? 'text-amber-400' : 'text-yellow-300'}
            animate-pulse
          `}
        />
      </div>

      {/* Character Container */}
      <div 
        className={`
          relative cursor-pointer select-none
          transition-all duration-300
          ${isJumping ? 'animate-[bounce_0.5s_ease-out]' : ''}
          ${isHovered ? 'scale-110' : 'scale-100'}
        `}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleClick}
      >
        {/* Glow Effect */}
        <div 
          className={`
            absolute inset-0 rounded-full blur-2xl
            transition-all duration-300
            ${isAdminVariant 
              ? 'bg-amber-500/30' 
              : 'bg-primary/30'
            }
            ${isHovered ? 'scale-150 opacity-100' : 'scale-100 opacity-50'}
          `}
        />

        {/* Main Character Body */}
        <div 
          className={`
            relative w-32 h-32 rounded-full flex items-center justify-center
            transition-all duration-300 shadow-2xl
            ${isAdminVariant 
              ? 'bg-gradient-to-br from-slate-600 via-slate-700 to-slate-800 border-4 border-amber-500/50' 
              : 'bg-gradient-to-br from-primary via-primary/90 to-primary/70 border-4 border-white/30'
            }
            ${isHovered ? 'rotate-6' : 'rotate-0'}
          `}
        >
          {/* Face */}
          <div className="relative">
            {/* Eyes */}
            <div className="flex gap-4 mb-2">
              <div 
                className={`
                  w-4 h-4 rounded-full bg-white shadow-inner
                  transition-all duration-200
                  ${isHovered ? 'scale-125' : 'scale-100'}
                `}
              >
                <div 
                  className={`
                    w-2 h-2 rounded-full bg-slate-800 ml-1.5 mt-1
                    transition-all duration-200
                    ${isHovered ? 'ml-0.5' : 'ml-1.5'}
                  `}
                />
              </div>
              <div 
                className={`
                  w-4 h-4 rounded-full bg-white shadow-inner
                  transition-all duration-200
                  ${isHovered ? 'scale-125' : 'scale-100'}
                `}
              >
                <div 
                  className={`
                    w-2 h-2 rounded-full bg-slate-800 ml-1.5 mt-1
                    transition-all duration-200
                    ${isHovered ? 'ml-2' : 'ml-1.5'}
                  `}
                />
              </div>
            </div>

            {/* Blush */}
            <div className="flex justify-between w-16 absolute -left-2 top-2">
              <div 
                className={`
                  w-3 h-2 rounded-full bg-pink-300/60
                  transition-opacity duration-300
                  ${isHovered ? 'opacity-100' : 'opacity-0'}
                `}
              />
              <div 
                className={`
                  w-3 h-2 rounded-full bg-pink-300/60
                  transition-opacity duration-300
                  ${isHovered ? 'opacity-100' : 'opacity-0'}
                `}
              />
            </div>

            {/* Mouth */}
            <div 
              className={`
                mx-auto mt-1 rounded-full bg-white/90
                transition-all duration-300
                ${isHovered 
                  ? 'w-6 h-4 rounded-b-full rounded-t-none' 
                  : 'w-4 h-2'
                }
              `}
            />
          </div>

          {/* Stethoscope/Shield Icon */}
          <div 
            className={`
              absolute -bottom-1 -right-1 p-2 rounded-full shadow-lg
              transition-all duration-300
              ${isAdminVariant 
                ? 'bg-gradient-to-br from-amber-400 to-amber-600' 
                : 'bg-gradient-to-br from-white to-slate-100'
              }
              ${isHovered ? 'scale-125 rotate-12' : 'scale-100 rotate-0'}
            `}
          >
            {isAdminVariant ? (
              <Star className="w-5 h-5 text-slate-800" fill="currentColor" />
            ) : (
              <Stethoscope className="w-5 h-5 text-primary" />
            )}
          </div>

          {/* Heart Icon (Staff Only) */}
          {!isAdminVariant && (
            <div 
              className={`
                absolute -top-2 -left-2 p-1.5 rounded-full bg-red-400 shadow-lg
                transition-all duration-300
                ${isHovered ? 'scale-125 animate-pulse' : 'scale-100'}
              `}
            >
              <Heart className="w-4 h-4 text-white" fill="currentColor" />
            </div>
          )}

          {/* Waving Hand */}
          <div 
            className={`
              absolute -right-6 top-4 text-3xl origin-bottom-left
              transition-all duration-200
              ${isWaving || isHovered 
                ? 'opacity-100 animate-[wave_0.5s_ease-in-out_infinite]' 
                : 'opacity-0'
              }
            `}
            style={{
              animationName: isWaving || isHovered ? 'wave' : 'none',
            }}
          >
            👋
          </div>
        </div>

        {/* Floating Stars */}
        <div className="absolute -top-4 -left-4">
          <Star 
            className={`
              w-4 h-4 
              ${isAdminVariant ? 'text-amber-400' : 'text-yellow-300'}
              ${isHovered ? 'animate-spin' : 'animate-pulse'}
            `}
            fill="currentColor"
          />
        </div>
        <div className="absolute -top-2 -right-6">
          <Sparkles 
            className={`
              w-5 h-5 
              ${isAdminVariant ? 'text-amber-300' : 'text-yellow-200'}
              animate-pulse delay-100
            `}
          />
        </div>
      </div>

      {/* Hint Text */}
      <p 
        className={`
          text-sm transition-all duration-300
          ${isAdminVariant ? 'text-slate-400' : 'text-white/60'}
          ${isHovered ? 'opacity-100' : 'opacity-0'}
        `}
      >
        Click me! 🎉
      </p>

      {/* Custom Wave Animation */}
      <style>{`
        @keyframes wave {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(20deg); }
          75% { transform: rotate(-10deg); }
        }
      `}</style>
    </div>
  );
};

export default AnimatedMascot;
