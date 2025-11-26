import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Calendar as CalendarIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const Appointments = () => {
  const navigate = useNavigate();

  const { data: appointments, isLoading } = useQuery({
    queryKey: ["appointments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select(`
          *,
          patients (full_name, contact),
          doctors (full_name, specialty)
        `)
        .order("appointment_date", { ascending: true })
        .order("appointment_time", { ascending: true });
      
      if (error) throw error;
      return data;
    },
  });

  const getStatusColor = (status: string) => {
    const colors = {
      pending: "bg-warning/10 text-warning border-warning/20",
      confirmed: "bg-primary/10 text-primary border-primary/20",
      cancelled: "bg-destructive/10 text-destructive border-destructive/20",
      completed: "bg-success/10 text-success border-success/20",
    };
    return colors[status as keyof typeof colors] || "";
  };

  return (
    <DashboardLayout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Appointments</h1>
            <p className="text-muted-foreground">Schedule and manage appointments</p>
          </div>
          <Button 
            onClick={() => navigate("/appointments/new")}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            New Appointment
          </Button>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Upcoming Appointments</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading appointments...</div>
            ) : appointments && appointments.length > 0 ? (
              <div className="space-y-3">
                {appointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    onClick={() => navigate(`/appointments/${appointment.id}`)}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-accent hover:border-accent-foreground/20 transition-all cursor-pointer"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground">
                          {appointment.patients?.full_name}
                        </h3>
                        <Badge className={getStatusColor(appointment.status)}>
                          {appointment.status}
                        </Badge>
                      </div>
                      <div className="flex gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <CalendarIcon className="h-4 w-4" />
                          {format(new Date(appointment.appointment_date), "PPP")}
                        </div>
                        <span>{appointment.appointment_time}</span>
                        <span>Dr. {appointment.doctors?.full_name}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No appointments scheduled</p>
                <Button 
                  variant="outline"
                  onClick={() => navigate("/appointments/new")}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Schedule First Appointment
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Appointments;
