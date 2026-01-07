import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, FileText, Plus, Pill, User, Trash2, Save, Clock, Stethoscope } from "lucide-react";

const prescriptionSchema = z.object({
  patient_id: z.string().min(1, "Please select a patient"),
  medication_name: z.string().min(1, "Medication name is required").max(200),
  dosage: z.string().min(1, "Dosage is required").max(100),
  frequency: z.string().min(1, "Frequency is required").max(100),
  duration: z.string().min(1, "Duration is required").max(100),
  notes: z.string().max(1000).optional(),
});

type PrescriptionFormValues = z.infer<typeof prescriptionSchema>;

const CreatePrescription = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPatientId = searchParams.get("patientId") || "";
  
  const [prescriptions, setPrescriptions] = useState<Array<{
    medication_name: string;
    dosage: string;
    frequency: string;
    duration: string;
    notes?: string;
  }>>([]);

  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: {
      patient_id: preselectedPatientId,
      medication_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      notes: "",
    },
  });

  // Get current user's doctor record
  const { data: currentUser } = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  const { data: doctorRecord, isLoading: loadingDoctor } = useQuery({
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

  // Get all patients
  const { data: patients, isLoading: loadingPatients } = useQuery({
    queryKey: ["allPatients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("id, full_name, age, gender")
        .order("full_name");
      if (error) throw error;
      return data || [];
    },
  });

  const selectedPatient = patients?.find(p => p.id === form.watch("patient_id"));

  // Add medication to list
  const addMedication = () => {
    const values = form.getValues();
    if (!values.medication_name || !values.dosage || !values.frequency || !values.duration) {
      toast.error("Please fill all medication fields");
      return;
    }
    setPrescriptions([...prescriptions, {
      medication_name: values.medication_name,
      dosage: values.dosage,
      frequency: values.frequency,
      duration: values.duration,
      notes: values.notes,
    }]);
    form.setValue("medication_name", "");
    form.setValue("dosage", "");
    form.setValue("frequency", "");
    form.setValue("duration", "");
    form.setValue("notes", "");
    toast.success("Medication added to prescription");
  };

  // Save all prescriptions
  const savePrescription = useMutation({
    mutationFn: async () => {
      const patientId = form.getValues("patient_id");
      if (!patientId || !doctorRecord?.id) {
        throw new Error("Missing patient or doctor information");
      }
      if (prescriptions.length === 0) {
        throw new Error("Please add at least one medication");
      }

      const prescriptionData = prescriptions.map(med => ({
        patient_id: patientId,
        doctor_id: doctorRecord.id,
        medication_name: med.medication_name,
        dosage: med.dosage,
        frequency: med.frequency,
        duration: med.duration,
        notes: med.notes || null,
      }));

      const { error } = await supabase.from("prescriptions").insert(prescriptionData);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Prescription saved successfully");
      navigate("/doctor-dashboard");
    },
    onError: (error) => {
      toast.error("Failed to save prescription: " + error.message);
    },
  });

  const removeMedication = (index: number) => {
    setPrescriptions(prescriptions.filter((_, i) => i !== index));
    toast.success("Medication removed");
  };

  if (loadingDoctor || loadingPatients) {
    return (
      <DashboardLayout>
        <div className="p-6 lg:p-8 space-y-6">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-[500px] rounded-xl" />
            <Skeleton className="h-[500px] rounded-xl" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate("/doctor-dashboard")}
          className="gap-2 hover:bg-accent/50 -ml-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>

        {/* Header Section */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg">
            <FileText className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Create Prescription</h1>
            <p className="text-muted-foreground">Add medications for your patient</p>
          </div>
        </div>

        {/* Doctor Info */}
        {doctorRecord && (
          <Card className="border-0 bg-gradient-to-r from-primary/5 via-primary/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Stethoscope className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Dr. {doctorRecord.full_name}</p>
                  <p className="text-sm text-muted-foreground">{doctorRecord.specialty}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prescription Form */}
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                  <Plus className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <CardTitle className="text-lg">Add Medication</CardTitle>
                  <CardDescription>Fill in the medication details</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <div className="space-y-5">
                  <FormField
                    control={form.control}
                    name="patient_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Patient *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11 rounded-lg">
                              <SelectValue placeholder="Select a patient" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {patients?.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                <div className="flex items-center gap-2">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                  {p.full_name} ({p.age}y, {p.gender})
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {selectedPatient && (
                    <div className="p-3 rounded-lg bg-accent/30 border border-border/50">
                      <div className="flex items-center gap-2 text-sm">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{selectedPatient.full_name}</span>
                        <Badge variant="outline" className="text-xs">
                          {selectedPatient.age} yrs • {selectedPatient.gender}
                        </Badge>
                      </div>
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="medication_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Medication Name *</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Pill className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                              placeholder="e.g., Amoxicillin 500mg" 
                              className="pl-10 h-11 rounded-lg"
                              {...field} 
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="dosage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium">Dosage *</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., 1 tablet" 
                              className="h-11 rounded-lg"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="frequency"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium">Frequency *</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input 
                                placeholder="e.g., 3 times daily" 
                                className="pl-10 h-11 rounded-lg"
                                {...field} 
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="duration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Duration *</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., 7 days" 
                            className="h-11 rounded-lg"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Additional Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="e.g., Take with food, avoid alcohol..." 
                            rows={3}
                            className="rounded-lg resize-none"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="button" 
                    onClick={addMedication} 
                    className="w-full h-11 gap-2 bg-gradient-to-r from-purple-600 to-purple-500 hover:opacity-90 rounded-lg"
                  >
                    <Plus className="h-4 w-4" />
                    Add Medication to List
                  </Button>
                </div>
              </Form>
            </CardContent>
          </Card>

          {/* Prescription Preview */}
          <Card className="border-0 shadow-md">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Prescription Summary</CardTitle>
                    <CardDescription>
                      {prescriptions.length} medication{prescriptions.length !== 1 ? 's' : ''} added
                    </CardDescription>
                  </div>
                </div>
                {prescriptions.length > 0 && (
                  <Badge className="bg-green-100 text-green-700 border-0">
                    {prescriptions.length} items
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {prescriptions.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                    <Pill className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-medium text-muted-foreground mb-1">No medications yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Add medications using the form on the left
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                    {prescriptions.map((med, index) => (
                      <div 
                        key={index} 
                        className="p-4 rounded-xl bg-gradient-to-r from-purple-50/50 to-transparent border border-purple-100/50 group animate-fade-in"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1">
                            <Badge className="bg-purple-100 text-purple-700 border-0 h-6 w-6 rounded-full flex items-center justify-center p-0 text-xs font-bold mt-0.5">
                              {index + 1}
                            </Badge>
                            <div className="flex-1">
                              <p className="font-semibold text-foreground">{med.medication_name}</p>
                              <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
                                <div>
                                  <span className="text-xs text-muted-foreground">Dosage</span>
                                  <p className="font-medium">{med.dosage}</p>
                                </div>
                                <div>
                                  <span className="text-xs text-muted-foreground">Frequency</span>
                                  <p className="font-medium">{med.frequency}</p>
                                </div>
                                <div>
                                  <span className="text-xs text-muted-foreground">Duration</span>
                                  <p className="font-medium">{med.duration}</p>
                                </div>
                              </div>
                              {med.notes && (
                                <p className="text-sm text-muted-foreground mt-2 italic">
                                  Note: {med.notes}
                                </p>
                              )}
                            </div>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => removeMedication(index)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-border/50">
                    <Button 
                      onClick={() => savePrescription.mutate()} 
                      disabled={savePrescription.isPending || prescriptions.length === 0}
                      className="w-full h-12 gap-2 bg-gradient-to-r from-green-600 to-green-500 hover:opacity-90 rounded-lg text-base font-medium"
                    >
                      {savePrescription.isPending ? (
                        <>
                          <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-5 w-5" />
                          Save Prescription
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CreatePrescription;