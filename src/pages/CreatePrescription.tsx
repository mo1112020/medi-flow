import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ArrowLeft, FileText, Plus } from "lucide-react";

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
      patient_id: "",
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
  };

  return (
    <DashboardLayout>
      <div className="p-8">
        <Button
          variant="ghost"
          onClick={() => navigate("/doctor-dashboard")}
          className="gap-2 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Create Prescription</h1>
          <p className="text-muted-foreground">Add medications for your patient</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prescription Form */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Add Medication
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="patient_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Patient *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a patient" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {patients?.map((p) => (
                              <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="medication_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Medication Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Amoxicillin 500mg" {...field} />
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
                          <FormLabel>Dosage *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., 1 tablet" {...field} />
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
                          <FormLabel>Frequency *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., 3 times daily" {...field} />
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
                        <FormLabel>Duration *</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 7 days" {...field} />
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
                        <FormLabel>Additional Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="e.g., Take with food" 
                            rows={2}
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="button" onClick={addMedication} className="w-full gap-2">
                    <Plus className="h-4 w-4" />
                    Add Medication to List
                  </Button>
                </div>
              </Form>
            </CardContent>
          </Card>

          {/* Prescription Preview */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Prescription Summary</CardTitle>
            </CardHeader>
            <CardContent>
              {prescriptions.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No medications added yet. Add medications using the form.
                </p>
              ) : (
                <div className="space-y-4">
                  {prescriptions.map((med, index) => (
                    <div key={index} className="p-4 border rounded-lg bg-accent/20">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{med.medication_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {med.dosage} • {med.frequency} • {med.duration}
                          </p>
                          {med.notes && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Note: {med.notes}
                            </p>
                          )}
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => removeMedication(index)}
                          className="text-red-500 hover:text-red-600"
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}

                  <Button 
                    onClick={() => savePrescription.mutate()} 
                    disabled={savePrescription.isPending || prescriptions.length === 0}
                    className="w-full mt-4"
                  >
                    {savePrescription.isPending ? "Saving..." : "Save Prescription"}
                  </Button>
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
