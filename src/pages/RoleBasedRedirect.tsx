import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

const RoleBasedRedirect = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUserAndRedirect = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/auth");
        return;
      }

      // Get user role
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role, status")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (!roleData) {
        navigate("/auth");
        return;
      }

      if (roleData.status === "pending") {
        navigate("/pending-approval");
        return;
      }

      if (roleData.status === "rejected") {
        await supabase.auth.signOut();
        navigate("/auth");
        return;
      }

      // Redirect based on role
      switch (roleData.role) {
        case "doctor":
          navigate("/doctor-dashboard");
          break;
        case "nurse":
          navigate("/nurse-dashboard");
          break;
        case "receptionist":
          navigate("/receptionist-dashboard");
          break;
        case "admin":
          navigate("/admin/dashboard");
          break;
        default:
          navigate("/auth");
      }
    };

    checkUserAndRedirect();
  }, [navigate]);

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