import { Home, Users, Calendar, UserCog, BarChart3, LogOut, Activity, Clock, Stethoscope, FileText, Download } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useUserRole } from "@/hooks/useUserRole";

const Sidebar = () => {
  const navigate = useNavigate();
  const { isAdmin, isDoctor, isReceptionist, isNurse } = useUserRole();

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Error logging out");
    } else {
      toast.success("Logged out successfully");
      navigate("/auth");
    }
  };

  // RBAC menu items based on role specifications
  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/", roles: ["admin"] },
    { icon: Stethoscope, label: "Doctor Dashboard", path: "/doctor-dashboard", roles: ["doctor"] },
    { icon: Home, label: "Nurse Dashboard", path: "/nurse-dashboard", roles: ["nurse"] },
    { icon: Home, label: "Receptionist Dashboard", path: "/receptionist-dashboard", roles: ["receptionist"] },
    { icon: Users, label: "Patients", path: "/patients", roles: ["admin", "doctor", "receptionist", "nurse"] },
    { icon: Calendar, label: "Appointments", path: "/appointments", roles: ["admin", "receptionist"] },
    { icon: FileText, label: "New Prescription", path: "/prescriptions/new", roles: ["doctor"] },
    { icon: Download, label: "Prescriptions", path: "/prescriptions", roles: ["admin", "doctor"] },
    { icon: UserCog, label: "Doctors & Staff", path: "/staff", roles: ["admin"] },
    { icon: BarChart3, label: "Reports", path: "/reports", roles: ["admin"] },
    { icon: Clock, label: "Shift Tracker", path: "/shift-tracker", roles: ["nurse"] },
    { icon: Clock, label: "Shift Tracker", path: "/receptionist-shift-tracker", roles: ["receptionist"] },
  ];

  const filteredMenuItems = menuItems.filter(item => {
    if (isAdmin) return item.roles.includes("admin");
    if (isDoctor) return item.roles.includes("doctor");
    if (isReceptionist) return item.roles.includes("receptionist");
    if (isNurse) return item.roles.includes("nurse");
    return false;
  });

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col h-screen">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-2">
          <Activity className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-foreground">MediFlow</h1>
            <p className="text-xs text-muted-foreground">Clinic Management</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4 space-y-2">
        {filteredMenuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-all"
            activeClassName="bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
          >
            <item.icon className="h-5 w-5" />
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-3"
          onClick={handleLogout}
        >
          <LogOut className="h-5 w-5" />
          <span>Logout</span>
        </Button>
      </div>
    </aside>
  );
};

export default Sidebar;
