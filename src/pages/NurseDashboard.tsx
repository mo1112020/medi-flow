import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Activity, Clock, Heart } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const NurseDashboard = () => {
  const navigate = useNavigate();

  // Check if nurse has an active shift (no end_time)
  const { data: activeShift } = useQuery({
    queryKey: ["nurseActiveShift"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data } = await supabase
        .from("nurse_shifts")
        .select("*")
        .eq("nurse_id", user.id)
        .is("end_time", null)
        .maybeSingle();

      return data;
    },
  });

  const { data: appointmentsCount } = useQuery({
    queryKey: ["todayAppointmentsCount"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const { count } = await supabase
        .from("appointments")
        .select("*", { count: "exact", head: true })
        .eq("appointment_date", today);
      return count || 0;
    },
  });

  const { data: vitalsRecordedToday } = useQuery({
    queryKey: ["vitalsRecordedToday"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const { count } = await supabase
        .from("patient_vitals")
        .select("*", { count: "exact", head: true })
        .gte("created_at", `${today}T00:00:00`)
        .lte("created_at", `${today}T23:59:59`);
      return count || 0;
    },
  });

  const isShiftActive = !!activeShift;

  const stats = [
    {
      title: "Today's Appointments",
      value: appointmentsCount?.toString() || "0",
      icon: Calendar,
      gradient: "bg-secondary",
    },
    {
      title: "Vitals Recorded Today",
      value: vitalsRecordedToday?.toString() || "0",
      icon: Heart,
      gradient: "bg-accent",
    },
    {
      title: "Shift Status",
      value: isShiftActive ? "Active" : "Inactive",
      icon: Activity,
      gradient: isShiftActive ? "bg-success" : "bg-destructive",
    },
  ];

  return (
    <DashboardLayout>
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Nurse Dashboard</h1>
          <p className="text-muted-foreground">Welcome to your nursing station</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Shift Tracker
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${isShiftActive ? "bg-success animate-pulse" : "bg-destructive"}`} />
                <span className="text-muted-foreground">
                  {isShiftActive ? "Your shift is currently active" : "No active shift"}
                </span>
              </div>
              <Button onClick={() => navigate("/shift-tracker")} className="w-full">
                Go to Shift Tracker
              </Button>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/patients")}>
                View Patients
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default NurseDashboard;
