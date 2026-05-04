import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { Loader2 } from "lucide-react";

const RoleBasedRedirect = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/auth");
        setLoading(false);
        return;
      }

      const snap = await getDoc(doc(db, "users", user.uid));
      if (!snap.exists()) {
        navigate("/auth");
        setLoading(false);
        return;
      }

      const { role, status } = snap.data();

      if (status === "pending") {
        navigate("/pending-approval");
      } else if (status === "rejected") {
        await auth.signOut();
        navigate("/auth");
      } else {
        switch (role) {
          case "doctor": navigate("/doctor-dashboard"); break;
          case "nurse": navigate("/nurse-dashboard"); break;
          case "receptionist": navigate("/receptionist-dashboard"); break;
          case "admin": navigate("/admin/dashboard"); break;
          default: navigate("/auth");
        }
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [navigate]);

  if (!loading) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
        <p className="text-muted-foreground">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
};

export default RoleBasedRedirect;
