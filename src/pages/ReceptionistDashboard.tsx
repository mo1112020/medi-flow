import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { auth, db } from "@/lib/firebase";
import { collection, getDocs, query, where, orderBy, limit, doc, getDoc, updateDoc, addDoc } from "firebase/firestore";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Calendar, 
  Users, 
  FileText, 
  DollarSign, 
  Bell, 
  Send, 
  CheckCircle, 
  Clock,
  Printer,
  AlertCircle,
  UserPlus,
  ArrowRight,
  Timer,
  Search,
  Activity,
  Stethoscope,
  CreditCard,
  CheckCircle2,
  XCircle,
  MessageSquare
} from "lucide-react";
import { format, isToday, parseISO } from "date-fns";
import { toast } from "sonner";
import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

const ReceptionistDashboard = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [noteContent, setNoteContent] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [patientSearch, setPatientSearch] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { data: activeShift } = useQuery({
    queryKey: ["receptionistActiveShift"],
    queryFn: async () => {
      const user = auth.currentUser;
      if (!user) return null;
      const snap = await getDocs(query(
        collection(db, "receptionist_shifts"),
        where("receptionist_id", "==", user.uid),
        orderBy("start_time", "desc")
      ));
      return snap.docs.map(d => ({ id: d.id, ...d.data() })).find((s: any) => !s.end_time) || null;
    },
  });

  const { data: todayAppointments, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["receptionistTodayAppointments"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const snap = await getDocs(query(
        collection(db, "appointments"),
        where("appointment_date", "==", today),
        orderBy("appointment_time")
      ));
      const apts = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
      const patientIds = [...new Set(apts.map(a => a.patient_id).filter(Boolean))];
      const doctorIds = [...new Set(apts.map(a => a.doctor_id).filter(Boolean))];
      const [patientDocs, doctorDocs] = await Promise.all([
        Promise.all(patientIds.map(id => getDoc(doc(db, "patients", id)))),
        Promise.all(doctorIds.map(id => getDoc(doc(db, "doctors", id)))),
      ]);
      const patientMap = Object.fromEntries(patientDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      const doctorMap = Object.fromEntries(doctorDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      return apts.map(a => ({ ...a, patients: patientMap[a.patient_id] || null, doctors: doctorMap[a.doctor_id] || null }));
    },
  });

  const { data: pendingPayments, isLoading: paymentsLoading } = useQuery({
    queryKey: ["pendingPayments"],
    queryFn: async () => {
      const snap = await getDocs(query(
        collection(db, "patients"),
        where("payment_status", "==", "pending"),
        orderBy("created_at", "desc")
      ));
      return snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
    },
  });

  const { data: recentPatients } = useQuery({
    queryKey: ["recentPatients"],
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, "patients"), orderBy("created_at", "desc"), limit(5)));
      return snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
    },
  });

  const { data: prescriptions, isLoading: prescriptionsLoading } = useQuery({
    queryKey: ["receptionistPrescriptions"],
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, "prescriptions"), orderBy("created_at", "desc")));
      const prescs = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
      const patientIds = [...new Set(prescs.map(p => p.patient_id).filter(Boolean))];
      const doctorIds = [...new Set(prescs.map(p => p.doctor_id).filter(Boolean))];
      const [patientDocs, doctorDocs] = await Promise.all([
        Promise.all(patientIds.map(id => getDoc(doc(db, "patients", id)))),
        Promise.all(doctorIds.map(id => getDoc(doc(db, "doctors", id)))),
      ]);
      const patientMap = Object.fromEntries(patientDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      const doctorMap = Object.fromEntries(doctorDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      return prescs.map(p => ({ ...p, patients: patientMap[p.patient_id] || null, doctors: doctorMap[p.doctor_id] || null }));
    },
  });

  const { data: doctors } = useQuery({
    queryKey: ["doctorsForNotes"],
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, "doctors"), orderBy("full_name")));
      return snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
    },
  });

  const { data: doctorRequests, isLoading: requestsLoading } = useQuery({
    queryKey: ["doctorRequestsToReceptionist"],
    queryFn: async () => {
      const snap = await getDocs(query(
        collection(db, "staff_requests"),
        where("to_role", "==", "receptionist"),
        orderBy("created_at", "desc")
      ));
      const requests = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
      const patientIds = [...new Set(requests.map(r => r.patient_id).filter(Boolean))];
      const patientDocs = await Promise.all(patientIds.map(id => getDoc(doc(db, "patients", id))));
      const patientMap = Object.fromEntries(patientDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      return requests.map(r => ({ ...r, patients: patientMap[r.patient_id] || null }));
    },
  });

  const confirmPaymentMutation = useMutation({
    mutationFn: async (patientId: string) => {
      const user = auth.currentUser;
      await updateDoc(doc(db, "patients", patientId), {
        payment_status: "confirmed",
        payment_confirmed_by: user?.uid,
        payment_confirmed_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pendingPayments"] });
      toast.success("Payment confirmed successfully");
    },
    onError: () => {
      toast.error("Failed to confirm payment");
    },
  });

  const sendNoteMutation = useMutation({
    mutationFn: async ({ doctorUserId, message }: { doctorUserId: string; message: string }) => {
      const user = auth.currentUser;
      if (!user) throw new Error("You must be logged in");
      await addDoc(collection(db, "staff_requests"), {
        from_user_id: user.uid,
        to_role: "doctor",
        to_user_id: doctorUserId,
        request_type: "note",
        message: message.trim(),
        priority: "normal",
        status: "pending",
        created_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      setNoteContent("");
      setSelectedDoctor("");
      toast.success("Note sent to doctor");
    },
    onError: () => {
      toast.error("Failed to send note");
    },
  });

  const updateRequestMutation = useMutation({
    mutationFn: async ({ requestId, status }: { requestId: string; status: string }) => {
      await updateDoc(doc(db, "staff_requests", requestId), { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctorRequestsToReceptionist"] });
      toast.success("Request updated");
    },
  });

  // Group prescriptions
  const groupedPrescriptions = useMemo(() => {
    return prescriptions?.reduce((acc: any, presc: any) => {
      const key = `${presc.patient_id}-${format(new Date(presc.created_at), "yyyy-MM-dd")}`;
      if (!acc[key]) {
        acc[key] = {
          patient: presc.patients,
          doctor: presc.doctors,
          date: presc.created_at,
          medications: [],
        };
      }
      acc[key].medications.push(presc);
      return acc;
    }, {}) || {};
  }, [prescriptions]);

  const generatePrescriptionPDF = (prescription: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription - ${prescription.patient.full_name}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 2px solid #0d9488; padding-bottom: 20px; margin-bottom: 30px; }
          .clinic-name { font-size: 28px; font-weight: bold; color: #0d9488; }
          .patient-info { background: #f0fdfa; padding: 20px; border-radius: 12px; margin-bottom: 24px; }
          .medication { border: 1px solid #e5e7eb; padding: 16px; margin-bottom: 12px; border-radius: 12px; }
          .medication-name { font-weight: 600; font-size: 16px; color: #0f766e; }
          .dosage { color: #6b7280; margin-top: 8px; font-size: 14px; }
          .signature { text-align: right; margin-top: 60px; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">MediFlow Clinic</div>
          <p style="color: #6b7280;">Healthcare Management System</p>
        </div>
        
        <h2 style="margin-bottom: 8px;">Prescription</h2>
        <p style="color: #6b7280; margin-bottom: 20px;">${format(new Date(prescription.date), "MMMM d, yyyy")}</p>
        
        <div class="patient-info">
          <p><strong>Patient:</strong> ${prescription.patient.full_name}</p>
          <p><strong>Age:</strong> ${prescription.patient.age} years | <strong>Gender:</strong> ${prescription.patient.gender}</p>
        </div>
        
        <h3>Medications</h3>
        ${prescription.medications.map((med: any, i: number) => `
          <div class="medication">
            <div class="medication-name">${i + 1}. ${med.medication_name}</div>
            <div class="dosage">
              Dosage: ${med.dosage} • Frequency: ${med.frequency} • Duration: ${med.duration}
              ${med.notes ? `<br>Notes: ${med.notes}` : ""}
            </div>
          </div>
        `).join("")}
        
        <div class="signature">
          <p>____________________________</p>
          <p><strong>Dr. ${prescription.doctor.full_name}</strong></p>
          <p style="color: #6b7280;">${prescription.doctor.specialty}</p>
        </div>
        
        <script>window.print();</script>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleSendNote = () => {
    if (!selectedDoctor || !noteContent.trim()) {
      toast.error("Please select a doctor and enter a message");
      return;
    }
    const doctor = doctors?.find(d => d.id === selectedDoctor);
    if (doctor?.user_id) {
      sendNoteMutation.mutate({ doctorUserId: doctor.user_id, message: noteContent });
    } else {
      toast.error("Selected doctor has no associated user account");
    }
  };

  const isShiftActive = !!activeShift;
  const pendingRequestsCount = doctorRequests?.filter(r => r.status === "pending").length || 0;

  const calculateDuration = (start: string) => {
    const startTime = new Date(start);
    const diff = currentTime.getTime() - startTime.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { color: string; icon: any }> = {
      pending: { color: "bg-amber-500/10 text-amber-600 border-amber-500/30", icon: Clock },
      confirmed: { color: "bg-blue-500/10 text-blue-600 border-blue-500/30", icon: CheckCircle2 },
      cancelled: { color: "bg-red-500/10 text-red-600 border-red-500/30", icon: XCircle },
      completed: { color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30", icon: CheckCircle2 },
    };
    return configs[status] || configs.pending;
  };

  const isLoading = appointmentsLoading || paymentsLoading;

  return (
    <DashboardLayout>
      <div className="p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Users className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Receptionist Dashboard</h1>
              <p className="text-muted-foreground">Manage appointments, payments, and communications</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 px-4 py-2 bg-muted/50 rounded-xl border border-border/50">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <div className="text-sm">
              <p className="font-medium text-foreground">{format(currentTime, "EEEE, MMMM d")}</p>
              <p className="text-muted-foreground tabular-nums">{format(currentTime, "h:mm:ss a")}</p>
            </div>
          </div>
        </div>

        {/* Shift Status Banner */}
        <Card className={`border-2 transition-all ${isShiftActive ? 'border-indigo-500/50 bg-gradient-to-r from-indigo-500/5 to-purple-500/5' : 'border-orange-500/50 bg-gradient-to-r from-orange-500/5 to-amber-500/5'}`}>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${isShiftActive ? 'bg-indigo-500/20' : 'bg-orange-500/20'}`}>
                  {isShiftActive ? (
                    <Timer className="h-6 w-6 text-indigo-600 animate-pulse" />
                  ) : (
                    <Activity className="h-6 w-6 text-orange-600" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold">
                      {isShiftActive ? "Shift Active" : "No Active Shift"}
                    </h3>
                    <Badge variant={isShiftActive ? "default" : "secondary"} className={isShiftActive ? "bg-indigo-500" : ""}>
                      {isShiftActive ? "Clocked In" : "Clocked Out"}
                    </Badge>
                  </div>
                  {isShiftActive && activeShift ? (
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-sm text-muted-foreground">
                        Started at {format(new Date(activeShift.start_time), "h:mm a")}
                      </p>
                      <span className="text-2xl font-bold text-indigo-600 tabular-nums">
                        {calculateDuration(activeShift.start_time)}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Start your shift to begin tracking</p>
                  )}
                </div>
              </div>
              <Button 
                onClick={() => navigate("/receptionist-shift-tracker")} 
                className={`gap-2 ${isShiftActive ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-orange-600 hover:bg-orange-700'}`}
              >
                <Clock className="h-4 w-4" />
                {isShiftActive ? "View Shift" : "Start Shift"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {isLoading ? (
            Array(4).fill(0).map((_, i) => (
              <Card key={i} className="border-border/50">
                <CardContent className="p-4">
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <Card className="border-border/50 bg-gradient-to-br from-blue-500/5 to-cyan-500/5 hover:shadow-md transition-all cursor-pointer" onClick={() => navigate("/appointments")}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
                      <Calendar className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Today's Appointments</p>
                      <p className="text-2xl font-bold">{todayAppointments?.length || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-gradient-to-br from-amber-500/5 to-orange-500/5 hover:shadow-md transition-all">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                      <CreditCard className="h-6 w-6 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Pending Payments</p>
                      <p className="text-2xl font-bold">{pendingPayments?.length || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-gradient-to-br from-emerald-500/5 to-teal-500/5 hover:shadow-md transition-all">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                      <FileText className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Prescriptions</p>
                      <p className="text-2xl font-bold">{Object.keys(groupedPrescriptions).length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-gradient-to-br from-rose-500/5 to-pink-500/5 hover:shadow-md transition-all">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-rose-500/10 flex items-center justify-center">
                      <Bell className="h-6 w-6 text-rose-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Doctor Requests</p>
                      <p className="text-2xl font-bold">{pendingRequestsCount}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Button variant="outline" className="h-auto py-4 flex-col gap-2 rounded-xl hover:bg-primary/5 hover:border-primary/50" onClick={() => navigate("/patients/new")}>
            <UserPlus className="h-5 w-5" />
            <span>Add Patient</span>
          </Button>
          <Button variant="outline" className="h-auto py-4 flex-col gap-2 rounded-xl hover:bg-primary/5 hover:border-primary/50" onClick={() => navigate("/appointments/book")}>
            <Calendar className="h-5 w-5" />
            <span>Book Appointment</span>
          </Button>
          <Button variant="outline" className="h-auto py-4 flex-col gap-2 rounded-xl hover:bg-primary/5 hover:border-primary/50" onClick={() => navigate("/patients")}>
            <Users className="h-5 w-5" />
            <span>View Patients</span>
          </Button>
          <Button variant="outline" className="h-auto py-4 flex-col gap-2 rounded-xl hover:bg-primary/5 hover:border-primary/50" onClick={() => navigate("/receptionist-shift-tracker")}>
            <Timer className="h-5 w-5" />
            <span>Shift Tracker</span>
          </Button>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Appointments */}
          <Card className="border-border/50 shadow-sm lg:col-span-2">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Calendar className="h-4 w-4 text-blue-600" />
                  </div>
                  Today's Appointments
                  <Badge variant="secondary">{todayAppointments?.length || 0}</Badge>
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={() => navigate("/appointments")}>
                  View All <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {appointmentsLoading ? (
                <div className="space-y-3">
                  {Array(3).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-xl" />
                  ))}
                </div>
              ) : todayAppointments && todayAppointments.length > 0 ? (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {todayAppointments.map((apt: any, index: number) => {
                    const statusConfig = getStatusConfig(apt.status);
                    const StatusIcon = statusConfig.icon;
                    return (
                      <div
                        key={apt.id}
                        className="flex items-center gap-4 p-4 border border-border/50 rounded-xl hover:bg-muted/30 transition-all animate-fade-in cursor-pointer"
                        style={{ animationDelay: `${index * 50}ms` }}
onClick={() => navigate(`/appointments/${apt.id}`)}
                      >
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-semibold ${
                          apt.patients?.gender === 'male' 
                            ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
                            : 'bg-gradient-to-br from-pink-500 to-rose-600'
                        }`}>
                          {apt.patients?.full_name?.charAt(0) || "P"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{apt.patients?.full_name}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>{apt.appointment_time?.slice(0, 5)}</span>
                            <span>•</span>
                            <Stethoscope className="h-3 w-3" />
                            <span>Dr. {apt.doctors?.full_name}</span>
                          </div>
                        </div>
                        <Badge className={`${statusConfig.color} gap-1`}>
                          <StatusIcon className="h-3 w-3" />
                          {apt.status}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No appointments scheduled for today</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Doctor Requests */}
          <Card className="border-border/50 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="h-8 w-8 rounded-lg bg-rose-500/10 flex items-center justify-center">
                  <Bell className="h-4 w-4 text-rose-600" />
                </div>
                Doctor Requests
                {pendingRequestsCount > 0 && (
                  <Badge className="bg-rose-500">{pendingRequestsCount}</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-[400px] overflow-y-auto">
              {requestsLoading ? (
                <div className="space-y-3">
                  {Array(3).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))}
                </div>
              ) : doctorRequests && doctorRequests.length > 0 ? (
                <div className="space-y-3">
                  {doctorRequests.slice(0, 5).map((request: any, index: number) => (
                    <div 
                      key={request.id} 
                      className={`p-4 rounded-xl border animate-fade-in ${
                        request.priority === "urgent" 
                          ? "border-red-500/50 bg-red-500/5" 
                          : "border-border/50 hover:bg-muted/30"
                      }`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={request.priority === "urgent" ? "destructive" : "secondary"} className="text-xs">
                              {request.priority}
                            </Badge>
                            <Badge variant="outline" className="text-xs">{request.request_type}</Badge>
                          </div>
                          <p className="text-sm">{request.message}</p>
                          {request.patients && (
                            <p className="text-xs text-muted-foreground">
                              Patient: {request.patients.full_name}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(request.created_at), "MMM d, h:mm a")}
                          </p>
                        </div>
                        {request.status === "pending" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-lg"
                            onClick={() => updateRequestMutation.mutate({ requestId: request.id, status: "completed" })}
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No pending requests</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pending Payments */}
          <Card className="border-border/50 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <CreditCard className="h-4 w-4 text-amber-600" />
                </div>
                Pending Payments
                {(pendingPayments?.length || 0) > 0 && (
                  <Badge className="bg-amber-500">{pendingPayments?.length}</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-[300px] overflow-y-auto">
              {paymentsLoading ? (
                <div className="space-y-3">
                  {Array(3).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-xl" />
                  ))}
                </div>
              ) : pendingPayments && pendingPayments.length > 0 ? (
                <div className="space-y-3">
                  {pendingPayments.slice(0, 5).map((patient: any, index: number) => (
                    <div 
                      key={patient.id} 
                      className="flex items-center justify-between p-3 border border-border/50 rounded-xl animate-fade-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 font-semibold text-sm">
                          {patient.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{patient.full_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(patient.created_at), "MMM d")}
                          </p>
                        </div>
                      </div>
                      <Button 
                        size="sm"
                        className="gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => confirmPaymentMutation.mutate(patient.id)}
                        disabled={confirmPaymentMutation.isPending}
                      >
                        <CheckCircle className="h-3 w-3" />
                        Confirm
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-30 text-emerald-500" />
                  <p>All payments confirmed!</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Send Note to Doctor */}
          <Card className="border-border/50 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="h-8 w-8 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                  <MessageSquare className="h-4 w-4 text-indigo-600" />
                </div>
                Send Note to Doctor
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                <SelectTrigger className="rounded-xl h-11">
                  <SelectValue placeholder="Select a doctor" />
                </SelectTrigger>
                <SelectContent>
                  {doctors?.map((doctor) => (
                    <SelectItem key={doctor.id} value={doctor.id}>
                      Dr. {doctor.full_name} - {doctor.specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Textarea
                placeholder="Type your message here..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={4}
                className="rounded-xl resize-none"
              />
              <Button 
                onClick={handleSendNote} 
                disabled={sendNoteMutation.isPending || !selectedDoctor || !noteContent.trim()}
                className="w-full gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
              >
                <Send className="h-4 w-4" />
                Send Note
              </Button>
            </CardContent>
          </Card>

          {/* Recent Prescriptions */}
          <Card className="border-border/50 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <FileText className="h-4 w-4 text-emerald-600" />
                  </div>
                  Recent Prescriptions
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={() => navigate("/prescriptions")}>
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="max-h-[300px] overflow-y-auto">
              {prescriptionsLoading ? (
                <div className="space-y-3">
                  {Array(3).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-xl" />
                  ))}
                </div>
              ) : Object.keys(groupedPrescriptions).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(groupedPrescriptions).slice(0, 5).map(([key, presc]: [string, any], index: number) => (
                    <div 
                      key={key} 
                      className="flex items-center justify-between p-3 border border-border/50 rounded-xl hover:bg-muted/30 animate-fade-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 font-semibold text-sm">
                          {presc.patient?.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{presc.patient?.full_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {presc.medications?.length} medication(s)
                          </p>
                        </div>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="gap-1 rounded-lg"
                        onClick={() => generatePrescriptionPDF(presc)}
                      >
                        <Printer className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No prescriptions yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ReceptionistDashboard;
