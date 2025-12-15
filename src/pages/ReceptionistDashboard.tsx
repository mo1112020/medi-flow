import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  AlertCircle
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useState } from "react";

const ReceptionistDashboard = () => {
  const queryClient = useQueryClient();
  const [noteContent, setNoteContent] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");

  // Get today's appointments count
  const { data: todayAppointments } = useQuery({
    queryKey: ["receptionistTodayAppointments"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .eq("appointment_date", today);
      if (error) throw error;
      return data || [];
    },
  });

  // Get patients with pending payments
  const { data: pendingPayments } = useQuery({
    queryKey: ["pendingPayments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .eq("payment_status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Get all prescriptions
  const { data: prescriptions } = useQuery({
    queryKey: ["receptionistPrescriptions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prescriptions")
        .select(`
          *,
          patients:patient_id (full_name, age, gender),
          doctors:doctor_id (full_name, specialty)
        `)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Get doctors for sending notes
  const { data: doctors } = useQuery({
    queryKey: ["doctorsForNotes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("id, full_name, user_id")
        .order("full_name");
      if (error) throw error;
      return data || [];
    },
  });

  // Get requests from doctors to receptionist
  const { data: doctorRequests } = useQuery({
    queryKey: ["doctorRequestsToReceptionist"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff_requests")
        .select(`
          *,
          patients:patient_id (full_name)
        `)
        .eq("to_role", "receptionist")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Confirm payment mutation
  const confirmPaymentMutation = useMutation({
    mutationFn: async (patientId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("patients")
        .update({
          payment_status: "confirmed",
          payment_confirmed_by: user?.id,
          payment_confirmed_at: new Date().toISOString(),
        })
        .eq("id", patientId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pendingPayments"] });
      toast.success("Payment confirmed successfully");
    },
    onError: () => {
      toast.error("Failed to confirm payment");
    },
  });

  // Send note to doctor mutation
  const sendNoteMutation = useMutation({
    mutationFn: async ({ doctorUserId, message }: { doctorUserId: string; message: string }) => {
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!data.user?.id) throw new Error("You must be logged in to send a note");

      const { error } = await supabase.from("staff_requests").insert({
        from_user_id: data.user.id,
        to_role: "doctor",
        to_user_id: doctorUserId,
        request_type: "note",
        message: message.trim(),
        priority: "normal",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setNoteContent("");
      setSelectedDoctor("");
      toast.success("Note sent to doctor successfully");
    },
    onError: (error: any) => {
      console.error("Failed to send note", error);
      const msg = typeof error?.message === "string" ? error.message : "Failed to send note";
      const code = typeof error?.code === "string" ? ` (${error.code})` : "";
      const details = typeof error?.details === "string" ? error.details : "";
      const hint = typeof error?.hint === "string" ? error.hint : "";
      toast.error([`${msg}${code}`, details, hint].filter(Boolean).join(" — "));
    },
  });

  // Update request status mutation
  const updateRequestMutation = useMutation({
    mutationFn: async ({ requestId, status }: { requestId: string; status: string }) => {
      const { error } = await supabase
        .from("staff_requests")
        .update({ status })
        .eq("id", requestId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctorRequestsToReceptionist"] });
      toast.success("Request updated");
    },
  });

  // Group prescriptions by patient and date
  const groupedPrescriptions = prescriptions?.reduce((acc: any, presc: any) => {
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
  }, {});

  const generatePrescriptionPDF = (prescription: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription - ${prescription.patient.full_name}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
          .clinic-name { font-size: 24px; font-weight: bold; color: #2563eb; }
          .prescription-info { margin-bottom: 20px; }
          .patient-info { background: #f5f5f5; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
          .medications { margin-top: 30px; }
          .medication { border: 1px solid #ddd; padding: 15px; margin-bottom: 10px; border-radius: 8px; }
          .medication-name { font-weight: bold; font-size: 16px; }
          .dosage { color: #666; margin-top: 5px; }
          .footer { margin-top: 50px; border-top: 1px solid #ddd; padding-top: 20px; }
          .signature { text-align: right; margin-top: 50px; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">MediFlow Clinic</div>
          <p>Healthcare Management System</p>
        </div>
        
        <div class="prescription-info">
          <h2>Prescription</h2>
          <p><strong>Date:</strong> ${format(new Date(prescription.date), "MMMM d, yyyy")}</p>
        </div>
        
        <div class="patient-info">
          <p><strong>Patient:</strong> ${prescription.patient.full_name}</p>
          <p><strong>Age:</strong> ${prescription.patient.age} years | <strong>Gender:</strong> ${prescription.patient.gender}</p>
        </div>
        
        <div class="medications">
          <h3>Medications:</h3>
          ${prescription.medications.map((med: any, i: number) => `
            <div class="medication">
              <div class="medication-name">${i + 1}. ${med.medication_name}</div>
              <div class="dosage">
                <strong>Dosage:</strong> ${med.dosage}<br>
                <strong>Frequency:</strong> ${med.frequency}<br>
                <strong>Duration:</strong> ${med.duration}
                ${med.notes ? `<br><strong>Notes:</strong> ${med.notes}` : ""}
              </div>
            </div>
          `).join("")}
        </div>
        
        <div class="signature">
          <p>____________________________</p>
          <p><strong>Dr. ${prescription.doctor.full_name}</strong></p>
          <p>${prescription.doctor.specialty}</p>
        </div>
        
        <div class="footer">
          <p style="font-size: 12px; color: #666;">
            This is a computer-generated prescription from MediFlow Clinic.
          </p>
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

  return (
    <DashboardLayout>
      <div className="p-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Receptionist Dashboard</h1>
          <p className="text-muted-foreground">Manage appointments, payments, and communications</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-primary/10">
                  <Calendar className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Today's Appointments</p>
                  <p className="text-2xl font-bold">{todayAppointments?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-amber-500/10">
                  <DollarSign className="h-6 w-6 text-amber-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pending Payments</p>
                  <p className="text-2xl font-bold">{pendingPayments?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-green-500/10">
                  <FileText className="h-6 w-6 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Prescriptions</p>
                  <p className="text-2xl font-bold">{Object.keys(groupedPrescriptions || {}).length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-blue-500/10">
                  <Bell className="h-6 w-6 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Doctor Requests</p>
                  <p className="text-2xl font-bold">
                    {doctorRequests?.filter(r => r.status === "pending").length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Doctor Requests */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Requests from Doctors
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 max-h-[400px] overflow-y-auto">
              {doctorRequests?.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No requests</p>
              ) : (
                doctorRequests?.map((request: any) => (
                  <div 
                    key={request.id} 
                    className={`p-4 border rounded-lg ${
                      request.priority === "urgent" ? "border-red-500 bg-red-50 dark:bg-red-950/20" : "border-border"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant={request.priority === "urgent" ? "destructive" : "secondary"}>
                            {request.priority}
                          </Badge>
                          <Badge variant="outline">{request.request_type}</Badge>
                          <Badge variant={request.status === "pending" ? "default" : "secondary"}>
                            {request.status}
                          </Badge>
                        </div>
                        <p className="text-sm">{request.message}</p>
                        {request.patients && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Patient: {request.patients.full_name}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(request.created_at), "MMM d, h:mm a")}
                        </p>
                      </div>
                      {request.status === "pending" && (
                        <Button
                          size="sm"
                          onClick={() => updateRequestMutation.mutate({ requestId: request.id, status: "completed" })}
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Send Note to Doctor */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5" />
                Send Note to Doctor
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a doctor" />
                </SelectTrigger>
                <SelectContent>
                  {doctors?.map((doctor) => (
                    <SelectItem key={doctor.id} value={doctor.id}>
                      Dr. {doctor.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Textarea
                placeholder="Enter your message..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={4}
              />
              <Button 
                onClick={handleSendNote} 
                disabled={sendNoteMutation.isPending}
                className="w-full"
              >
                <Send className="h-4 w-4 mr-2" />
                Send Note
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Pending Payments */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Pending Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pendingPayments?.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No pending payments</p>
            ) : (
              <div className="space-y-3">
                {pendingPayments?.map((patient: any) => (
                  <div key={patient.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">{patient.full_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {patient.age} years, {patient.gender} • Added {format(new Date(patient.created_at), "MMM d, yyyy")}
                      </p>
                    </div>
                    <Button 
                      onClick={() => confirmPaymentMutation.mutate(patient.id)}
                      disabled={confirmPaymentMutation.isPending}
                      className="gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Confirm Payment
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Prescriptions */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Patient Prescriptions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(groupedPrescriptions || {}).length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No prescriptions found</p>
            ) : (
              <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {Object.values(groupedPrescriptions || {}).map((prescription: any, index: number) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-medium">{prescription.patient.full_name}</p>
                        <p className="text-sm text-muted-foreground">
                          By Dr. {prescription.doctor.full_name} • {format(new Date(prescription.date), "MMM d, yyyy")}
                        </p>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => generatePrescriptionPDF(prescription)}
                        className="gap-2"
                      >
                        <Printer className="h-4 w-4" />
                        Print
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {prescription.medications.map((med: any, i: number) => (
                        <Badge key={i} variant="secondary">
                          {med.medication_name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <Button onClick={() => window.location.href = "/appointments/new"} className="gap-2">
              <Calendar className="h-4 w-4" />
              Book Appointment
            </Button>
            <Button variant="outline" onClick={() => window.location.href = "/patients/new"} className="gap-2">
              <Users className="h-4 w-4" />
              Add New Patient
            </Button>
            <Button variant="outline" onClick={() => window.location.href = "/appointments"} className="gap-2">
              <Clock className="h-4 w-4" />
              View All Appointments
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ReceptionistDashboard;
