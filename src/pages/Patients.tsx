import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

const Patients = () => {
  const navigate = useNavigate();

  const { data: patients, isLoading } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  return (
    <DashboardLayout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Patients</h1>
            <p className="text-muted-foreground">Manage patient records</p>
          </div>
          <Button 
            onClick={() => navigate("/patients/new")}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Patient
          </Button>
        </div>

        <Card className="shadow-card mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patients by name, contact..."
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Patient List</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading patients...</div>
            ) : patients && patients.length > 0 ? (
              <div className="space-y-3">
                {patients.map((patient) => (
                  <div
                    key={patient.id}
                    onClick={() => navigate(`/patients/${patient.id}`)}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-accent hover:border-accent-foreground/20 transition-all cursor-pointer"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">{patient.full_name}</h3>
                      <div className="flex gap-4 mt-1 text-sm text-muted-foreground">
                        <span>{patient.age} years</span>
                        <span className="capitalize">{patient.gender}</span>
                        <span>{patient.contact}</span>
                      </div>
                    </div>
                    <Badge variant="outline">{patient.gender}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No patients found</p>
                <Button 
                  variant="outline"
                  onClick={() => navigate("/patients/new")}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Your First Patient
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Patients;
