import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, doc, getDoc } from "firebase/firestore";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Printer, Search, Pill, Calendar, User, Stethoscope, Clock, Plus } from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { useUserRole } from "@/hooks/useUserRole";

const Prescriptions = () => {
  const navigate = useNavigate();
  const { isDoctor } = useUserRole();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: prescriptions, isLoading } = useQuery({
    queryKey: ["allPrescriptions"],
    queryFn: async () => {
      const q = query(collection(db, "prescriptions"), orderBy("created_at", "desc"));
      const snap = await getDocs(q);
      const prescs = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];

      const patientIds = [...new Set(prescs.map(p => p.patient_id).filter(Boolean))];
      const doctorIds = [...new Set(prescs.map(p => p.doctor_id).filter(Boolean))];

      const [patientDocs, doctorDocs] = await Promise.all([
        Promise.all(patientIds.map(id => getDoc(doc(db, "patients", id)))),
        Promise.all(doctorIds.map(id => getDoc(doc(db, "doctors", id)))),
      ]);

      const patientMap = Object.fromEntries(patientDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      const doctorMap = Object.fromEntries(doctorDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));

      return prescs.map(p => ({
        ...p,
        patients: patientMap[p.patient_id] || null,
        doctors: doctorMap[p.doctor_id] || null,
      }));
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

  // Filter prescriptions
  const filteredPrescriptions = Object.values(groupedPrescriptions || {}).filter((prescription: any) =>
    prescription.patient.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    prescription.doctor.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const generatePrescriptionPDF = (prescription: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription - ${prescription.patient.full_name}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; background: #fff; }
          .header { text-align: center; border-bottom: 3px solid #0ea5e9; padding-bottom: 20px; margin-bottom: 30px; }
          .clinic-name { font-size: 28px; font-weight: bold; color: #0ea5e9; margin-bottom: 5px; }
          .clinic-subtitle { color: #64748b; font-size: 14px; }
          .rx-symbol { font-size: 48px; color: #0ea5e9; margin: 20px 0; }
          .patient-info { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); padding: 20px; border-radius: 12px; margin-bottom: 25px; }
          .patient-name { font-size: 20px; font-weight: bold; color: #0369a1; margin-bottom: 8px; }
          .patient-details { color: #475569; font-size: 14px; }
          .medications { margin-top: 30px; }
          .medications-title { font-size: 18px; font-weight: 600; color: #334155; margin-bottom: 15px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
          .medication { background: #f8fafc; border-left: 4px solid #0ea5e9; padding: 15px 20px; margin-bottom: 12px; border-radius: 0 8px 8px 0; }
          .medication-name { font-weight: bold; font-size: 16px; color: #1e293b; margin-bottom: 8px; }
          .dosage-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
          .dosage-item { font-size: 13px; }
          .dosage-label { color: #64748b; font-weight: 500; }
          .dosage-value { color: #334155; }
          .notes { margin-top: 8px; font-size: 13px; color: #64748b; font-style: italic; }
          .signature { text-align: right; margin-top: 60px; }
          .signature-line { border-top: 2px solid #334155; width: 200px; margin-left: auto; margin-bottom: 10px; }
          .doctor-name { font-weight: bold; color: #1e293b; }
          .doctor-specialty { color: #64748b; font-size: 14px; }
          .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; }
          .footer-text { font-size: 11px; color: #94a3b8; }
          .date-info { text-align: right; color: #64748b; font-size: 13px; margin-bottom: 20px; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">MediFlow Clinic</div>
          <div class="clinic-subtitle">Healthcare Management System</div>
        </div>
        
        <div class="date-info">
          <strong>Date:</strong> ${format(new Date(prescription.date), "MMMM d, yyyy")}
        </div>
        
        <div class="patient-info">
          <div class="patient-name">${prescription.patient.full_name}</div>
          <div class="patient-details">
            Age: ${prescription.patient.age} years &nbsp;|&nbsp; Gender: ${prescription.patient.gender}
          </div>
        </div>
        
        <div class="rx-symbol">℞</div>
        
        <div class="medications">
          <div class="medications-title">Prescribed Medications</div>
          ${prescription.medications.map((med: any, i: number) => `
            <div class="medication">
              <div class="medication-name">${i + 1}. ${med.medication_name}</div>
              <div class="dosage-grid">
                <div class="dosage-item">
                  <span class="dosage-label">Dosage:</span><br>
                  <span class="dosage-value">${med.dosage}</span>
                </div>
                <div class="dosage-item">
                  <span class="dosage-label">Frequency:</span><br>
                  <span class="dosage-value">${med.frequency}</span>
                </div>
                <div class="dosage-item">
                  <span class="dosage-label">Duration:</span><br>
                  <span class="dosage-value">${med.duration}</span>
                </div>
              </div>
              ${med.notes ? `<div class="notes">Note: ${med.notes}</div>` : ""}
            </div>
          `).join("")}
        </div>
        
        <div class="signature">
          <div class="signature-line"></div>
          <div class="doctor-name">Dr. ${prescription.doctor.full_name}</div>
          <div class="doctor-specialty">${prescription.doctor.specialty}</div>
        </div>
        
        <div class="footer">
          <p class="footer-text">
            This is a computer-generated prescription from MediFlow Clinic.<br>
            Please consult your physician if you have any questions about your medications.
          </p>
        </div>
        
        <script>window.print();</script>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  const totalMedications = prescriptions?.length || 0;
  const uniquePatients = new Set(prescriptions?.map(p => p.patient_id)).size;
  const todaysPrescriptions = prescriptions?.filter(p => 
    format(new Date(p.created_at), "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd")
  ).length || 0;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-md">
                <FileText className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Prescriptions</h1>
                <p className="text-sm text-muted-foreground">
                  View and manage patient prescriptions
                </p>
              </div>
            </div>
          </div>
          {isDoctor && (
            <Button 
              onClick={() => navigate("/prescriptions/new")}
              className="gap-2 bg-gradient-to-r from-purple-600 to-purple-500 hover:opacity-90 shadow-md"
            >
              <Plus className="h-4 w-4" />
              New Prescription
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Pill className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalMedications}</p>
                  <p className="text-xs text-muted-foreground">Total Prescriptions</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{uniquePatients}</p>
                  <p className="text-xs text-muted-foreground">Patients Served</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-green-500/10 via-green-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todaysPrescriptions}</p>
                  <p className="text-xs text-muted-foreground">Today's Prescriptions</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                  <Stethoscope className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{Object.keys(groupedPrescriptions || {}).length}</p>
                  <p className="text-xs text-muted-foreground">Prescription Sets</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search Section */}
        <Card className="border-0 shadow-sm bg-card/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by patient or doctor name..."
                className="pl-11 h-12 bg-background border-border/50 focus:border-primary/50 rounded-xl"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Prescriptions List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="border-0 shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <Skeleton className="w-14 h-14 rounded-xl" />
                    <div className="flex-1 space-y-3">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-32" />
                      <div className="flex gap-2">
                        <Skeleton className="h-8 w-24 rounded-full" />
                        <Skeleton className="h-8 w-24 rounded-full" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredPrescriptions.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="py-16">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-purple-100 flex items-center justify-center mx-auto">
                  <FileText className="h-8 w-8 text-purple-500" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-lg">No prescriptions found</h3>
                  <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                    {searchQuery 
                      ? "Try adjusting your search terms" 
                      : "Prescriptions will appear here once created"
                    }
                  </p>
                </div>
                {isDoctor && !searchQuery && (
                  <Button 
                    onClick={() => navigate("/prescriptions/new")}
                    className="gap-2 mt-2"
                  >
                    <Plus className="h-4 w-4" />
                    Create First Prescription
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredPrescriptions.map((prescription: any, index: number) => (
              <Card 
                key={index} 
                className="border-0 shadow-sm hover:shadow-md transition-all duration-300 animate-fade-in bg-card/80 backdrop-blur-sm overflow-hidden"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardContent className="p-0">
                  {/* Header */}
                  <div className="p-5 border-b border-border/50">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-500/10 flex items-center justify-center text-purple-600 font-bold text-lg">
                          {prescription.patient.full_name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-foreground">
                            {prescription.patient.full_name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground mt-1">
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {prescription.patient.age} yrs, {prescription.patient.gender}
                            </span>
                            <span className="flex items-center gap-1">
                              <Stethoscope className="h-3 w-3" />
                              Dr. {prescription.doctor.full_name}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {format(new Date(prescription.date), "MMM d, yyyy")}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="gap-2 rounded-lg hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200 transition-colors"
                        onClick={() => generatePrescriptionPDF(prescription)}
                      >
                        <Printer className="h-4 w-4" />
                        Print
                      </Button>
                    </div>
                  </div>

                  {/* Medications */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-center gap-2 mb-3">
                      <Pill className="h-4 w-4 text-purple-500" />
                      <span className="text-sm font-medium text-muted-foreground">
                        {prescription.medications.length} Medication{prescription.medications.length > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="grid gap-3">
                      {prescription.medications.map((med: any, medIndex: number) => (
                        <div 
                          key={medIndex} 
                          className="p-4 rounded-xl bg-gradient-to-r from-purple-50/50 to-transparent border border-purple-100/50 hover:border-purple-200 transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <Badge className="bg-purple-100 text-purple-700 border-0 h-6 w-6 rounded-full flex items-center justify-center p-0 text-xs font-bold">
                              {medIndex + 1}
                            </Badge>
                            <div className="flex-1">
                              <p className="font-medium text-foreground">{med.medication_name}</p>
                              <div className="grid grid-cols-3 gap-3 mt-2 text-sm">
                                <div className="space-y-0.5">
                                  <p className="text-xs text-muted-foreground">Dosage</p>
                                  <p className="font-medium text-foreground">{med.dosage}</p>
                                </div>
                                <div className="space-y-0.5">
                                  <p className="text-xs text-muted-foreground">Frequency</p>
                                  <p className="font-medium text-foreground">{med.frequency}</p>
                                </div>
                                <div className="space-y-0.5">
                                  <p className="text-xs text-muted-foreground">Duration</p>
                                  <p className="font-medium text-foreground">{med.duration}</p>
                                </div>
                              </div>
                              {med.notes && (
                                <p className="text-sm text-muted-foreground mt-2 italic">
                                  Note: {med.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Results count */}
        {filteredPrescriptions.length > 0 && (
          <p className="text-sm text-muted-foreground text-center">
            Showing {filteredPrescriptions.length} prescription set{filteredPrescriptions.length > 1 ? 's' : ''}
          </p>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Prescriptions;