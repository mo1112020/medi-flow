import { useState } from "react";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Search, Users, Phone, Mail, Calendar, ChevronRight, User2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

const Patients = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: patients, isLoading } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const q = query(collection(db, "patients"), orderBy("created_at", "desc"));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
    },
  });

  const filteredPatients = patients?.filter(patient => 
    patient.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.contact.includes(searchQuery) ||
    patient.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getGenderColor = (gender: string) => {
    switch (gender) {
      case "male": return "bg-blue-100 text-blue-700 border-blue-200";
      case "female": return "bg-pink-100 text-pink-700 border-pink-200";
      default: return "bg-purple-100 text-purple-700 border-purple-200";
    }
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-md">
                <Users className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Patients</h1>
                <p className="text-sm text-muted-foreground">
                  {patients?.length || 0} total patients registered
                </p>
              </div>
            </div>
          </div>
          <Button 
            onClick={() => navigate("/patients/new")}
            className="gap-2 bg-gradient-to-r from-primary to-primary/80 hover:opacity-90 shadow-md"
          >
            <Plus className="h-4 w-4" />
            Add Patient
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{patients?.length || 0}</p>
                  <p className="text-xs text-muted-foreground">Total Patients</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-green-500/10 via-green-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <User2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{patients?.filter(p => p.gender === "male").length || 0}</p>
                  <p className="text-xs text-muted-foreground">Male</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-pink-500/10 via-pink-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center">
                  <User2 className="h-5 w-5 text-pink-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{patients?.filter(p => p.gender === "female").length || 0}</p>
                  <p className="text-xs text-muted-foreground">Female</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {patients?.filter(p => {
                      const today = new Date().toISOString().split('T')[0];
                      const dateStr = typeof p.created_at === "string" ? p.created_at : p.created_at?.toDate?.().toISOString() || "";
                      return dateStr.split('T')[0] === today;
                    }).length || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Added Today</p>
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
                placeholder="Search patients by name, phone, or email..."
                className="pl-11 h-12 bg-background border-border/50 focus:border-primary/50 rounded-xl"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Patient List */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <Skeleton className="w-12 h-12 rounded-xl" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredPatients && filteredPatients.length > 0 ? (
            <div className="space-y-3">
              {filteredPatients.map((patient, index) => (
                <Card
                  key={patient.id}
                  onClick={() => navigate(`/patients/${patient.id}`)}
                  className="border-0 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer group animate-fade-in bg-card/80 backdrop-blur-sm"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-semibold text-sm group-hover:scale-105 transition-transform duration-300">
                        {getInitials(patient.full_name)}
                      </div>
                      
                      {/* Patient Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                            {patient.full_name}
                          </h3>
                          <Badge 
                            variant="outline" 
                            className={`text-xs capitalize ${getGenderColor(patient.gender)}`}
                          >
                            {patient.gender}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {patient.age} years
                          </span>
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {patient.contact}
                          </span>
                          {patient.email && (
                            <span className="flex items-center gap-1 hidden sm:flex">
                              <Mail className="h-3 w-3" />
                              <span className="truncate max-w-[150px]">{patient.email}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action */}
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant={patient.payment_status === "paid" ? "default" : "secondary"}
                          className={patient.payment_status === "paid" 
                            ? "bg-green-100 text-green-700 border-green-200" 
                            : "bg-amber-100 text-amber-700 border-amber-200"
                          }
                        >
                          {patient.payment_status}
                        </Badge>
                        <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all duration-300" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-0 shadow-sm">
              <CardContent className="py-16">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto">
                    <Users className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold text-lg">No patients found</h3>
                    <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                      {searchQuery 
                        ? "Try adjusting your search terms" 
                        : "Get started by adding your first patient to the system"
                      }
                    </p>
                  </div>
                  {!searchQuery && (
                    <Button 
                      onClick={() => navigate("/patients/new")}
                      className="gap-2 mt-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Your First Patient
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Results count */}
        {filteredPatients && filteredPatients.length > 0 && (
          <p className="text-sm text-muted-foreground text-center">
            Showing {filteredPatients.length} of {patients?.length || 0} patients
          </p>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Patients;