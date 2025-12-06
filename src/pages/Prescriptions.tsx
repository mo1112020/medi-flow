import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Download, Printer } from "lucide-react";
import { format } from "date-fns";

const Prescriptions = () => {
  // Get all prescriptions with patient and doctor info
  const { data: prescriptions, isLoading } = useQuery({
    queryKey: ["allPrescriptions"],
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
    // Create a simple printable prescription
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

  return (
    <DashboardLayout>
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Prescriptions</h1>
          <p className="text-muted-foreground">View and download patient prescriptions</p>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading prescriptions...</p>
        ) : Object.keys(groupedPrescriptions || {}).length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="py-8 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No prescriptions found.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {Object.values(groupedPrescriptions || {}).map((prescription: any, index: number) => (
              <Card key={index} className="shadow-card">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        {prescription.patient.full_name}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {prescription.patient.age} years, {prescription.patient.gender} • 
                        Prescribed by Dr. {prescription.doctor.full_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(prescription.date), "MMMM d, yyyy")}
                      </p>
                    </div>
                    <Button 
                      variant="outline" 
                      className="gap-2"
                      onClick={() => generatePrescriptionPDF(prescription)}
                    >
                      <Printer className="h-4 w-4" />
                      Print / Download
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {prescription.medications.map((med: any, medIndex: number) => (
                      <div key={medIndex} className="p-4 border rounded-lg bg-accent/10">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary">{medIndex + 1}</Badge>
                          <span className="font-medium">{med.medication_name}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm text-muted-foreground">
                          <div>
                            <span className="font-medium">Dosage:</span> {med.dosage}
                          </div>
                          <div>
                            <span className="font-medium">Frequency:</span> {med.frequency}
                          </div>
                          <div>
                            <span className="font-medium">Duration:</span> {med.duration}
                          </div>
                        </div>
                        {med.notes && (
                          <p className="text-sm text-muted-foreground mt-2">
                            <span className="font-medium">Notes:</span> {med.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Prescriptions;
