import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Calendar, UserCog, Activity } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const Dashboard = () => {
  const { data: patientsCount } = useQuery({
    queryKey: ["patientsCount"],
    queryFn: async () => {
      const { count } = await supabase
        .from("patients")
        .select("*", { count: "exact", head: true });
      return count || 0;
    },
  });

  const { data: appointmentsCount } = useQuery({
    queryKey: ["appointmentsCount"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const { count } = await supabase
        .from("appointments")
        .select("*", { count: "exact", head: true })
        .eq("appointment_date", today);
      return count || 0;
    },
  });

  const { data: doctorsCount } = useQuery({
    queryKey: ["doctorsCount"],
    queryFn: async () => {
      const { count } = await supabase
        .from("doctors")
        .select("*", { count: "exact", head: true });
      return count || 0;
    },
  });

  const stats = [
    {
      title: "Total Patients",
      value: patientsCount?.toString() || "0",
      icon: Users,
      gradient: "bg-gradient-primary",
    },
    {
      title: "Today's Appointments",
      value: appointmentsCount?.toString() || "0",
      icon: Calendar,
      gradient: "bg-secondary",
    },
    {
      title: "Active Doctors",
      value: doctorsCount?.toString() || "0",
      icon: UserCog,
      gradient: "bg-accent",
    },
    {
      title: "System Status",
      value: "Active",
      icon: Activity,
      gradient: "bg-success",
    },
  ];

  return (
    <DashboardLayout>
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to MediFlow Clinic Management</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => (
            <Card key={stat.title} className="shadow-card border-border/50 hover:shadow-soft transition-all">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`${stat.gradient} p-2 rounded-lg`}>
                  <stat.icon className="h-5 w-5 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Activity feed will be displayed here
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-muted-foreground text-sm">
                Quick action buttons will be displayed here
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
