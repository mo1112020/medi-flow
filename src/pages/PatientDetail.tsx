import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ArrowLeft, Edit2, Save, X, Download, FileText, Activity } from "lucide-react";
import { useUserRole } from "@/hooks/useUserRole";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

const patientFormSchema = z.object({
  full_name: z.string().min(1, "Full name is required").max(100),
  age: z.coerce.number().min(0, "Age must be positive").max(150, "Invalid age"),
  gender: z.enum(["male", "female", "other"], {
    required_error: "Please select a gender",
  }),
  contact: z.string().min(1, "Contact number is required").max(20),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  address: z.string().max(500).optional(),
  medical_history: z.string().max(2000).optional(),
  allergies: z.string().max(1000).optional(),
  chronic_conditions: z.string().max(1000).optional(),
});

type PatientFormValues = z.infer<typeof patientFormSchema>;

const PatientDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const { isAdmin, isReceptionist, isNurse, isDoctor } = useUserRole();

  // Only admin, receptionist, and nurse can edit basic info
  const canEdit = isAdmin || isReceptionist || isNurse;

  // Get patient vitals
  const { data: patientVitals } = useQuery({
    queryKey: ["patientVitals", id],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase
        .from("patient_vitals")
        .select("*")
        .eq("patient_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
  });

  // Get patient documents
  const { data: patientDocuments } = useQuery({
    queryKey: ["patientDocuments", id],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase
        .from("patient_documents")
        .select("*")
        .eq("patient_id", id)
        .order("uploaded_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
  });

  // Get patient prescriptions
  const { data: patientPrescriptions } = useQuery({
    queryKey: ["patientPrescriptions", id],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase
        .from("prescriptions")
        .select(`*, doctors:doctor_id (full_name)`)
        .eq("patient_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
  });

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: {
      full_name: "",
      age: 0,
      gender: "male",
      contact: "",
      email: "",
      address: "",
      medical_history: "",
      allergies: "",
      chronic_conditions: "",
    },
  });

  useEffect(() => {
    const fetchPatient = async () => {
      if (!id) return;

      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) {
        toast.error("Failed to load patient");
        navigate("/patients");
        return;
      }

      if (!data) {
        toast.error("Patient not found");
        navigate("/patients");
        return;
      }

      form.reset({
        full_name: data.full_name,
        age: data.age,
        gender: data.gender as "male" | "female" | "other",
        contact: data.contact,
        email: data.email || "",
        address: data.address || "",
        medical_history: data.medical_history || "",
        allergies: data.allergies || "",
        chronic_conditions: data.chronic_conditions || "",
      });
      setLoading(false);
    };

    fetchPatient();
  }, [id, navigate, form]);

  const onSubmit = async (values: PatientFormValues) => {
    if (!id) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from("patients")
        .update({
          full_name: values.full_name,
          age: values.age,
          gender: values.gender,
          contact: values.contact,
          email: values.email || null,
          address: values.address || null,
          medical_history: values.medical_history || null,
          allergies: values.allergies || null,
          chronic_conditions: values.chronic_conditions || null,
        })
        .eq("id", id);

      if (error) throw error;

      toast.success("Patient updated successfully");
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating patient:", error);
      toast.error("Failed to update patient");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    form.reset();
    setIsEditing(false);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-8 space-y-6">
          <Skeleton className="h-10 w-48" />
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <Button
              variant="ghost"
              onClick={() => navigate("/patients")}
              className="gap-2 mb-4"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Patients
            </Button>
            <h1 className="text-3xl font-bold text-foreground">
              {form.getValues("full_name")}
            </h1>
            <p className="text-muted-foreground">Patient Profile</p>
          </div>
          {canEdit && !isEditing && (
            <Button onClick={() => setIsEditing(true)} className="gap-2">
              <Edit2 className="h-4 w-4" />
              Edit Patient
            </Button>
          )}
          <Button 
            variant="outline" 
            className="gap-2"
            onClick={() => {
              const printWindow = window.open("", "_blank");
              if (!printWindow) return;
              const values = form.getValues();
              printWindow.document.write(`
                <html><head><title>Patient Info - ${values.full_name}</title>
                <style>body{font-family:Arial;padding:40px;max-width:800px;margin:0 auto}
                h1{color:#2563eb}table{width:100%;border-collapse:collapse}
                td{padding:8px;border-bottom:1px solid #ddd}td:first-child{font-weight:bold;width:30%}</style></head>
                <body><h1>Patient Information</h1>
                <table><tr><td>Name</td><td>${values.full_name}</td></tr>
                <tr><td>Age</td><td>${values.age}</td></tr>
                <tr><td>Gender</td><td>${values.gender}</td></tr>
                <tr><td>Contact</td><td>${values.contact}</td></tr>
                <tr><td>Email</td><td>${values.email || "N/A"}</td></tr>
                <tr><td>Address</td><td>${values.address || "N/A"}</td></tr>
                <tr><td>Medical History</td><td>${values.medical_history || "N/A"}</td></tr>
                <tr><td>Allergies</td><td>${values.allergies || "N/A"}</td></tr>
                <tr><td>Chronic Conditions</td><td>${values.chronic_conditions || "N/A"}</td></tr></table>
                <script>window.print();</script></body></html>
              `);
              printWindow.document.close();
            }}
          >
            <Download className="h-4 w-4" />
            Download Info
          </Button>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Patient Information</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name *</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter full name"
                            disabled={!isEditing}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="age"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Age *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter age"
                            disabled={!isEditing}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gender *</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex gap-4"
                            disabled={!isEditing}
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="male" id="male" disabled={!isEditing} />
                              <FormLabel htmlFor="male" className="font-normal cursor-pointer">
                                Male
                              </FormLabel>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="female" id="female" disabled={!isEditing} />
                              <FormLabel htmlFor="female" className="font-normal cursor-pointer">
                                Female
                              </FormLabel>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="other" id="other" disabled={!isEditing} />
                              <FormLabel htmlFor="other" className="font-normal cursor-pointer">
                                Other
                              </FormLabel>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contact"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Number *</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter contact number"
                            disabled={!isEditing}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="Enter email"
                            disabled={!isEditing}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Address</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter address"
                            disabled={!isEditing}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="medical_history"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Medical History</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter medical history"
                            disabled={!isEditing}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="allergies"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Allergies</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter allergies"
                            disabled={!isEditing}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="chronic_conditions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Chronic Conditions</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter chronic conditions"
                            disabled={!isEditing}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {isEditing && (
                  <div className="flex gap-4 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCancel}
                      className="gap-2"
                    >
                      <X className="h-4 w-4" />
                      Cancel
                    </Button>
                    <Button type="submit" disabled={saving} className="gap-2">
                      <Save className="h-4 w-4" />
                      {saving ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                )}
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default PatientDetail;
