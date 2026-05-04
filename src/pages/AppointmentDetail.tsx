import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Clock,
  User,
  Stethoscope,
  Phone,
  FileText,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { db } from "@/lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { useNavigate, useParams } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { useUserRole } from "@/hooks/useUserRole";

const AppointmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAdmin, isReceptionist, isDoctor } = useUserRole();

  const { data: appointment, isLoading } = useQuery({
    queryKey: ["appointment", id],
    queryFn: async () => {
      const snap = await getDoc(doc(db, "appointments", id!));
      if (!snap.exists()) return null;
      const apt = { id: snap.id, ...snap.data() } as any;

      const [patientSnap, doctorSnap] = await Promise.all([
        apt.patient_id ? getDoc(doc(db, "patients", apt.patient_id)) : Promise.resolve(null),
        apt.doctor_id ? getDoc(doc(db, "doctors", apt.doctor_id)) : Promise.resolve(null),
      ]);

      return {
        ...apt,
        patients: patientSnap?.exists() ? { id: patientSnap.id, ...patientSnap.data() } : null,
        doctors: doctorSnap?.exists() ? { id: doctorSnap.id, ...doctorSnap.data() } : null,
      };
    },
    enabled: !!id,
  });

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { color: string; icon: any; label: string }> = {
      pending: { color: "bg-amber-500/10 text-amber-600 border-amber-500/30", icon: AlertCircle, label: "Pending" },
      confirmed: { color: "bg-blue-500/10 text-blue-600 border-blue-500/30", icon: CheckCircle2, label: "Confirmed" },
      cancelled: { color: "bg-red-500/10 text-red-600 border-red-500/30", icon: XCircle, label: "Cancelled" },
      completed: { color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30", icon: CheckCircle2, label: "Completed" },
    };
    return configs[status] || configs.pending;
  };

  const updateStatus = async (status: "pending" | "confirmed" | "cancelled" | "completed") => {
    try {
      await updateDoc(doc(db, "appointments", id!), { status });
      toast.success(`Appointment ${status}`);
      queryClient.invalidateQueries({ queryKey: ["appointment", id] });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    } catch {
      toast.error("Failed to update status");
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-8 space-y-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  if (!appointment) {
    return (
      <DashboardLayout>
        <div className="p-8">
          <Button variant="ghost" onClick={() => navigate("/appointments")} className="gap-2 mb-4">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Card>
            <CardContent className="p-12 text-center">
              <h2 className="text-xl font-semibold mb-2">Appointment not found</h2>
              <p className="text-muted-foreground">This appointment may have been removed.</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const statusConfig = getStatusConfig(appointment.status);
  const StatusIcon = statusConfig.icon;
  const canManage = isAdmin || isReceptionist || isDoctor;

  return (
    <DashboardLayout>
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Badge className={`${statusConfig.color} gap-1.5 px-3 py-1.5`}>
            <StatusIcon className="h-4 w-4" />
            {statusConfig.label}
          </Badge>
        </div>

        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg">
            <CalendarIcon className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Appointment Details</h1>
            <p className="text-muted-foreground">
              {format(parseISO(appointment.appointment_date), "EEEE, MMMM d, yyyy")} at {appointment.appointment_time}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Patient */}
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <User className="h-5 w-5 text-primary" /> Patient
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Name</p>
                <p className="font-medium">{appointment.patients?.full_name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Age</p>
                  <p className="font-medium">{appointment.patients?.age}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Gender</p>
                  <p className="font-medium capitalize">{appointment.patients?.gender}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{appointment.patients?.contact}</span>
              </div>
              {appointment.patients?.id && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full rounded-xl"
                  onClick={() => navigate(`/patients/${appointment.patients!.id}`)}
                >
                  View Patient Profile
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Doctor */}
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Stethoscope className="h-5 w-5 text-primary" /> Doctor
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Name</p>
                <p className="font-medium">Dr. {appointment.doctors?.full_name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Specialty</p>
                <p className="font-medium">{appointment.doctors?.specialty}</p>
              </div>
              {appointment.doctors?.contact && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{appointment.doctors.contact}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Schedule */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarIcon className="h-5 w-5 text-primary" /> Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30">
              <CalendarIcon className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Date</p>
                <p className="font-medium">{format(parseISO(appointment.appointment_date), "PPP")}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Time</p>
                <p className="font-medium">{appointment.appointment_time}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Clinical notes */}
        {(appointment.diagnosis || appointment.prescription || appointment.notes) && (
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5 text-primary" /> Clinical Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {appointment.diagnosis && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Diagnosis</p>
                  <p className="text-sm">{appointment.diagnosis}</p>
                </div>
              )}
              {appointment.prescription && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Prescription</p>
                    <p className="text-sm whitespace-pre-wrap">{appointment.prescription}</p>
                  </div>
                </>
              )}
              {appointment.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Notes</p>
                    <p className="text-sm whitespace-pre-wrap">{appointment.notes}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        {canManage && appointment.status !== "completed" && appointment.status !== "cancelled" && (
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {appointment.status === "pending" && (
                <Button onClick={() => updateStatus("confirmed")} className="rounded-xl gap-2">
                  <CheckCircle2 className="h-4 w-4" /> Confirm
                </Button>
              )}
              <Button onClick={() => updateStatus("completed")} variant="outline" className="rounded-xl gap-2">
                <CheckCircle2 className="h-4 w-4" /> Mark Completed
              </Button>
              <Button onClick={() => updateStatus("cancelled")} variant="outline" className="rounded-xl gap-2 text-destructive hover:text-destructive">
                <XCircle className="h-4 w-4" /> Cancel
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AppointmentDetail;
