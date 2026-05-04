import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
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

const INACTIVITY_TIMEOUT = 15 * 60 * 1000;
const WARNING_BEFORE_TIMEOUT = 2 * 60 * 1000;

const SessionTimeoutWarning = ({ isAdmin = false }: { isAdmin?: boolean }) => {
  const [showWarning, setShowWarning] = useState(false);
  const [countdown, setCountdown] = useState(120);
  const navigate = useNavigate();
  const location = useLocation();

  const resetTimer = useCallback(() => {
    setShowWarning(false);
    setCountdown(120);
  }, []);

  const handleLogout = useCallback(async () => {
    await signOut(auth);
    navigate(isAdmin ? "/admin?loggedOut=true" : "/auth?loggedOut=true");
  }, [navigate, isAdmin]);

  useEffect(() => {
    let inactivityTimer: ReturnType<typeof setTimeout>;
    let warningTimer: ReturnType<typeof setTimeout>;

    const startTimers = () => {
      clearTimeout(inactivityTimer);
      clearTimeout(warningTimer);
      warningTimer = setTimeout(() => setShowWarning(true), INACTIVITY_TIMEOUT - WARNING_BEFORE_TIMEOUT);
      inactivityTimer = setTimeout(() => handleLogout(), INACTIVITY_TIMEOUT);
    };

    const handleActivity = () => {
      if (!showWarning) startTimers();
    };

    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart"];
    events.forEach((e) => document.addEventListener(e, handleActivity));
    startTimers();

    return () => {
      clearTimeout(inactivityTimer);
      clearTimeout(warningTimer);
      events.forEach((e) => document.removeEventListener(e, handleActivity));
    };
  }, [showWarning, handleLogout]);

  useEffect(() => {
    let countdownInterval: ReturnType<typeof setInterval>;
    if (showWarning && countdown > 0) {
      countdownInterval = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    } else if (countdown === 0) {
      handleLogout();
    }
    return () => clearInterval(countdownInterval);
  }, [showWarning, countdown, handleLogout]);

  if (location.pathname === "/auth" || location.pathname === "/admin") return null;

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
            <p>You've been inactive for a while. For security reasons, you'll be automatically logged out soon.</p>
            <p className="text-lg font-semibold text-foreground">Time remaining: {formatTime(countdown)}</p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleLogout}>Log Out Now</AlertDialogCancel>
          <AlertDialogAction onClick={resetTimer}>Stay Logged In</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default SessionTimeoutWarning;
