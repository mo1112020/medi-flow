import { useState, useEffect } from "react";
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
import { toast } from "sonner";
import { Calendar, Users, FileText, Bell, Send, Clock, Download, AlertCircle, CheckCircle, Pill, Search, Eye, Check, X, Stethoscope } from "lucide-react";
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

  return (
    <DashboardLayout>
      <div className="p-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Doctor Dashboard</h1>
            <p className="text-muted-foreground">Welcome, Dr. {doctorRecord?.full_name || "..."}</p>
          </div>
          
          {/* Quick Request Button */}
          <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Send className="h-4 w-4" />
                Send Request
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Send Request to Staff</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Send to</Label>
                  <RadioGroup
                    value={requestTarget}
                    onValueChange={(v) => setRequestTarget(v as "receptionist" | "nurse")}
                    className="flex gap-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="receptionist" id="receptionist" />
                      <Label htmlFor="receptionist" className="font-normal cursor-pointer">Receptionist</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="nurse" id="nurse" />
                      <Label htmlFor="nurse" className="font-normal cursor-pointer">Nurse</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label>Priority</Label>
                  <RadioGroup
                    value={requestPriority}
                    onValueChange={(v) => setRequestPriority(v as "urgent" | "normal")}
                    className="flex gap-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="urgent" id="urgent" />
                      <Label htmlFor="urgent" className="font-normal cursor-pointer text-red-600">
                        🔴 Urgent (Now)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="normal" id="normal" />
                      <Label htmlFor="normal" className="font-normal cursor-pointer text-green-600">
                        🟢 Normal
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label>Related Patient (Optional)</Label>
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
                  <Label>Message *</Label>
                  <Textarea
                    placeholder="Enter your request..."
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    rows={3}
                  />
                </div>

                <Button 
                  onClick={() => sendRequest.mutate()} 
                  disabled={sendRequest.isPending || !requestMessage.trim()}
                  className="w-full"
                >
                  {sendRequest.isPending ? "Sending..." : "Send Request"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Today's Appointments</CardTitle>
              <Calendar className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{todayAppointments?.length || 0}</div>
              <p className="text-xs text-muted-foreground">
                {todayAppointments?.filter((a: any) => a.status === "completed").length || 0} completed
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Inbox Notes</CardTitle>
              <Bell className="h-5 w-5 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {receivedNotes?.filter(r => r.status === "pending").length || 0}
              </div>
              <p className="text-xs text-muted-foreground">pending review</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Prescriptions</CardTitle>
              <Pill className="h-5 w-5 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{prescriptions?.length || 0}</div>
              <p className="text-xs text-muted-foreground">written by you</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">New Vitals</CardTitle>
              <FileText className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{patientVitals?.length || 0}</div>
              <p className="text-xs text-muted-foreground">from nurses</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Documents</CardTitle>
              <Download className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{patientDocuments?.length || 0}</div>
              <p className="text-xs text-muted-foreground">test files</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Patient Search */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Search className="h-4 w-4" />
              Quick Patient Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                placeholder="Search patients by name..."
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                className="max-w-md"
              />
            </div>
            {patientSearch && filteredPatients.length > 0 && (
              <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
                {filteredPatients.slice(0, 5).map((patient) => (
                  <div 
                    key={patient.id} 
                    className="flex items-center justify-between p-2 rounded-lg border hover:bg-accent/50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/patients/${patient.id}`)}
                  >
                    <span className="font-medium">{patient.full_name}</span>
                    <Button variant="ghost" size="sm">
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {patientSearch && filteredPatients.length === 0 && (
              <p className="text-sm text-muted-foreground mt-3">No patients found</p>
            )}
          </CardContent>
        </Card>

        {/* Main Content Tabs */}
        <Tabs defaultValue="appointments" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="appointments">Appointments</TabsTrigger>
            <TabsTrigger value="inbox">Inbox</TabsTrigger>
            <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
            <TabsTrigger value="vitals">Vitals</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="requests">My Requests</TabsTrigger>
          </TabsList>

          {/* Today's Appointments */}
          <TabsContent value="appointments">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Today's Appointments ({format(new Date(), "MMMM d, yyyy")})
                </CardTitle>
                <CardDescription>Click on a patient to view details, or update appointment status</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingAppointments ? (
                  <p className="text-muted-foreground">Loading appointments...</p>
                ) : todayAppointments?.length === 0 ? (
                  <p className="text-muted-foreground">No appointments scheduled for today.</p>
                ) : (
                  <div className="space-y-4">
                    {todayAppointments?.map((apt: any) => (
                      <div 
                        key={apt.id} 
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                      >
                        <div 
                          className="flex items-center gap-4 cursor-pointer flex-1"
                          onClick={() => navigate(`/patients/${apt.patient_id}`)}
                        >
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span className="font-medium">{apt.appointment_time}</span>
                          </div>
                          <div>
                            <p className="font-medium">{apt.patients?.full_name}</p>
                            <p className="text-sm text-muted-foreground">
                              {apt.patients?.age} years, {apt.patients?.gender}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(apt.status)}>{apt.status}</Badge>
                          {apt.status !== "completed" && apt.status !== "cancelled" && (
                            <div className="flex gap-1">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateAppointmentStatus.mutate({ appointmentId: apt.id, status: "completed" });
                                }}
                                disabled={updateAppointmentStatus.isPending}
                                className="text-green-600 hover:text-green-700"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateAppointmentStatus.mutate({ appointmentId: apt.id, status: "cancelled" });
                                }}
                                disabled={updateAppointmentStatus.isPending}
                                className="text-red-600 hover:text-red-700"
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
                          >
                            <Pill className="h-4 w-4 mr-1" />
                            Rx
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
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Inbox - Notes from Staff
                </CardTitle>
                <CardDescription>Review and mark notes as completed when addressed</CardDescription>
              </CardHeader>
              <CardContent>
                {receivedNotes?.length === 0 ? (
                  <p className="text-muted-foreground">No notes received yet.</p>
                ) : (
                  <div className="space-y-4">
                    {receivedNotes?.map((note: any) => (
                      <div 
                        key={note.id} 
                        className={`p-4 border rounded-lg ${
                          note.priority === "urgent" && note.status === "pending" 
                            ? "border-red-500/50 bg-red-500/5" 
                            : note.status === "pending" 
                              ? "border-primary/30 bg-primary/5" 
                              : ""
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {note.priority === "urgent" ? (
                              <AlertCircle className="h-4 w-4 text-red-500" />
                            ) : (
                              <Bell className="h-4 w-4 text-blue-500" />
                            )}
                            <Badge variant={note.priority === "urgent" ? "destructive" : "secondary"}>
                              {note.priority}
                            </Badge>
                            <Badge variant="outline">{note.request_type}</Badge>
                            <span className="text-sm text-muted-foreground">
                              from {note.from_full_name || "Staff"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={note.status === "completed" ? "default" : "outline"}>
                              {note.status}
                            </Badge>
                            {note.status === "pending" && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => markNoteCompleted.mutate(note.id)}
                                disabled={markNoteCompleted.isPending}
                                className="text-green-600 hover:text-green-700"
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Done
                              </Button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm">{note.message}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(note.created_at), "MMM d, yyyy h:mm a")}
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
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Pill className="h-5 w-5" />
                    My Prescriptions
                  </CardTitle>
                  <CardDescription>Recent prescriptions you've written</CardDescription>
                </div>
                <Button onClick={() => navigate("/prescriptions/create")}>
                  <Pill className="h-4 w-4 mr-2" />
                  New Prescription
                </Button>
              </CardHeader>
              <CardContent>
                {prescriptions?.length === 0 ? (
                  <p className="text-muted-foreground">No prescriptions written yet.</p>
                ) : (
                  <div className="space-y-4">
                    {prescriptions?.map((rx: any) => (
                      <div key={rx.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Stethoscope className="h-4 w-4 text-purple-500" />
                            <p className="font-medium">{rx.patients?.full_name}</p>
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(rx.created_at), "MMM d, yyyy")}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Medication: </span>
                            <span className="font-medium">{rx.medication_name}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Dosage: </span>
                            <span className="font-medium">{rx.dosage}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Frequency: </span>
                            <span className="font-medium">{rx.frequency}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Duration: </span>
                            <span className="font-medium">{rx.duration}</span>
                          </div>
                        </div>
                        {rx.notes && (
                          <p className="text-sm text-muted-foreground mt-2">Notes: {rx.notes}</p>
                        )}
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
