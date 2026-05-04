import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where, orderBy, limit, doc, getDoc, updateDoc } from "firebase/firestore";
import { toast } from "sonner";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { 
  ArrowLeft, 
  Edit2, 
  Save, 
  X, 
  Download, 
  FileText, 
  Activity, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  AlertTriangle, 
  Heart,
  Calendar,
  Pill,
  Stethoscope,
  Clock,
  Loader2,
  Printer
} from "lucide-react";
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

  const canEdit = isAdmin || isReceptionist || isNurse;

  const { data: patientVitals } = useQuery({
    queryKey: ["patientVitals", id],
    queryFn: async () => {
      if (!id) return [];
      const q = query(collection(db, "patient_vitals"), where("patient_id", "==", id), orderBy("created_at", "desc"));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    },
    enabled: !!id,
  });

  const { data: patientDocuments } = useQuery({
    queryKey: ["patientDocuments", id],
    queryFn: async () => {
      if (!id) return [];
      const q = query(collection(db, "patient_documents"), where("patient_id", "==", id), orderBy("uploaded_at", "desc"));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    },
    enabled: !!id,
  });

  const { data: patientPrescriptions } = useQuery({
    queryKey: ["patientPrescriptions", id],
    queryFn: async () => {
      if (!id) return [];
      const q = query(collection(db, "prescriptions"), where("patient_id", "==", id), orderBy("created_at", "desc"));
      const snap = await getDocs(q);
      const rxs = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
      const doctorIds = [...new Set(rxs.map(r => r.doctor_id).filter(Boolean))];
      const doctorDocs = await Promise.all(doctorIds.map(did => getDoc(doc(db, "doctors", did))));
      const doctorMap = Object.fromEntries(doctorDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      return rxs.map(r => ({ ...r, doctors: doctorMap[r.doctor_id] || null }));
    },
    enabled: !!id,
  });

  const { data: patientAppointments } = useQuery({
    queryKey: ["patientAppointments", id],
    queryFn: async () => {
      if (!id) return [];
      const q = query(collection(db, "appointments"), where("patient_id", "==", id), orderBy("appointment_date", "desc"), limit(5));
      const snap = await getDocs(q);
      const apts = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
      const doctorIds = [...new Set(apts.map(a => a.doctor_id).filter(Boolean))];
      const doctorDocs = await Promise.all(doctorIds.map(did => getDoc(doc(db, "doctors", did))));
      const doctorMap = Object.fromEntries(doctorDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      return apts.map(a => ({ ...a, doctors: doctorMap[a.doctor_id] || null }));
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
      try {
        const snap = await getDoc(doc(db, "patients", id));
        if (!snap.exists()) {
          toast.error("Patient not found");
          navigate("/patients");
          return;
        }
        const data = snap.data() as any;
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
      } catch {
        toast.error("Failed to load patient");
        navigate("/patients");
      }
    };
    fetchPatient();
  }, [id, navigate, form]);

  const onSubmit = async (values: PatientFormValues) => {
    if (!id) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "patients", id), {
        full_name: values.full_name,
        age: values.age,
        gender: values.gender,
        contact: values.contact,
        email: values.email || null,
        address: values.address || null,
        medical_history: values.medical_history || null,
        allergies: values.allergies || null,
        chronic_conditions: values.chronic_conditions || null,
      });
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

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const values = form.getValues();
    printWindow.document.write(`
      <html><head><title>Patient Info - ${values.full_name}</title>
      <style>
        body{font-family:system-ui,-apple-system,sans-serif;padding:40px;max-width:800px;margin:0 auto;color:#1a1a1a}
        h1{color:#0d9488;margin-bottom:8px}
        .subtitle{color:#6b7280;margin-bottom:24px}
        .section{margin-bottom:24px;padding:16px;border:1px solid #e5e7eb;border-radius:12px}
        .section-title{font-weight:600;color:#374151;margin-bottom:12px;display:flex;align-items:center;gap:8px}
        .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
        .field{padding:8px 0}
        .label{font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px}
        .value{font-size:14px;color:#1a1a1a;margin-top:4px}
        .badge{display:inline-block;padding:4px 12px;border-radius:9999px;font-size:12px;font-weight:500}
        .badge-male{background:#dbeafe;color:#1d4ed8}
        .badge-female{background:#fce7f3;color:#be185d}
        .badge-other{background:#ede9fe;color:#7c3aed}
      </style></head>
      <body>
        <h1>${values.full_name}</h1>
        <p class="subtitle">Patient Profile</p>
        
        <div class="section">
          <div class="section-title">Basic Information</div>
          <div class="grid">
            <div class="field"><div class="label">Age</div><div class="value">${values.age} years</div></div>
            <div class="field"><div class="label">Gender</div><div class="value"><span class="badge badge-${values.gender}">${values.gender}</span></div></div>
            <div class="field"><div class="label">Contact</div><div class="value">${values.contact}</div></div>
            <div class="field"><div class="label">Email</div><div class="value">${values.email || "Not provided"}</div></div>
          </div>
          <div class="field"><div class="label">Address</div><div class="value">${values.address || "Not provided"}</div></div>
        </div>
        
        <div class="section">
          <div class="section-title">Medical Information</div>
          <div class="field"><div class="label">Medical History</div><div class="value">${values.medical_history || "No history recorded"}</div></div>
          <div class="grid">
            <div class="field"><div class="label">Allergies</div><div class="value">${values.allergies || "None reported"}</div></div>
            <div class="field"><div class="label">Chronic Conditions</div><div class="value">${values.chronic_conditions || "None reported"}</div></div>
          </div>
        </div>
        
        <script>window.print();</script>
      </body></html>
    `);
    printWindow.document.close();
  };

  const selectedGender = form.watch("gender");

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-8 space-y-6 max-w-6xl mx-auto">
          <div className="flex items-center gap-4">
            <Skeleton className="h-12 w-12 rounded-2xl" />
            <div>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
            </div>
            <div className="space-y-6">
              <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const patientName = form.getValues("full_name");
  const patientGender = form.getValues("gender");

  return (
    <DashboardLayout>
      <div className="p-8 space-y-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/patients")}
              className="rounded-xl"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className={`h-14 w-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-lg ${
              patientGender === 'male' 
                ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
                : patientGender === 'female'
                ? 'bg-gradient-to-br from-pink-500 to-rose-600'
                : 'bg-gradient-to-br from-violet-500 to-purple-600'
            }`}>
              {patientName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">{patientName}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className={`${
                  patientGender === 'male' 
                    ? 'border-blue-500/50 text-blue-600 bg-blue-500/10'
                    : patientGender === 'female'
                    ? 'border-pink-500/50 text-pink-600 bg-pink-500/10'
                    : 'border-violet-500/50 text-violet-600 bg-violet-500/10'
                }`}>
                  {patientGender}
                </Badge>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground text-sm">{form.getValues("age")} years old</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              className="gap-2 rounded-xl"
              onClick={handlePrint}
            >
              <Printer className="h-4 w-4" />
              Print
            </Button>
            {canEdit && !isEditing && (
              <Button onClick={() => setIsEditing(true)} className="gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">
                <Edit2 className="h-4 w-4" />
                Edit Patient
              </Button>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Patient Form */}
          <div className="lg:col-span-2 space-y-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Basic Information Card */}
                <Card className="border-border/50 shadow-sm overflow-hidden">
                  <div className={`h-1 ${isEditing ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-emerald-500 to-teal-500'}`} />
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                        <User className="h-4 w-4 text-emerald-600" />
                      </div>
                      Basic Information
                      {isEditing && <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/30">Editing</Badge>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="full_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              Full Name <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter full name"
                                disabled={!isEditing}
                                className={`h-12 rounded-xl border-2 ${isEditing ? 'focus:border-primary/50' : 'bg-muted/30'}`}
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
                            <FormLabel className="flex items-center gap-2">
                              Age <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="Enter age"
                                disabled={!isEditing}
                                className={`h-12 rounded-xl border-2 ${isEditing ? 'focus:border-primary/50' : 'bg-muted/30'}`}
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
                            <FormLabel className="flex items-center gap-2">
                              Gender <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                value={field.value}
                                className="flex gap-3"
                                disabled={!isEditing}
                              >
                                <label 
                                  htmlFor="male-edit" 
                                  className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${!isEditing ? 'cursor-default' : 'cursor-pointer'} ${
                                    selectedGender === 'male' 
                                      ? 'border-blue-500 bg-blue-500/10 text-blue-700' 
                                      : 'border-border hover:border-blue-500/50'
                                  } ${!isEditing && selectedGender !== 'male' ? 'opacity-50' : ''}`}
                                >
                                  <RadioGroupItem value="male" id="male-edit" className="sr-only" disabled={!isEditing} />
                                  <span className="font-medium text-sm">Male</span>
                                </label>
                                <label 
                                  htmlFor="female-edit" 
                                  className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${!isEditing ? 'cursor-default' : 'cursor-pointer'} ${
                                    selectedGender === 'female' 
                                      ? 'border-pink-500 bg-pink-500/10 text-pink-700' 
                                      : 'border-border hover:border-pink-500/50'
                                  } ${!isEditing && selectedGender !== 'female' ? 'opacity-50' : ''}`}
                                >
                                  <RadioGroupItem value="female" id="female-edit" className="sr-only" disabled={!isEditing} />
                                  <span className="font-medium text-sm">Female</span>
                                </label>
                                <label 
                                  htmlFor="other-edit" 
                                  className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${!isEditing ? 'cursor-default' : 'cursor-pointer'} ${
                                    selectedGender === 'other' 
                                      ? 'border-violet-500 bg-violet-500/10 text-violet-700' 
                                      : 'border-border hover:border-violet-500/50'
                                  } ${!isEditing && selectedGender !== 'other' ? 'opacity-50' : ''}`}
                                >
                                  <RadioGroupItem value="other" id="other-edit" className="sr-only" disabled={!isEditing} />
                                  <span className="font-medium text-sm">Other</span>
                                </label>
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
                            <FormLabel className="flex items-center gap-2">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              Contact <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter contact number"
                                disabled={!isEditing}
                                className={`h-12 rounded-xl border-2 ${isEditing ? 'focus:border-primary/50' : 'bg-muted/30'}`}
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
                            <FormLabel className="flex items-center gap-2">
                              <Mail className="h-4 w-4 text-muted-foreground" />
                              Email
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="Enter email"
                                disabled={!isEditing}
                                className={`h-12 rounded-xl border-2 ${isEditing ? 'focus:border-primary/50' : 'bg-muted/30'}`}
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
                            <FormLabel className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              Address
                            </FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Enter address"
                                disabled={!isEditing}
                                className={`min-h-[80px] rounded-xl border-2 resize-none ${isEditing ? 'focus:border-primary/50' : 'bg-muted/30'}`}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Medical Information Card */}
                <Card className="border-border/50 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-rose-500 to-pink-500" />
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <div className="h-8 w-8 rounded-lg bg-rose-500/10 flex items-center justify-center">
                        <Activity className="h-4 w-4 text-rose-600" />
                      </div>
                      Medical Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="medical_history"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            Medical History
                          </FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Enter medical history"
                              disabled={!isEditing}
                              className={`min-h-[100px] rounded-xl border-2 resize-none ${isEditing ? 'focus:border-primary/50' : 'bg-muted/30'}`}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="allergies"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-amber-500" />
                              Allergies
                            </FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Enter allergies"
                                disabled={!isEditing}
                                className={`min-h-[80px] rounded-xl border-2 resize-none ${isEditing ? 'focus:border-primary/50' : 'bg-muted/30'}`}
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
                            <FormLabel className="flex items-center gap-2">
                              <Heart className="h-4 w-4 text-rose-500" />
                              Chronic Conditions
                            </FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Enter chronic conditions"
                                disabled={!isEditing}
                                className={`min-h-[80px] rounded-xl border-2 resize-none ${isEditing ? 'focus:border-primary/50' : 'bg-muted/30'}`}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Edit Actions */}
                {isEditing && (
                  <div className="flex items-center justify-between p-4 bg-amber-500/5 rounded-xl border border-amber-500/20 animate-fade-in">
                    <p className="text-sm text-amber-700">
                      You are currently editing this patient's information
                    </p>
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancel}
                        className="gap-2 rounded-xl"
                      >
                        <X className="h-4 w-4" />
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={saving} 
                        className="gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
                      >
                        {saving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4" />
                            Save Changes
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            </Form>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                      <Calendar className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="text-sm">Appointments</span>
                  </div>
                  <Badge variant="secondary">{patientAppointments?.length || 0}</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-rose-500/10 flex items-center justify-center">
                      <Heart className="h-4 w-4 text-rose-600" />
                    </div>
                    <span className="text-sm">Vitals Records</span>
                  </div>
                  <Badge variant="secondary">{patientVitals?.length || 0}</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                      <Pill className="h-4 w-4 text-emerald-600" />
                    </div>
                    <span className="text-sm">Prescriptions</span>
                  </div>
                  <Badge variant="secondary">{patientPrescriptions?.length || 0}</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
                      <FileText className="h-4 w-4 text-violet-600" />
                    </div>
                    <span className="text-sm">Documents</span>
                  </div>
                  <Badge variant="secondary">{patientDocuments?.length || 0}</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Recent Vitals */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Heart className="h-4 w-4 text-rose-500" />
                  Recent Vitals
                </CardTitle>
              </CardHeader>
              <CardContent>
                {patientVitals && patientVitals.length > 0 ? (
                  <div className="space-y-3">
                    {patientVitals.slice(0, 3).map((vital: any, index: number) => (
                      <div key={vital.id} className="p-3 bg-muted/30 rounded-xl space-y-2 animate-fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(vital.created_at), "MMM d, yyyy")}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {vital.blood_pressure_systolic && vital.blood_pressure_diastolic && (
                            <Badge variant="outline" className="text-xs">
                              BP: {vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic}
                            </Badge>
                          )}
                          {vital.pulse && (
                            <Badge variant="outline" className="text-xs">
                              Pulse: {vital.pulse}
                            </Badge>
                          )}
                          {vital.temperature && (
                            <Badge variant="outline" className="text-xs">
                              {vital.temperature}°C
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No vitals recorded</p>
                )}
              </CardContent>
            </Card>

            {/* Recent Appointments */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Calendar className="h-4 w-4 text-blue-500" />
                  Recent Appointments
                </CardTitle>
              </CardHeader>
              <CardContent>
                {patientAppointments && patientAppointments.length > 0 ? (
                  <div className="space-y-3">
                    {patientAppointments.slice(0, 3).map((apt: any, index: number) => (
                      <div key={apt.id} className="p-3 bg-muted/30 rounded-xl animate-fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-medium">Dr. {apt.doctors?.full_name}</p>
                          <Badge variant={apt.status === 'completed' ? 'default' : 'secondary'} className="text-xs">
                            {apt.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(apt.appointment_date), "MMM d, yyyy")} at {apt.appointment_time?.slice(0, 5)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No appointments</p>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            {isDoctor && (
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start gap-2 rounded-xl"
                    onClick={() => navigate(`/prescriptions/new?patientId=${id}`)}
                  >
                    <Pill className="h-4 w-4" />
                    New Prescription
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start gap-2 rounded-xl"
                    onClick={() => navigate(`/appointments/book`)}
                  >
                    <Calendar className="h-4 w-4" />
                    Book Appointment
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PatientDetail;
