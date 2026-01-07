import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  Calendar, 
  Users, 
  FileText, 
  Bell, 
  Send, 
  Clock, 
  Download, 
  AlertCircle, 
  CheckCircle, 
  Pill, 
  Search, 
  Eye, 
  Check, 
  X, 
  Stethoscope,
  Activity,
  TrendingUp,
  Heart,
  UserCheck
} from "lucide-react";
import { format } from "date-fns";

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [requestTarget, setRequestTarget] = useState<"receptionist" | "nurse">("receptionist");
  const [requestPriority, setRequestPriority] = useState<"urgent" | "normal">("normal");
  const [requestMessage, setRequestMessage] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [patientSearch, setPatientSearch] = useState("");

  // Get current user
  const { data: currentUser } = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  // Get doctor record for current user
  const { data: doctorRecord } = useQuery({
    queryKey: ["doctorRecord", currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return null;
      const { data, error } = await supabase
        .from("doctors")
        .select("*")
        .eq("user_id", currentUser.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!currentUser?.id,
  });

  // Get today's appointments
  const today = new Date().toISOString().split("T")[0];
  const { data: todayAppointments, isLoading: loadingAppointments } = useQuery({
    queryKey: ["doctorTodayAppointments", doctorRecord?.id],
    queryFn: async () => {
      if (!doctorRecord?.id) return [];
      const { data, error } = await supabase
        .from("appointments")
        .select(`
          *,
          patients:patient_id (id, full_name, age, gender, contact)
        `)
        .eq("doctor_id", doctorRecord.id)
        .eq("appointment_date", today)
        .order("appointment_time", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!doctorRecord?.id,
  });

  // Get all patients
  const { data: patients } = useQuery({
    queryKey: ["allPatients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("id, full_name")
        .order("full_name");
      if (error) throw error;
      return data || [];
    },
  });

  // Get patient vitals (test results from nurse)
  const { data: patientVitals } = useQuery({
    queryKey: ["patientVitals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patient_vitals")
        .select(`
          *,
          patients:patient_id (full_name)
        `)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data || [];
    },
  });

  // Get patient documents (test files from nurse)
  const { data: patientDocuments } = useQuery({
    queryKey: ["patientDocuments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patient_documents")
        .select(`
          *,
          patients:patient_id (full_name)
        `)
        .order("uploaded_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data || [];
    },
  });

  // Get prescriptions by this doctor
  const { data: prescriptions } = useQuery({
    queryKey: ["doctorPrescriptions", doctorRecord?.id],
    queryFn: async () => {
      if (!doctorRecord?.id) return [];
      const { data, error } = await supabase
        .from("prescriptions")
        .select(`
          *,
          patients:patient_id (full_name)
        `)
        .eq("doctor_id", doctorRecord.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
    enabled: !!doctorRecord?.id,
  });

  // Get sent requests
  const { data: sentRequests } = useQuery({
    queryKey: ["doctorSentRequests", currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return [];
      const { data, error } = await supabase
        .from("staff_requests")
        .select("*")
        .eq("from_user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data || [];
    },
    enabled: !!currentUser?.id,
  });

  // Get received notes/requests (from receptionist/nurse to this doctor)
  const { data: receivedNotes } = useQuery({
    queryKey: ["doctorReceivedNotes", currentUser?.id],
    enabled: !!currentUser?.id,
    queryFn: async () => {
      const { data: notes, error } = await supabase
        .from("staff_requests")
        .select("*")
        .eq("to_role", "doctor")
        .eq("to_user_id", currentUser!.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;

      const fromIds = Array.from(
        new Set((notes ?? []).map((n: any) => n.from_user_id).filter(Boolean))
      ) as string[];

      const fromNameById = new Map<string, string>();
      if (fromIds.length) {
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", fromIds);
        if (profilesError) throw profilesError;
        (profiles ?? []).forEach((p: any) => {
          fromNameById.set(p.id, p.full_name);
        });
      }

      return (notes ?? []).map((n: any) => ({
        ...n,
        from_full_name: fromNameById.get(n.from_user_id) ?? null,
      }));
    },
  });

  // Send request mutation
  const sendRequest = useMutation({
    mutationFn: async () => {
      if (!currentUser?.id || !requestMessage.trim()) {
        throw new Error("Missing required fields");
      }
      const { error } = await supabase.from("staff_requests").insert({
        from_user_id: currentUser.id,
        to_role: requestTarget,
        request_type: requestPriority === "urgent" ? "order" : "ask",
        priority: requestPriority,
        message: requestMessage,
        patient_id: selectedPatientId || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Request sent successfully");
      setRequestDialogOpen(false);
      setRequestMessage("");
      setSelectedPatientId("");
      setRequestPriority("normal");
      queryClient.invalidateQueries({ queryKey: ["doctorSentRequests"] });
    },
    onError: (error: any) => {
      console.error("Failed to send request", error);
      const msg = typeof error?.message === "string" ? error.message : "Failed to send request";
      const code = typeof error?.code === "string" ? ` (${error.code})` : "";
      const details = typeof error?.details === "string" ? error.details : "";
      const hint = typeof error?.hint === "string" ? error.hint : "";
      toast.error([`${msg}${code}`, details, hint].filter(Boolean).join(" — "));
    },
  });

  // Update appointment status mutation
  const updateAppointmentStatus = useMutation({
    mutationFn: async ({ appointmentId, status }: { appointmentId: string; status: "pending" | "confirmed" | "completed" | "cancelled" }) => {
      const { error } = await supabase
        .from("appointments")
        .update({ status })
        .eq("id", appointmentId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Appointment status updated");
      queryClient.invalidateQueries({ queryKey: ["doctorTodayAppointments"] });
    },
    onError: (error: any) => {
      toast.error("Failed to update appointment: " + error.message);
    },
  });

  // Mark note as completed mutation
  const markNoteCompleted = useMutation({
    mutationFn: async (noteId: string) => {
      const { error } = await supabase
        .from("staff_requests")
        .update({ status: "completed" })
        .eq("id", noteId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Note marked as completed");
      queryClient.invalidateQueries({ queryKey: ["doctorReceivedNotes"] });
    },
    onError: (error: any) => {
      toast.error("Failed to update note: " + error.message);
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-600 border-green-200";
      case "confirmed": return "bg-blue-500/10 text-blue-600 border-blue-200";
      case "cancelled": return "bg-red-500/10 text-red-600 border-red-200";
      default: return "bg-yellow-500/10 text-yellow-600 border-yellow-200";
    }
  };

  // Filter patients based on search
  const filteredPatients = patients?.filter(p => 
    p.full_name.toLowerCase().includes(patientSearch.toLowerCase())
  ) || [];

  // Loading state
  const isLoading = !currentUser || !doctorRecord;

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-6 lg:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-10 w-32" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg">
              <Stethoscope className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
                Good {new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 17 ? "Afternoon" : "Evening"}, Dr. {doctorRecord?.full_name?.split(" ")[0] || "Doctor"}
              </h1>
              <p className="text-muted-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {format(new Date(), "EEEE, MMMM d, yyyy")}
              </p>
            </div>
          </div>
          
          {/* Quick Request Button */}
          <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-r from-primary to-secondary hover:opacity-90">
                <Send className="h-4 w-4" />
                Send Request
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Send className="h-5 w-5 text-primary" />
                  Send Request to Staff
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Send to</Label>
                  <RadioGroup
                    value={requestTarget}
                    onValueChange={(v) => setRequestTarget(v as "receptionist" | "nurse")}
                    className="flex gap-4"
                  >
                    <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer">
                      <RadioGroupItem value="receptionist" id="receptionist" />
                      <Label htmlFor="receptionist" className="font-normal cursor-pointer flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-purple-500" />
                        Receptionist
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer">
                      <RadioGroupItem value="nurse" id="nurse" />
                      <Label htmlFor="nurse" className="font-normal cursor-pointer flex items-center gap-2">
                        <Heart className="h-4 w-4 text-pink-500" />
                        Nurse
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Priority</Label>
                  <RadioGroup
                    value={requestPriority}
                    onValueChange={(v) => setRequestPriority(v as "urgent" | "normal")}
                    className="flex gap-4"
                  >
                    <div className={`flex items-center space-x-2 p-3 rounded-lg border transition-colors cursor-pointer ${requestPriority === "urgent" ? "border-red-500 bg-red-50" : "hover:bg-muted/50"}`}>
                      <RadioGroupItem value="urgent" id="urgent" />
                      <Label htmlFor="urgent" className="font-normal cursor-pointer flex items-center gap-2 text-red-600">
                        <AlertCircle className="h-4 w-4" />
                        Urgent
                      </Label>
                    </div>
                    <div className={`flex items-center space-x-2 p-3 rounded-lg border transition-colors cursor-pointer ${requestPriority === "normal" ? "border-green-500 bg-green-50" : "hover:bg-muted/50"}`}>
                      <RadioGroupItem value="normal" id="normal" />
                      <Label htmlFor="normal" className="font-normal cursor-pointer flex items-center gap-2 text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        Normal
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Related Patient (Optional)</Label>
                  <Select value={selectedPatientId} onValueChange={(v) => setSelectedPatientId(v === "none" ? "" : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a patient" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No patient</SelectItem>
                      {patients?.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Message *</Label>
                  <Textarea
                    placeholder="Enter your request..."
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    rows={3}
                    className="resize-none"
                  />
                </div>

                <Button 
                  onClick={() => sendRequest.mutate()} 
                  disabled={sendRequest.isPending || !requestMessage.trim()}
                  className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                >
                  {sendRequest.isPending ? "Sending..." : "Send Request"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent animate-fade-in" style={{ animationDelay: "0.1s" }}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Today's Appointments</p>
                  <p className="text-3xl font-bold text-foreground">{todayAppointments?.length || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    <span className="text-green-600 font-medium">{todayAppointments?.filter((a: any) => a.status === "completed").length || 0}</span> completed
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent animate-fade-in" style={{ animationDelay: "0.15s" }}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Inbox Notes</p>
                  <p className="text-3xl font-bold text-foreground">
                    {receivedNotes?.filter(r => r.status === "pending").length || 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">pending review</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Bell className="h-6 w-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Prescriptions</p>
                  <p className="text-3xl font-bold text-foreground">{prescriptions?.length || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">written by you</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Pill className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-green-500/10 via-green-500/5 to-transparent animate-fade-in" style={{ animationDelay: "0.25s" }}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">New Vitals</p>
                  <p className="text-3xl font-bold text-foreground">{patientVitals?.length || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">from nurses</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Activity className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-cyan-500/10 via-cyan-500/5 to-transparent animate-fade-in" style={{ animationDelay: "0.3s" }}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Documents</p>
                  <p className="text-3xl font-bold text-foreground">{patientDocuments?.length || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">test files</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Download className="h-6 w-6 text-cyan-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Patient Search */}
        <Card className="border-0 shadow-sm bg-card animate-fade-in" style={{ animationDelay: "0.35s" }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Search className="h-4 w-4 text-primary" />
              </div>
              Quick Patient Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patients by name..."
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                className="pl-10 bg-muted/50 border-0 focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>
            {patientSearch && filteredPatients.length > 0 && (
              <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
                {filteredPatients.slice(0, 5).map((patient, index) => (
                  <div 
                    key={patient.id} 
                    className="flex items-center justify-between p-3 rounded-xl border bg-muted/30 hover:bg-muted/50 cursor-pointer transition-all duration-200 hover:shadow-sm animate-fade-in"
                    style={{ animationDelay: `${index * 0.05}s` }}
                    onClick={() => navigate(`/patients/${patient.id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-sm font-medium text-primary">{patient.full_name.charAt(0)}</span>
                      </div>
                      <span className="font-medium">{patient.full_name}</span>
                    </div>
                    <Button variant="ghost" size="sm" className="hover:bg-primary/10">
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {patientSearch && filteredPatients.length === 0 && (
              <p className="text-sm text-muted-foreground mt-4 flex items-center gap-2">
                <Users className="h-4 w-4" />
                No patients found matching "{patientSearch}"
              </p>
            )}
          </CardContent>
        </Card>

        {/* Main Content Tabs */}
        <Tabs defaultValue="appointments" className="space-y-6 animate-fade-in" style={{ animationDelay: "0.4s" }}>
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6 h-auto p-1 bg-muted/50 rounded-xl">
            <TabsTrigger value="appointments" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm py-2.5 gap-2">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Appointments</span>
            </TabsTrigger>
            <TabsTrigger value="inbox" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm py-2.5 gap-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Inbox</span>
              {(receivedNotes?.filter(r => r.status === "pending").length || 0) > 0 && (
                <span className="w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                  {receivedNotes?.filter(r => r.status === "pending").length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="prescriptions" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm py-2.5 gap-2">
              <Pill className="h-4 w-4" />
              <span className="hidden sm:inline">Prescriptions</span>
            </TabsTrigger>
            <TabsTrigger value="vitals" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm py-2.5 gap-2">
              <Activity className="h-4 w-4" />
              <span className="hidden sm:inline">Vitals</span>
            </TabsTrigger>
            <TabsTrigger value="documents" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm py-2.5 gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Documents</span>
            </TabsTrigger>
            <TabsTrigger value="requests" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm py-2.5 gap-2">
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">My Requests</span>
            </TabsTrigger>
          </TabsList>

          {/* Today's Appointments */}
          <TabsContent value="appointments">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-3 text-xl">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                        <Calendar className="h-5 w-5 text-blue-600" />
                      </div>
                      Today's Schedule
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {format(new Date(), "EEEE, MMMM d")} • {todayAppointments?.length || 0} appointments
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {loadingAppointments ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-20 rounded-xl" />
                    ))}
                  </div>
                ) : todayAppointments?.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                      <Calendar className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground font-medium">No appointments scheduled</p>
                    <p className="text-sm text-muted-foreground">Your schedule is clear for today</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {todayAppointments?.map((apt: any, index: number) => (
                      <div 
                        key={apt.id} 
                        className="flex items-center justify-between p-4 rounded-xl border bg-card hover:shadow-md transition-all duration-300 animate-fade-in"
                        style={{ animationDelay: `${index * 0.05}s` }}
                      >
                        <div 
                          className="flex items-center gap-4 cursor-pointer flex-1"
                          onClick={() => navigate(`/patients/${apt.patient_id}`)}
                        >
                          <div className="flex flex-col items-center justify-center w-16 h-16 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5">
                            <Clock className="h-4 w-4 text-primary mb-1" />
                            <span className="text-sm font-bold text-primary">{apt.appointment_time?.slice(0, 5)}</span>
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">{apt.patients?.full_name}</p>
                            <p className="text-sm text-muted-foreground flex items-center gap-2">
                              <Users className="h-3 w-3" />
                              {apt.patients?.age} years • {apt.patients?.gender}
                            </p>
                            {apt.notes && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{apt.notes}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge className={`${getStatusColor(apt.status)} capitalize px-3 py-1`}>{apt.status}</Badge>
                          {apt.status !== "completed" && apt.status !== "cancelled" && (
                            <div className="flex gap-1">
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateAppointmentStatus.mutate({ appointmentId: apt.id, status: "completed" });
                                }}
                                disabled={updateAppointmentStatus.isPending}
                                className="h-9 w-9 rounded-lg text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateAppointmentStatus.mutate({ appointmentId: apt.id, status: "cancelled" });
                                }}
                                disabled={updateAppointmentStatus.isPending}
                                className="h-9 w-9 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/prescriptions/create?patientId=${apt.patient_id}`);
                            }}
                            className="gap-2 rounded-lg"
                          >
                            <Pill className="h-4 w-4" />
                            Prescribe
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Inbox - Notes from Receptionist/Nurse */}
          <TabsContent value="inbox">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <Bell className="h-5 w-5 text-amber-600" />
                  </div>
                  Inbox
                </CardTitle>
                <CardDescription>Messages and notes from staff members</CardDescription>
              </CardHeader>
              <CardContent>
                {receivedNotes?.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                      <Bell className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground font-medium">No messages yet</p>
                    <p className="text-sm text-muted-foreground">You'll see staff notes here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {receivedNotes?.map((note: any, index: number) => (
                      <div 
                        key={note.id} 
                        className={`p-4 rounded-xl border transition-all duration-300 animate-fade-in ${
                          note.priority === "urgent" && note.status === "pending" 
                            ? "border-red-200 bg-gradient-to-r from-red-50 to-transparent shadow-sm" 
                            : note.status === "pending" 
                              ? "border-blue-200 bg-gradient-to-r from-blue-50 to-transparent shadow-sm" 
                              : "bg-muted/30"
                        }`}
                        style={{ animationDelay: `${index * 0.05}s` }}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                              note.priority === "urgent" ? "bg-red-100" : "bg-blue-100"
                            }`}>
                              {note.priority === "urgent" ? (
                                <AlertCircle className="h-4 w-4 text-red-600" />
                              ) : (
                                <Bell className="h-4 w-4 text-blue-600" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <Badge variant={note.priority === "urgent" ? "destructive" : "secondary"} className="capitalize">
                                  {note.priority}
                                </Badge>
                                <span className="text-sm font-medium">
                                  {note.from_full_name || "Staff Member"}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {note.status === "pending" ? (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => markNoteCompleted.mutate(note.id)}
                                disabled={markNoteCompleted.isPending}
                                className="rounded-lg text-green-600 hover:text-green-700 hover:bg-green-50 gap-1"
                              >
                                <Check className="h-4 w-4" />
                                Mark Done
                              </Button>
                            ) : (
                              <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Completed
                              </Badge>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-foreground">{note.message}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(note.created_at), "MMM d, yyyy 'at' h:mm a")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Prescriptions Tab */}
          <TabsContent value="prescriptions">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-3 text-xl">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                        <Pill className="h-5 w-5 text-purple-600" />
                      </div>
                      My Prescriptions
                    </CardTitle>
                    <CardDescription className="mt-1">Recent prescriptions you've written</CardDescription>
                  </div>
                  <Button onClick={() => navigate("/prescriptions/create")} className="gap-2 bg-gradient-to-r from-purple-600 to-purple-500 hover:opacity-90">
                    <Pill className="h-4 w-4" />
                    New Prescription
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {prescriptions?.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                      <Pill className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground font-medium">No prescriptions yet</p>
                    <p className="text-sm text-muted-foreground">Create your first prescription</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {prescriptions?.map((rx: any, index: number) => (
                      <div key={rx.id} className="p-4 rounded-xl border bg-card hover:shadow-sm transition-all duration-300 animate-fade-in" style={{ animationDelay: `${index * 0.05}s` }}>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                              <span className="text-sm font-medium text-purple-600">{rx.patients?.full_name?.charAt(0)}</span>
                            </div>
                            <div>
                              <p className="font-semibold">{rx.patients?.full_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(rx.created_at), "MMM d, yyyy")}
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-purple-50 text-purple-600 border-purple-200">
                            {rx.medication_name}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                          <div className="p-2 rounded-lg bg-muted/50">
                            <span className="text-xs text-muted-foreground block">Dosage</span>
                            <span className="font-medium">{rx.dosage}</span>
                          </div>
                          <div className="p-2 rounded-lg bg-muted/50">
                            <span className="text-xs text-muted-foreground block">Frequency</span>
                            <span className="font-medium">{rx.frequency}</span>
                          </div>
                          <div className="p-2 rounded-lg bg-muted/50">
                            <span className="text-xs text-muted-foreground block">Duration</span>
                            <span className="font-medium">{rx.duration}</span>
                          </div>
                          {rx.notes && (
                            <div className="p-2 rounded-lg bg-muted/50 col-span-2 md:col-span-1">
                              <span className="text-xs text-muted-foreground block">Notes</span>
                              <span className="font-medium line-clamp-1">{rx.notes}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Test Results / Vitals */}
          <TabsContent value="vitals">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Patient Vitals (from Nurse)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {patientVitals?.length === 0 ? (
                  <p className="text-muted-foreground">No vitals recorded yet.</p>
                ) : (
                  <div className="space-y-4">
                    {patientVitals?.map((vital: any) => (
                      <div key={vital.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium">{vital.patients?.full_name}</p>
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(vital.created_at), "MMM d, yyyy h:mm a")}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          {vital.blood_pressure_systolic && (
                            <div>
                              <span className="text-muted-foreground">BP: </span>
                              <span className="font-medium">{vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic} mmHg</span>
                            </div>
                          )}
                          {vital.temperature && (
                            <div>
                              <span className="text-muted-foreground">Temp: </span>
                              <span className="font-medium">{vital.temperature}°C</span>
                            </div>
                          )}
                          {vital.pulse && (
                            <div>
                              <span className="text-muted-foreground">Pulse: </span>
                              <span className="font-medium">{vital.pulse} bpm</span>
                            </div>
                          )}
                          {vital.weight && (
                            <div>
                              <span className="text-muted-foreground">Weight: </span>
                              <span className="font-medium">{vital.weight} kg</span>
                            </div>
                          )}
                        </div>
                        {vital.notes && (
                          <p className="text-sm text-muted-foreground mt-2">Notes: {vital.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Documents */}
          <TabsContent value="documents">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Patient Documents & Test Files
                </CardTitle>
              </CardHeader>
              <CardContent>
                {patientDocuments?.length === 0 ? (
                  <p className="text-muted-foreground">No documents uploaded yet.</p>
                ) : (
                  <div className="space-y-4">
                    {patientDocuments?.map((doc: any) => (
                      <div key={doc.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">{doc.document_name}</p>
                          <p className="text-sm text-muted-foreground">
                            Patient: {doc.patients?.full_name} • {doc.document_type || "Document"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(doc.uploaded_at), "MMM d, yyyy h:mm a")}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <a href={doc.document_url} target="_blank" rel="noopener noreferrer" className="gap-2">
                            <Download className="h-4 w-4" />
                            View
                          </a>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* My Requests */}
          <TabsContent value="requests">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  My Sent Requests
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sentRequests?.length === 0 ? (
                  <p className="text-muted-foreground">No requests sent yet.</p>
                ) : (
                  <div className="space-y-4">
                    {sentRequests?.map((req: any) => (
                      <div key={req.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {req.priority === "urgent" ? (
                              <AlertCircle className="h-5 w-5 text-red-500" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                            <Badge variant={req.priority === "urgent" ? "destructive" : "secondary"}>
                              {req.priority === "urgent" ? "URGENT" : "Normal"}
                            </Badge>
                            <span className="text-sm text-muted-foreground">→ {req.to_role}</span>
                          </div>
                          <Badge variant={req.status === "completed" ? "default" : "outline"}>
                            {req.status}
                          </Badge>
                        </div>
                        <p className="text-sm">{req.message}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(req.created_at), "MMM d, yyyy h:mm a")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboard;
