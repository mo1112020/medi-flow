import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { ArrowLeft, User, Phone, Mail, MapPin, FileText, AlertTriangle, Activity, UserPlus, Save, Loader2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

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

const PatientForm = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: {
      full_name: "",
      age: 0,
      gender: undefined,
      contact: "",
      email: "",
      address: "",
      medical_history: "",
      allergies: "",
      chronic_conditions: "",
    },
  });

  const onSubmit = async (values: PatientFormValues) => {
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("patients").insert([
        {
          full_name: values.full_name,
          age: values.age,
          gender: values.gender,
          contact: values.contact,
          email: values.email || null,
          address: values.address || null,
          medical_history: values.medical_history || null,
          allergies: values.allergies || null,
          chronic_conditions: values.chronic_conditions || null,
        },
      ]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Patient added successfully",
      });
      navigate("/patients");
    } catch (error) {
      console.error("Error adding patient:", error);
      toast({
        title: "Error",
        description: "Failed to add patient",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedGender = form.watch("gender");

  return (
    <DashboardLayout>
      <div className="p-8 space-y-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/patients")}
            className="rounded-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg">
            <UserPlus className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Add New Patient</h1>
            <p className="text-muted-foreground">Fill in the patient details below</p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <Card className="border-border/50 shadow-sm overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <User className="h-4 w-4 text-emerald-600" />
                  </div>
                  Basic Information
                </CardTitle>
                <CardDescription>Personal details and contact information</CardDescription>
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
                            placeholder="Enter patient's full name" 
                            className="h-12 rounded-xl border-2 focus:border-primary/50" 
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
                            className="h-12 rounded-xl border-2 focus:border-primary/50" 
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
                          >
                            <label 
                              htmlFor="male" 
                              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                                selectedGender === 'male' 
                                  ? 'border-blue-500 bg-blue-500/10 text-blue-700' 
                                  : 'border-border hover:border-blue-500/50'
                              }`}
                            >
                              <RadioGroupItem value="male" id="male" className="sr-only" />
                              <span className="font-medium">Male</span>
                            </label>
                            <label 
                              htmlFor="female" 
                              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                                selectedGender === 'female' 
                                  ? 'border-pink-500 bg-pink-500/10 text-pink-700' 
                                  : 'border-border hover:border-pink-500/50'
                              }`}
                            >
                              <RadioGroupItem value="female" id="female" className="sr-only" />
                              <span className="font-medium">Female</span>
                            </label>
                            <label 
                              htmlFor="other" 
                              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                                selectedGender === 'other' 
                                  ? 'border-violet-500 bg-violet-500/10 text-violet-700' 
                                  : 'border-border hover:border-violet-500/50'
                              }`}
                            >
                              <RadioGroupItem value="other" id="other" className="sr-only" />
                              <span className="font-medium">Other</span>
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
                          Contact Number <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter contact number" 
                            className="h-12 rounded-xl border-2 focus:border-primary/50" 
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
                          <Badge variant="outline" className="text-xs font-normal">Optional</Badge>
                        </FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="Enter email address" 
                            className="h-12 rounded-xl border-2 focus:border-primary/50" 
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
                          <Badge variant="outline" className="text-xs font-normal">Optional</Badge>
                        </FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter full address" 
                            className="min-h-[80px] rounded-xl border-2 focus:border-primary/50 resize-none" 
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

            {/* Medical Information */}
            <Card className="border-border/50 shadow-sm overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-rose-500 to-pink-500" />
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <div className="h-8 w-8 rounded-lg bg-rose-500/10 flex items-center justify-center">
                    <Activity className="h-4 w-4 text-rose-600" />
                  </div>
                  Medical Information
                </CardTitle>
                <CardDescription>Health history and medical conditions</CardDescription>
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
                        <Badge variant="outline" className="text-xs font-normal">Optional</Badge>
                      </FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter past medical history, surgeries, hospitalizations, etc." 
                          className="min-h-[120px] rounded-xl border-2 focus:border-primary/50 resize-none" 
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        Include any relevant past medical conditions, surgeries, or treatments
                      </FormDescription>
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
                          <Badge variant="outline" className="text-xs font-normal">Optional</Badge>
                        </FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="List any known allergies (medications, food, environmental)" 
                            className="min-h-[100px] rounded-xl border-2 focus:border-primary/50 resize-none" 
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
                          <Activity className="h-4 w-4 text-rose-500" />
                          Chronic Conditions
                          <Badge variant="outline" className="text-xs font-normal">Optional</Badge>
                        </FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="List any chronic conditions (diabetes, hypertension, asthma, etc.)" 
                            className="min-h-[100px] rounded-xl border-2 focus:border-primary/50 resize-none" 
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

            {/* Form Actions */}
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
              <p className="text-sm text-muted-foreground">
                <span className="text-destructive">*</span> indicates required fields
              </p>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/patients")}
                  className="rounded-xl px-6"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="gap-2 rounded-xl px-6 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Patient
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </div>
    </DashboardLayout>
  );
};

export default PatientForm;
