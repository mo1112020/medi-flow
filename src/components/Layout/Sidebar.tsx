import { Home, Users, Calendar, UserCog, BarChart3, LogOut, Activity, Clock, Stethoscope, FileText, Download, Plus } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useUserRole } from "@/hooks/useUserRole";
import { cn } from "@/lib/utils";

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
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
    { icon: Plus, label: "New Prescription", path: "/prescriptions/new", roles: ["doctor"] },
    { icon: FileText, label: "Prescriptions", path: "/prescriptions", roles: ["admin", "doctor"] },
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

  // Check if a path is active (exact match)
  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <aside className="w-64 bg-gradient-to-b from-card via-card to-card/95 border-r border-border/50 flex flex-col h-screen shadow-lg">
      {/* Logo Section */}
      <div className="p-6 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-md">
            <Activity className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">MediFlow</h1>
            <p className="text-xs text-muted-foreground">Clinic Management</p>
          </div>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {filteredMenuItems.map((item) => {
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group",
                active 
                  ? "bg-primary text-primary-foreground shadow-md" 
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              )}
              activeClassName=""
            >
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200",
                active 
                  ? "bg-primary-foreground/20" 
                  : "bg-muted/50 group-hover:bg-accent"
              )}>
                <item.icon className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  active ? "" : "group-hover:scale-110"
                )} />
              </div>
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout Section */}
      <div className="p-3 border-t border-border/50">
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-3 px-4 py-3 h-auto rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200 group"
          onClick={handleLogout}
        >
          <div className="w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center group-hover:bg-destructive/20 transition-all duration-200">
            <LogOut className="h-4 w-4 group-hover:scale-110 transition-transform duration-200" />
          </div>
          <span className="font-medium">Logout</span>
        </Button>
      </div>
    </aside>
  );
};

export default Sidebar;