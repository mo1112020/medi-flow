import { useState, useEffect } from "react";
import { Stethoscope, Heart, Sparkles, Star } from "lucide-react";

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
  const [isWalking, setIsWalking] = useState(false);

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

  // Walking animation on hover
  useEffect(() => {
    if (isHovered) {
      setIsWalking(true);
    } else {
      setIsWalking(false);
    }
  }, [isHovered]);

  const handleClick = () => {
    setIsJumping(true);
    setTimeout(() => setIsJumping(false), 500);
  };

  const isAdminVariant = variant === "admin";

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Message Bubble */}
      <div 
        className={`
          relative px-5 py-3 rounded-2xl max-w-xs text-center
          transition-all duration-300 ease-out shadow-lg
          ${isVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'}
          ${isAdminVariant 
            ? 'bg-gradient-to-br from-slate-700/90 to-slate-800/90 backdrop-blur-md border border-slate-500/40' 
            : 'bg-white/25 backdrop-blur-md border border-white/40'
          }
        `}
      >
        <div className="flex items-center gap-2 justify-center">
          <span className="text-xl animate-bounce">{messages[currentMessage].emoji}</span>
          <p className={`font-medium text-sm ${isAdminVariant ? 'text-white' : 'text-white'}`}>
            {messages[currentMessage].text}
          </p>
        </div>
        {/* Bubble Tail */}
        <div 
          className={`
            absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45
            ${isAdminVariant 
              ? 'bg-gradient-to-br from-slate-700/90 to-slate-800/90 border-r border-b border-slate-500/40' 
              : 'bg-white/25 border-r border-b border-white/40'
            }
          `}
        />
        <Sparkles 
          className={`
            absolute -top-2 -right-2 w-4 h-4 
            ${isAdminVariant ? 'text-amber-400' : 'text-yellow-300'}
            animate-pulse
          `}
        />
      </div>

      {/* Full Character Container */}
      <div 
        className={`
          relative cursor-pointer select-none
          transition-all duration-300
          ${isJumping ? 'animate-[bounce_0.5s_ease-out]' : ''}
          ${isHovered ? 'scale-105' : 'scale-100'}
        `}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleClick}
      >
        {/* Glow Effect */}
        <div 
          className={`
            absolute top-0 left-1/2 -translate-x-1/2 w-28 h-28 rounded-full blur-2xl
            transition-all duration-300
            ${isAdminVariant 
              ? 'bg-amber-500/25' 
              : 'bg-primary/25'
            }
            ${isHovered ? 'scale-150 opacity-100' : 'scale-100 opacity-40'}
          `}
        />

        {/* Character Body Group */}
        <div className="relative flex flex-col items-center">
          
          {/* Head */}
          <div 
            className={`
              relative w-24 h-24 rounded-full flex items-center justify-center
              transition-all duration-300 shadow-xl z-10
              ${isAdminVariant 
                ? 'bg-gradient-to-br from-slate-500 via-slate-600 to-slate-700 border-3 border-amber-500/60' 
                : 'bg-gradient-to-br from-primary via-primary/90 to-primary/80 border-3 border-white/40'
              }
              ${isHovered ? 'rotate-3' : 'rotate-0'}
            `}
            style={{ borderWidth: '3px' }}
          >
            {/* Face */}
            <div className="relative">
              {/* Eyebrows */}
              <div className="flex gap-6 mb-1 justify-center">
                <div 
                  className={`
                    w-3 h-1 rounded-full bg-slate-800/60
                    transition-all duration-200
                    ${isHovered ? '-rotate-12 -translate-y-0.5' : 'rotate-0'}
                  `}
                />
                <div 
                  className={`
                    w-3 h-1 rounded-full bg-slate-800/60
                    transition-all duration-200
                    ${isHovered ? 'rotate-12 -translate-y-0.5' : 'rotate-0'}
                  `}
                />
              </div>

              {/* Eyes */}
              <div className="flex gap-5 mb-1">
                <div 
                  className={`
                    w-5 h-5 rounded-full bg-white shadow-inner
                    transition-all duration-200
                    ${isHovered ? 'scale-110' : 'scale-100'}
                  `}
                >
                  <div 
                    className={`
                      w-2.5 h-2.5 rounded-full bg-slate-800 mt-1 ml-1.5
                      transition-all duration-200
                      ${isHovered ? 'ml-0.5 scale-90' : 'ml-1.5'}
                    `}
                  >
                    <div className="w-1 h-1 rounded-full bg-white ml-0.5 mt-0.5" />
                  </div>
                </div>
                <div 
                  className={`
                    w-5 h-5 rounded-full bg-white shadow-inner
                    transition-all duration-200
                    ${isHovered ? 'scale-110' : 'scale-100'}
                  `}
                >
                  <div 
                    className={`
                      w-2.5 h-2.5 rounded-full bg-slate-800 mt-1 ml-1.5
                      transition-all duration-200
                      ${isHovered ? 'ml-2 scale-90' : 'ml-1.5'}
                    `}
                  >
                    <div className="w-1 h-1 rounded-full bg-white ml-0.5 mt-0.5" />
                  </div>
                </div>
              </div>

              {/* Blush */}
              <div className="flex justify-between w-14 absolute -left-1 top-5">
                <div 
                  className={`
                    w-3 h-2 rounded-full bg-pink-400/50
                    transition-opacity duration-300
                    ${isHovered ? 'opacity-100' : 'opacity-0'}
                  `}
                />
                <div 
                  className={`
                    w-3 h-2 rounded-full bg-pink-400/50
                    transition-opacity duration-300
                    ${isHovered ? 'opacity-100' : 'opacity-0'}
                  `}
                />
              </div>

              {/* Nose */}
              <div className="flex justify-center">
                <div className="w-2 h-1.5 rounded-full bg-slate-700/30" />
              </div>

              {/* Mouth */}
              <div 
                className={`
                  mx-auto mt-1 bg-white/90 overflow-hidden
                  transition-all duration-300
                  ${isHovered 
                    ? 'w-5 h-3 rounded-b-full rounded-t-sm' 
                    : 'w-3 h-1.5 rounded-full'
                  }
                `}
              >
                {isHovered && (
                  <div className="w-full h-1 bg-pink-300 mt-1.5 rounded-full" />
                )}
              </div>
            </div>

            {/* Stethoscope/Shield Badge */}
            <div 
              className={`
                absolute -bottom-1 -right-1 p-1.5 rounded-full shadow-lg
                transition-all duration-300
                ${isAdminVariant 
                  ? 'bg-gradient-to-br from-amber-400 to-amber-600' 
                  : 'bg-gradient-to-br from-white to-slate-100'
                }
                ${isHovered ? 'scale-110 rotate-12' : 'scale-100 rotate-0'}
              `}
            >
              {isAdminVariant ? (
                <Star className="w-4 h-4 text-slate-800" fill="currentColor" />
              ) : (
                <Stethoscope className="w-4 h-4 text-primary" />
              )}
            </div>

            {/* Heart Badge (Staff Only) */}
            {!isAdminVariant && (
              <div 
                className={`
                  absolute -top-1 -left-1 p-1 rounded-full bg-red-400 shadow-lg
                  transition-all duration-300
                  ${isHovered ? 'scale-110 animate-pulse' : 'scale-100'}
                `}
              >
                <Heart className="w-3 h-3 text-white" fill="currentColor" />
              </div>
            )}

            {/* Waving Hand */}
            <div 
              className={`
                absolute -right-5 top-2 text-2xl origin-bottom-left
                transition-all duration-200
                ${isWaving || isHovered 
                  ? 'opacity-100 animate-[wave_0.5s_ease-in-out_infinite]' 
                  : 'opacity-0'
                }
              `}
            >
              👋
            </div>
          </div>

          {/* Neck */}
          <div 
            className={`
              w-8 h-3 -mt-1 z-0
              ${isAdminVariant 
                ? 'bg-gradient-to-b from-slate-600 to-slate-700' 
                : 'bg-gradient-to-b from-primary/90 to-primary'
              }
            `}
          />

          {/* Body/Torso */}
          <div 
            className={`
              relative w-20 h-14 rounded-t-2xl rounded-b-lg -mt-1
              transition-all duration-300 shadow-lg
              ${isAdminVariant 
                ? 'bg-gradient-to-br from-slate-600 via-slate-700 to-slate-800' 
                : 'bg-gradient-to-br from-white via-slate-50 to-slate-100'
              }
              ${isHovered ? 'scale-x-105' : 'scale-x-100'}
            `}
          >
            {/* Lab Coat Details */}
            <div className="absolute inset-x-0 top-1 flex justify-center">
              <div 
                className={`
                  w-0.5 h-10 
                  ${isAdminVariant ? 'bg-slate-500/50' : 'bg-slate-200'}
                `}
              />
            </div>
            
            {/* Pocket */}
            <div 
              className={`
                absolute top-3 left-2 w-5 h-4 rounded-sm
                ${isAdminVariant ? 'bg-slate-500/40 border border-slate-400/30' : 'bg-primary/10 border border-primary/20'}
              `}
            >
              {/* Pen */}
              <div 
                className={`
                  absolute -top-1 left-1 w-0.5 h-3 rounded-full
                  ${isAdminVariant ? 'bg-amber-400' : 'bg-primary'}
                `}
              />
            </div>

            {/* Name Badge */}
            <div 
              className={`
                absolute top-2 right-2 w-4 h-5 rounded-sm
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-amber-400 to-amber-500' 
                  : 'bg-gradient-to-b from-primary to-primary/80'
                }
              `}
            />

            {/* Arms */}
            <div 
              className={`
                absolute -left-4 top-2 w-4 h-10 rounded-full
                transition-all duration-300
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-slate-500 to-slate-600' 
                  : 'bg-gradient-to-b from-white to-slate-100'
                }
                ${isHovered ? 'rotate-12' : 'rotate-0'}
              `}
              style={{ transformOrigin: 'top center' }}
            >
              {/* Hand */}
              <div 
                className={`
                  absolute -bottom-1 -left-0.5 w-5 h-5 rounded-full
                  ${isAdminVariant ? 'bg-slate-500' : 'bg-primary/80'}
                `}
              />
            </div>
            <div 
              className={`
                absolute -right-4 top-2 w-4 h-10 rounded-full
                transition-all duration-300
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-slate-500 to-slate-600' 
                  : 'bg-gradient-to-b from-white to-slate-100'
                }
                ${isHovered ? '-rotate-12' : 'rotate-0'}
              `}
              style={{ transformOrigin: 'top center' }}
            >
              {/* Hand */}
              <div 
                className={`
                  absolute -bottom-1 -right-0.5 w-5 h-5 rounded-full
                  ${isAdminVariant ? 'bg-slate-500' : 'bg-primary/80'}
                `}
              />
            </div>
          </div>

          {/* Legs Container */}
          <div className="flex gap-2 -mt-1">
            {/* Left Leg */}
            <div 
              className={`
                w-6 h-12 rounded-b-lg
                transition-all duration-200
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-slate-700 to-slate-800' 
                  : 'bg-gradient-to-b from-slate-600 to-slate-700'
                }
                ${isWalking ? 'animate-[walkLeft_0.4s_ease-in-out_infinite]' : ''}
              `}
            >
              {/* Shoe */}
              <div 
                className={`
                  absolute bottom-0 -left-1 w-8 h-4 rounded-lg
                  ${isAdminVariant 
                    ? 'bg-gradient-to-r from-amber-600 to-amber-700' 
                    : 'bg-gradient-to-r from-slate-800 to-slate-900'
                  }
                `}
              />
            </div>
            {/* Right Leg */}
            <div 
              className={`
                w-6 h-12 rounded-b-lg
                transition-all duration-200
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-slate-700 to-slate-800' 
                  : 'bg-gradient-to-b from-slate-600 to-slate-700'
                }
                ${isWalking ? 'animate-[walkRight_0.4s_ease-in-out_infinite]' : ''}
              `}
            >
              {/* Shoe */}
              <div 
                className={`
                  absolute bottom-0 -right-1 w-8 h-4 rounded-lg
                  ${isAdminVariant 
                    ? 'bg-gradient-to-r from-amber-700 to-amber-600' 
                    : 'bg-gradient-to-r from-slate-900 to-slate-800'
                  }
                `}
              />
            </div>
          </div>
        </div>

        {/* Floating Stars */}
        <div className="absolute -top-2 -left-6">
          <Star 
            className={`
              w-3 h-3 
              ${isAdminVariant ? 'text-amber-400' : 'text-yellow-300'}
              ${isHovered ? 'animate-spin' : 'animate-pulse'}
            `}
            fill="currentColor"
          />
        </div>
        <div className="absolute top-8 -right-8">
          <Sparkles 
            className={`
              w-4 h-4 
              ${isAdminVariant ? 'text-amber-300' : 'text-yellow-200'}
              animate-pulse delay-100
            `}
          />
        </div>
        <div className="absolute bottom-10 -left-8">
          <Star 
            className={`
              w-2 h-2 
              ${isAdminVariant ? 'text-amber-500' : 'text-primary/60'}
              animate-pulse delay-200
            `}
            fill="currentColor"
          />
        </div>
      </div>

      {/* Hint Text */}
      <p 
        className={`
          text-xs font-medium transition-all duration-300
          ${isAdminVariant ? 'text-slate-400' : 'text-white/70'}
          ${isHovered ? 'opacity-100' : 'opacity-0'}
        `}
      >
        Click me! 🎉
      </p>

      {/* Custom Animations */}
      <style>{`
        @keyframes wave {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(20deg); }
          75% { transform: rotate(-10deg); }
        }
        @keyframes walkLeft {
          0%, 100% { transform: rotate(-8deg); }
          50% { transform: rotate(8deg); }
        }
        @keyframes walkRight {
          0%, 100% { transform: rotate(8deg); }
          50% { transform: rotate(-8deg); }
        }
      `}</style>
    </div>
  );
};

export default AnimatedMascot;
