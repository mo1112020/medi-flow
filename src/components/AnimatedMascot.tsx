import { useState, useEffect } from "react";
import { Stethoscope, Heart, Sparkles, Star, AlertTriangle, CheckCircle } from "lucide-react";

export type MascotMood = "happy" | "concerned" | "excited" | "thinking" | "neutral" | "goodbye";

interface AnimatedMascotProps {
  variant?: "staff" | "admin";
  systemStatus?: "ok" | "warning" | "error";
  mood?: MascotMood;
}

const staffMessages = {
  happy: [
    { text: "Welcome back, healthcare hero! 💪", emoji: "👋" },
    { text: "Ready to make a difference today?", emoji: "✨" },
    { text: "Your patients are waiting for you!", emoji: "🏥" },
    { text: "Let's provide excellent care together!", emoji: "💙" },
    { text: "Every patient matters. You matter too!", emoji: "🌟" },
  ],
  concerned: [
    { text: "Hmm... Those credentials don't match!", emoji: "🤨" },
    { text: "That doesn't look right...", emoji: "😟" },
    { text: "Let's try that again!", emoji: "🔄" },
    { text: "Oops! Wrong password maybe?", emoji: "🔐" },
    { text: "I don't recognize those details...", emoji: "😕" },
  ],
  excited: [
    { text: "Welcome to the team! 🎉", emoji: "🎊" },
    { text: "Great to have you aboard!", emoji: "🚀" },
    { text: "You're all set! Let's go!", emoji: "✨" },
    { text: "Account ready! Time to care!", emoji: "💙" },
  ],
  thinking: [
    { text: "Checking your credentials...", emoji: "🔍" },
    { text: "Just a moment please...", emoji: "⏳" },
    { text: "Verifying your account...", emoji: "🔐" },
  ],
  neutral: [
    { text: "How can I help you today?", emoji: "😊" },
    { text: "Ready when you are!", emoji: "🙋" },
    { text: "Please sign in to continue", emoji: "🔑" },
  ],
  goodbye: [
    { text: "Goodbye! Take care! 👋", emoji: "😢" },
    { text: "See you soon! Stay healthy!", emoji: "💙" },
    { text: "Until next time, friend!", emoji: "🌟" },
    { text: "Bye bye! Miss you already!", emoji: "😊" },
  ],
};

const adminMessages = {
  happy: [
    { text: "Welcome, Commander! 🎖️", emoji: "👋" },
    { text: "System is running smoothly!", emoji: "✅" },
    { text: "Ready to manage the clinic?", emoji: "⚙️" },
    { text: "All systems operational!", emoji: "🚀" },
    { text: "Your team is counting on you!", emoji: "👥" },
  ],
  concerned: [
    { text: "Hmm... That doesn't look right!", emoji: "🤨" },
    { text: "I don't recognize you...", emoji: "😠" },
    { text: "Wrong credentials! Who are you?", emoji: "🚫" },
    { text: "Access denied! Try again.", emoji: "⛔" },
    { text: "Nope! That's not the password!", emoji: "😤" },
  ],
  excited: [
    { text: "Welcome back, Boss! 🎉", emoji: "🎊" },
    { text: "Access granted! Let's go!", emoji: "🚀" },
    { text: "It's really you! Come in!", emoji: "🤗" },
    { text: "Great to see you again!", emoji: "✨" },
  ],
  thinking: [
    { text: "Verifying your identity...", emoji: "🔐" },
    { text: "Checking credentials...", emoji: "🔍" },
    { text: "One moment please...", emoji: "⏳" },
  ],
  neutral: [
    { text: "Enter your credentials", emoji: "📋" },
    { text: "Awaiting login...", emoji: "🎯" },
    { text: "Please sign in to continue", emoji: "🔑" },
  ],
  goodbye: [
    { text: "Goodbye, Commander! 🎖️", emoji: "👋" },
    { text: "Until next time, Boss!", emoji: "😢" },
    { text: "Take care! The clinic awaits!", emoji: "🏥" },
    { text: "Farewell! Come back soon!", emoji: "🌟" },
  ],
};

