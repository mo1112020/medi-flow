import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { Badge } from "@/components/ui/badge";

const Staff = () => {
  const { data: doctors, isLoading } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const q = query(collection(db, "doctors"), orderBy("full_name"));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
    },
  });

  return (
    <DashboardLayout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Doctors & Staff</h1>
            <p className="text-muted-foreground">Manage medical staff</p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Add Doctor
          </Button>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Medical Staff</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading staff...</div>
            ) : doctors && doctors.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {doctors.map((doctor) => (
                  <Card key={doctor.id} className="border-border/50 hover:shadow-soft transition-all">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">{doctor.full_name}</CardTitle>
                          <Badge variant="outline" className="mt-2">
                            {doctor.specialty}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm text-muted-foreground">
                        {doctor.experience_years && (
                          <p>{doctor.experience_years} years experience</p>
                        )}
                        {doctor.contact && <p>{doctor.contact}</p>}
                        {doctor.email && <p>{doctor.email}</p>}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No staff members found</p>
                <Button variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add First Staff Member
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Staff;
