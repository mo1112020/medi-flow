import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Clock } from "lucide-react";

const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes
const WARNING_BEFORE_TIMEOUT = 2 * 60 * 1000; // Show warning 2 minutes before timeout

interface SessionTimeoutWarningProps {
  isAdmin?: boolean;
}

const SessionTimeoutWarning = ({ isAdmin = false }: SessionTimeoutWarningProps) => {
  const [showWarning, setShowWarning] = useState(false);
  const [countdown, setCountdown] = useState(120); // 2 minutes in seconds
  const navigate = useNavigate();
  const location = useLocation();

  const resetTimer = useCallback(() => {
    setShowWarning(false);
    setCountdown(120);
  }, []);

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
    const redirectPath = isAdmin ? "/admin?loggedOut=true" : "/auth?loggedOut=true";
    navigate(redirectPath);
  }, [navigate, isAdmin]);

  const handleStayLoggedIn = useCallback(() => {
    resetTimer();
  }, [resetTimer]);

  useEffect(() => {
    let inactivityTimer: ReturnType<typeof setTimeout>;
    let warningTimer: ReturnType<typeof setTimeout>;

    const startTimers = () => {
      // Clear existing timers
      clearTimeout(inactivityTimer);
      clearTimeout(warningTimer);

      // Set warning timer
      warningTimer = setTimeout(() => {
        setShowWarning(true);
      }, INACTIVITY_TIMEOUT - WARNING_BEFORE_TIMEOUT);

      // Set logout timer
      inactivityTimer = setTimeout(() => {
        handleLogout();
      }, INACTIVITY_TIMEOUT);
    };

    const handleActivity = () => {
      if (!showWarning) {
        startTimers();
      }
    };

    // Activity events to track
    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart"];

    // Add event listeners
    events.forEach((event) => {
      document.addEventListener(event, handleActivity);
    });

    // Start initial timers
    startTimers();

    return () => {
      clearTimeout(inactivityTimer);
      clearTimeout(warningTimer);
      events.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
    };
  }, [showWarning, handleLogout]);

  // Countdown timer when warning is shown
  useEffect(() => {
    let countdownInterval: ReturnType<typeof setInterval>;

    if (showWarning && countdown > 0) {
      countdownInterval = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (countdown === 0) {
      handleLogout();
    }

    return () => clearInterval(countdownInterval);
  }, [showWarning, countdown, handleLogout]);

  // Don't show on auth pages
  if (location.pathname === "/auth" || location.pathname === "/admin") {
    return null;
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <AlertDialog open={showWarning} onOpenChange={setShowWarning}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-warning" />
            Session Timeout Warning
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <p>
              You've been inactive for a while. For security reasons, you'll be
              automatically logged out soon.
            </p>
            <p className="text-lg font-semibold text-foreground">
              Time remaining: {formatTime(countdown)}
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleLogout}>Log Out Now</AlertDialogCancel>
          <AlertDialogAction onClick={handleStayLoggedIn}>
            Stay Logged In
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default SessionTimeoutWarning;