const getMoodFromStatus = (status?: "ok" | "warning" | "error"): MascotMood => {
  switch (status) {
    case "ok": return "happy";
    case "warning": return "concerned";
    case "error": return "concerned";
    default: return "happy";
  }
};

const AnimatedMascot = ({ variant = "staff", systemStatus, mood: propMood }: AnimatedMascotProps) => {
  const computedMood = propMood || getMoodFromStatus(systemStatus);
  const [currentMessage, setCurrentMessage] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isWaving, setIsWaving] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isWalking, setIsWalking] = useState(false);
  const [facingRight, setFacingRight] = useState(true);
  const [isDancing, setIsDancing] = useState(false);

  const messagesForVariant = variant === "admin" ? adminMessages : staffMessages;
  const messages = messagesForVariant[computedMood] || messagesForVariant.happy;
  
  // Ensure currentMessage is within bounds
  const safeCurrentMessage = currentMessage < messages.length ? currentMessage : 0;
  const currentMessageData = messages[safeCurrentMessage] || messages[0];

  // Determine if mascot should look worried based on mood
  const isWorried = computedMood === "concerned";
  const isExcited = computedMood === "excited";
  const isThinking = computedMood === "thinking";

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

  // Reset message index when mood changes
  useEffect(() => {
    setCurrentMessage(0);
  }, [computedMood]);

  // Random wave animation
  useEffect(() => {
    const waveInterval = setInterval(() => {
      if (!isHovered && !isWalking) {
        setIsWaving(true);
        setTimeout(() => setIsWaving(false), 1000);
      }
    }, 6000);

    return () => clearInterval(waveInterval);
  }, [isHovered, isWalking]);

  // Random walking movement
  useEffect(() => {
    const walkInterval = setInterval(() => {
      if (!isHovered) {
        const newX = (Math.random() - 0.5) * 60;
        const newY = (Math.random() - 0.5) * 20;
        
        setFacingRight(newX > position.x);
        setIsWalking(true);
        
        setTimeout(() => {
          setPosition({ x: newX, y: newY });
        }, 100);
        
        setTimeout(() => {
          setIsWalking(false);
        }, 1500);
      }
    }, 4000);

    return () => clearInterval(walkInterval);
  }, [isHovered, position.x]);

  // Random jump animation
  useEffect(() => {
    const jumpInterval = setInterval(() => {
      if (!isHovered && !isWalking) {
        setIsJumping(true);
        setTimeout(() => setIsJumping(false), 600);
      }
    }, 10000);

    return () => clearInterval(jumpInterval);
  }, [isHovered, isWalking]);

  // Random dance animation
  useEffect(() => {
    const danceInterval = setInterval(() => {
      if (!isHovered && !isWalking) {
        setIsDancing(true);
        setTimeout(() => setIsDancing(false), 2000);
      }
    }, 15000);

    return () => clearInterval(danceInterval);
  }, [isHovered, isWalking]);

  const handleClick = () => {
    setIsJumping(true);
    setIsDancing(true);
    setTimeout(() => {
      setIsJumping(false);
      setIsDancing(false);
    }, 1000);
  };

  const isAdminVariant = variant === "admin";

  return (
    <div className="flex flex-col items-center gap-4 min-h-[280px]">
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
        style={{
          transform: `translateX(${position.x * 0.5}px) ${isVisible ? 'translateY(0) scale(1)' : 'translateY(8px) scale(0.95)'}`,
        }}
      >
        <div className="flex items-center gap-2 justify-center">
          <span className="text-xl animate-bounce">{currentMessageData.emoji}</span>
          <p className={`font-medium text-sm ${isAdminVariant ? 'text-white' : 'text-white'}`}>
            {currentMessageData.text}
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
          transition-all duration-700 ease-out
          ${isJumping ? 'animate-[jump_0.6s_ease-out]' : ''}
          ${isHovered ? 'scale-110' : 'scale-100'}
          ${isDancing ? 'animate-[dance_0.5s_ease-in-out_infinite]' : ''}
        `}
        style={{
          transform: `translateX(${position.x}px) translateY(${position.y}px) ${isHovered ? 'scale(1.1)' : 'scale(1)'} ${!facingRight ? 'scaleX(-1)' : ''}`,
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleClick}
      >
        {/* Shadow */}
        <div 
          className={`
            absolute -bottom-2 left-1/2 -translate-x-1/2 w-16 h-3 rounded-full
            bg-black/20 blur-sm
            transition-all duration-300
            ${isJumping ? 'scale-50 opacity-30' : 'scale-100 opacity-100'}
          `}
        />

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
        <div className={`relative flex flex-col items-center ${isWalking ? 'animate-[bob_0.3s_ease-in-out_infinite]' : ''}`}>
          
          {/* Head */}
          <div 
            className={`
              relative w-24 h-24 rounded-full flex items-center justify-center
              transition-all duration-300 shadow-xl z-10
              ${isAdminVariant 
                ? 'bg-gradient-to-br from-slate-500 via-slate-600 to-slate-700' 
                : 'bg-gradient-to-br from-primary via-primary/90 to-primary/80'
              }
              ${isHovered ? 'rotate-3' : isDancing ? '' : 'rotate-0'}
            `}
            style={{ 
              borderWidth: '3px',
              borderColor: isAdminVariant ? 'rgba(251, 191, 36, 0.6)' : 'rgba(255, 255, 255, 0.4)',
            }}
          >
            {/* Face */}
            <div className="relative" style={{ transform: !facingRight ? 'scaleX(-1)' : '' }}>
              {/* Eyebrows - change based on mood */}
              <div className="flex gap-6 mb-1 justify-center">
                <div 
                  className={`
                    w-3 h-1 rounded-full bg-slate-800/60
                    transition-all duration-200
                    ${isWorried ? 'rotate-12 translate-y-0.5' : isHovered ? '-rotate-12 -translate-y-0.5' : isExcited ? '-rotate-6 -translate-y-1' : 'rotate-0'}
                  `}
                />
                <div 
                  className={`
                    w-3 h-1 rounded-full bg-slate-800/60
                    transition-all duration-200
                    ${isWorried ? '-rotate-12 translate-y-0.5' : isHovered ? 'rotate-12 -translate-y-0.5' : isExcited ? 'rotate-6 -translate-y-1' : 'rotate-0'}
                  `}
                />
              </div>

              {/* Eyes - change based on mood */}
              <div className="flex gap-5 mb-1">
                <div 
                  className={`
                    w-5 h-5 rounded-full bg-white shadow-inner
                    transition-all duration-200
                    ${isHovered || isExcited ? 'scale-110' : isWorried ? 'scale-95' : 'scale-100'}
                    ${isWalking ? 'animate-[blink_0.3s_ease-in-out_infinite_alternate]' : ''}
                    ${isThinking ? 'animate-[lookUp_2s_ease-in-out_infinite]' : ''}
                  `}
                >
                  <div 
                    className={`
                      w-2.5 h-2.5 rounded-full bg-slate-800 mt-1 ml-1.5
                      transition-all duration-200
                      ${isHovered ? 'ml-0.5 scale-90' : isWalking ? 'animate-[lookAround_1s_ease-in-out_infinite]' : isThinking ? 'mt-0.5' : 'ml-1.5'}
                      ${isWorried ? 'scale-75' : ''}
                    `}
                  >
                    <div className="w-1 h-1 rounded-full bg-white ml-0.5 mt-0.5" />
                  </div>
                </div>
                <div 
                  className={`
                    w-5 h-5 rounded-full bg-white shadow-inner
                    transition-all duration-200
                    ${isHovered || isExcited ? 'scale-110' : isWorried ? 'scale-95' : 'scale-100'}
                    ${isWalking ? 'animate-[blink_0.3s_ease-in-out_infinite_alternate]' : ''}
                    ${isThinking ? 'animate-[lookUp_2s_ease-in-out_infinite]' : ''}
                  `}
                >
                  <div 
                    className={`
                      w-2.5 h-2.5 rounded-full bg-slate-800 mt-1 ml-1.5
                      transition-all duration-200
                      ${isHovered ? 'ml-2 scale-90' : isWalking ? 'animate-[lookAround_1s_ease-in-out_infinite]' : isThinking ? 'mt-0.5' : 'ml-1.5'}
                      ${isWorried ? 'scale-75' : ''}
                    `}
                  >
                    <div className="w-1 h-1 rounded-full bg-white ml-0.5 mt-0.5" />
                  </div>
                </div>
              </div>

              {/* Blush - show more when excited */}
              <div className="flex justify-between w-14 absolute -left-1 top-5">
                <div 
                  className={`
                    w-3 h-2 rounded-full transition-opacity duration-300
                    ${isWorried ? 'bg-orange-300/40' : 'bg-pink-400/50'}
                    ${isHovered || isDancing || isExcited ? 'opacity-100' : isWorried ? 'opacity-60' : 'opacity-0'}
                  `}
                />
                <div 
                  className={`
                    w-3 h-2 rounded-full transition-opacity duration-300
                    ${isWorried ? 'bg-orange-300/40' : 'bg-pink-400/50'}
                    ${isHovered || isDancing || isExcited ? 'opacity-100' : isWorried ? 'opacity-60' : 'opacity-0'}
                  `}
                />
              </div>

              {/* Nose */}
              <div className="flex justify-center">
                <div className="w-2 h-1.5 rounded-full bg-slate-700/30" />
              </div>

              {/* Mouth - dynamic based on mood */}
              <div 
                className={`
                  mx-auto mt-1 overflow-hidden
                  transition-all duration-300
                  ${isWorried 
                    ? 'w-4 h-2 rounded-t-full bg-slate-700/40 border-t-2 border-slate-600/60' 
                    : isExcited 
                      ? 'w-6 h-4 rounded-b-full rounded-t-sm bg-white/90' 
                      : isThinking
                        ? 'w-3 h-2 rounded-full bg-white/70 translate-x-1'
                        : isHovered || isDancing
                          ? 'w-5 h-3 rounded-b-full rounded-t-sm bg-white/90' 
                          : isWalking 
                            ? 'w-2 h-2 rounded-full bg-white/90' 
                            : 'w-3 h-1.5 rounded-full bg-white/90'
                  }
                `}
              >
                {(isHovered || isDancing || isExcited) && !isWorried && (
                  <div className="w-full h-1 bg-pink-300 mt-1.5 rounded-full" />
                )}
              </div>

              {/* Sweat drop when worried */}
              {isWorried && (
                <div className="absolute -right-2 top-3 w-2 h-3 bg-sky-300/70 rounded-full animate-[sweatDrop_1s_ease-in-out_infinite]" />
              )}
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

            {/* Status Badge based on system status */}
            {systemStatus && (
              <div 
                className={`
                  absolute -top-1 -left-1 p-1 rounded-full shadow-lg
                  transition-all duration-300
                  ${systemStatus === 'ok' 
                    ? 'bg-green-400' 
                    : systemStatus === 'warning' 
                      ? 'bg-amber-400 animate-pulse' 
                      : 'bg-red-400 animate-pulse'
                  }
                  ${isHovered ? 'scale-110' : 'scale-100'}
                `}
              >
                {systemStatus === 'ok' ? (
                  <CheckCircle className="w-3 h-3 text-white" />
                ) : (
                  <AlertTriangle className="w-3 h-3 text-white" />
                )}
              </div>
            )}

            {/* Heart Badge (Staff Only - when no system status) */}
            {!isAdminVariant && !systemStatus && (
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
              ${isDancing ? 'animate-[wiggle_0.3s_ease-in-out_infinite]' : ''}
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
                transition-all duration-300 origin-top
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-slate-500 to-slate-600' 
                  : 'bg-gradient-to-b from-white to-slate-100'
                }
                ${isWalking ? 'animate-[swingArm_0.4s_ease-in-out_infinite]' : isHovered ? 'rotate-12' : 'rotate-0'}
              `}
            >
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
                transition-all duration-300 origin-top
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-slate-500 to-slate-600' 
                  : 'bg-gradient-to-b from-white to-slate-100'
                }
                ${isWalking ? 'animate-[swingArmReverse_0.4s_ease-in-out_infinite]' : isHovered ? '-rotate-12' : 'rotate-0'}
              `}
            >
              <div 
                className={`
                  absolute -bottom-1 -right-0.5 w-5 h-5 rounded-full
                  ${isAdminVariant ? 'bg-slate-500' : 'bg-primary/80'}
                `}
              />
            </div>
          </div>

          {/* Legs Container */}
          <div className="flex gap-3 -mt-1 relative">
            {/* Left Leg */}
            <div 
              className={`
                relative w-6 h-12 rounded-b-lg origin-top
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-slate-700 to-slate-800' 
                  : 'bg-gradient-to-b from-slate-600 to-slate-700'
                }
                ${isWalking ? 'animate-[walkLeg_0.4s_ease-in-out_infinite]' : ''}
                ${isDancing ? 'animate-[danceLeg_0.25s_ease-in-out_infinite]' : ''}
              `}
            >
              {/* Shoe */}
              <div 
                className={`
                  absolute -bottom-1 -left-1 w-8 h-4 rounded-lg shadow-md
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
                relative w-6 h-12 rounded-b-lg origin-top
                ${isAdminVariant 
                  ? 'bg-gradient-to-b from-slate-700 to-slate-800' 
                  : 'bg-gradient-to-b from-slate-600 to-slate-700'
                }
                ${isWalking ? 'animate-[walkLegReverse_0.4s_ease-in-out_infinite]' : ''}
                ${isDancing ? 'animate-[danceLegReverse_0.25s_ease-in-out_infinite]' : ''}
              `}
            >
              {/* Shoe */}
              <div 
                className={`
                  absolute -bottom-1 -right-1 w-8 h-4 rounded-lg shadow-md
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

        {/* Walking dust particles */}
        {isWalking && (
          <>
            <div className="absolute -bottom-1 left-4 w-2 h-2 rounded-full bg-slate-400/30 animate-[dust_0.5s_ease-out_infinite]" />
            <div className="absolute -bottom-1 right-4 w-1.5 h-1.5 rounded-full bg-slate-400/20 animate-[dust_0.5s_ease-out_infinite_0.2s]" />
          </>
        )}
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
        @keyframes walkLeg {
          0%, 100% { transform: rotate(-15deg); }
          50% { transform: rotate(15deg); }
        }
        @keyframes walkLegReverse {
          0%, 100% { transform: rotate(15deg); }
          50% { transform: rotate(-15deg); }
        }
        @keyframes swingArm {
          0%, 100% { transform: rotate(20deg); }
          50% { transform: rotate(-20deg); }
        }
        @keyframes swingArmReverse {
          0%, 100% { transform: rotate(-20deg); }
          50% { transform: rotate(20deg); }
        }
        @keyframes bob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @keyframes jump {
          0%, 100% { transform: translateY(0); }
          30% { transform: translateY(-20px); }
          50% { transform: translateY(-25px); }
          70% { transform: translateY(-20px); }
        }
        @keyframes dance {
          0%, 100% { transform: rotate(-5deg); }
          50% { transform: rotate(5deg); }
        }
        @keyframes danceLeg {
          0%, 100% { transform: rotate(-10deg) translateX(-2px); }
          50% { transform: rotate(10deg) translateX(2px); }
        }
        @keyframes danceLegReverse {
          0%, 100% { transform: rotate(10deg) translateX(2px); }
          50% { transform: rotate(-10deg) translateX(-2px); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(-3deg); }
          50% { transform: rotate(3deg); }
        }
        @keyframes dust {
          0% { opacity: 0.5; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-10px) scale(0.5); }
        }
        @keyframes lookAround {
          0%, 100% { margin-left: 0.375rem; }
          50% { margin-left: 0.125rem; }
        }
        @keyframes blink {
          0%, 90%, 100% { transform: scaleY(1); }
          95% { transform: scaleY(0.1); }
        }
        @keyframes sweatDrop {
          0%, 100% { opacity: 0.7; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(3px); }
        }
        @keyframes lookUp {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-2px); }
        }
        @keyframes worry {
          0%, 100% { transform: rotate(-2deg); }
          50% { transform: rotate(2deg); }
        }
      `}</style>
    </div>
  );
};

export default AnimatedMascot;
