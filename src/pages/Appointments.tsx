import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Calendar as CalendarIcon, Clock, User, Stethoscope, Search, CheckCircle2, XCircle, AlertCircle, Filter, ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, doc, getDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { format, isToday, isTomorrow, isPast, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Appointments = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const { data: appointments, isLoading } = useQuery({
    queryKey: ["appointments"],
    queryFn: async () => {
      const q = query(collection(db, "appointments"), orderBy("appointment_date"), orderBy("appointment_time"));
      const snap = await getDocs(q);
      const apts = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];

      const patientIds = [...new Set(apts.map(a => a.patient_id).filter(Boolean))];
      const doctorIds = [...new Set(apts.map(a => a.doctor_id).filter(Boolean))];

      const [patientDocs, doctorDocs] = await Promise.all([
        Promise.all(patientIds.map(id => getDoc(doc(db, "patients", id)))),
        Promise.all(doctorIds.map(id => getDoc(doc(db, "doctors", id)))),
      ]);

      const patientMap = Object.fromEntries(patientDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      const doctorMap = Object.fromEntries(doctorDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));

      return apts.map(a => ({
        ...a,
        patients: patientMap[a.patient_id] || null,
        doctors: doctorMap[a.doctor_id] || null,
      }));
    },
  });

  const getStatusConfig = (status: string) => {
    const configs = {
      pending: { 
        color: "bg-amber-500/10 text-amber-600 border-amber-500/30", 
        icon: AlertCircle,
        label: "Pending"
      },
      confirmed: { 
        color: "bg-blue-500/10 text-blue-600 border-blue-500/30", 
        icon: CheckCircle2,
        label: "Confirmed"
      },
      cancelled: { 
        color: "bg-red-500/10 text-red-600 border-red-500/30", 
        icon: XCircle,
        label: "Cancelled"
      },
      completed: { 
        color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30", 
        icon: CheckCircle2,
        label: "Completed"
      },
    };
    return configs[status as keyof typeof configs] || configs.pending;
  };

  const getDateLabel = (dateStr: string) => {
    const date = parseISO(dateStr);
    if (isToday(date)) return "Today";
    if (isTomorrow(date)) return "Tomorrow";
    return format(date, "EEE, MMM d");
  };

  const filteredAppointments = useMemo(() => {
    if (!appointments) return [];
    
    let filtered = appointments;
    
    // Filter by tab
    if (activeTab === "today") {
      filtered = filtered.filter(apt => isToday(parseISO(apt.appointment_date)));
    } else if (activeTab === "upcoming") {
      filtered = filtered.filter(apt => !isPast(parseISO(apt.appointment_date)) || isToday(parseISO(apt.appointment_date)));
    } else if (activeTab === "completed") {
      filtered = filtered.filter(apt => apt.status === "completed");
    }
    
    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(apt => 
        apt.patients?.full_name?.toLowerCase().includes(query) ||
        apt.doctors?.full_name?.toLowerCase().includes(query) ||
        apt.doctors?.specialty?.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  }, [appointments, searchQuery, activeTab]);

  // Stats calculations
  const stats = useMemo(() => {
    if (!appointments) return { total: 0, today: 0, pending: 0, completed: 0 };
    
    return {
      total: appointments.length,
      today: appointments.filter(apt => isToday(parseISO(apt.appointment_date))).length,
      pending: appointments.filter(apt => apt.status === "pending").length,
      completed: appointments.filter(apt => apt.status === "completed").length,
    };
  }, [appointments]);

  return (
    <DashboardLayout>
      <div className="p-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg">
              <CalendarIcon className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Appointments</h1>
              <p className="text-muted-foreground">Schedule and manage patient appointments</p>
            </div>
          </div>
          <Button 
            onClick={() => navigate("/appointments/book")}
            className="gap-2 rounded-xl h-12 px-6 bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
          >
            <Plus className="h-5 w-5" />
            Book Appointment
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-border/50 bg-gradient-to-br from-blue-500/5 to-cyan-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                  <CalendarIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-gradient-to-br from-emerald-500/5 to-teal-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Today</p>
                  <p className="text-2xl font-bold">{stats.today}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-gradient-to-br from-amber-500/5 to-orange-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold">{stats.pending}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-gradient-to-br from-violet-500/5 to-purple-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-violet-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold">{stats.completed}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by patient, doctor, or specialty..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 rounded-xl border-2 focus:border-primary/50"
            />
          </div>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
            <TabsList className="h-12 p-1 bg-muted/50 rounded-xl">
              <TabsTrigger value="all" className="rounded-lg px-4">All</TabsTrigger>
              <TabsTrigger value="today" className="rounded-lg px-4">Today</TabsTrigger>
              <TabsTrigger value="upcoming" className="rounded-lg px-4">Upcoming</TabsTrigger>
              <TabsTrigger value="completed" className="rounded-lg px-4">Completed</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Appointments List */}
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Filter className="h-5 w-5 text-muted-foreground" />
                {activeTab === "all" ? "All Appointments" : 
                 activeTab === "today" ? "Today's Appointments" :
                 activeTab === "upcoming" ? "Upcoming Appointments" : "Completed Appointments"}
                <Badge variant="secondary" className="ml-2">{filteredAppointments.length}</Badge>
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {Array(5).fill(0).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 border border-border/50 rounded-xl">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <Skeleton className="h-8 w-24 rounded-full" />
                  </div>
                ))}
              </div>
            ) : filteredAppointments.length > 0 ? (
              <div className="space-y-3">
                {filteredAppointments.map((appointment, index) => {
                  const statusConfig = getStatusConfig(appointment.status);
                  const StatusIcon = statusConfig.icon;
                  const isAppointmentToday = isToday(parseISO(appointment.appointment_date));
                  
                  return (
                    <div
                      key={appointment.id}
                      onClick={() => navigate(`/appointments/${appointment.id}`)}
                      className={`group flex items-center gap-4 p-4 border rounded-xl transition-all cursor-pointer animate-fade-in hover:shadow-md ${
                        isAppointmentToday 
                          ? 'border-primary/30 bg-primary/5 hover:border-primary/50' 
                          : 'border-border/50 hover:bg-muted/30 hover:border-border'
                      }`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      {/* Patient Avatar */}
                      <div className={`h-12 w-12 rounded-full flex items-center justify-center text-white font-semibold ${
                        appointment.patients?.gender === 'male' 
                          ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
                          : appointment.patients?.gender === 'female'
                          ? 'bg-gradient-to-br from-pink-500 to-rose-600'
                          : 'bg-gradient-to-br from-violet-500 to-purple-600'
                      }`}>
                        {appointment.patients?.full_name?.charAt(0) || "P"}
                      </div>

                      {/* Appointment Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground truncate">
                            {appointment.patients?.full_name}
                          </h3>
                          {isAppointmentToday && (
                            <Badge className="bg-primary/20 text-primary border-0 text-xs">Today</Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <CalendarIcon className="h-3.5 w-3.5" />
                            <span>{getDateLabel(appointment.appointment_date)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{appointment.appointment_time}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Stethoscope className="h-3.5 w-3.5" />
                            <span>Dr. {appointment.doctors?.full_name}</span>
                            <span className="text-xs opacity-70">({appointment.doctors?.specialty})</span>
                          </div>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className="flex items-center gap-3">
                        <Badge className={`${statusConfig.color} gap-1.5 px-3 py-1`}>
                          <StatusIcon className="h-3.5 w-3.5" />
                          {statusConfig.label}
                        </Badge>
                        <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                  <CalendarIcon className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-lg mb-1">No appointments found</h3>
                <p className="text-muted-foreground mb-6">
                  {searchQuery ? "Try adjusting your search" : "Schedule your first appointment to get started"}
                </p>
                <Button 
                  onClick={() => navigate("/appointments/book")}
                  className="gap-2 rounded-xl"
                >
                  <Plus className="h-4 w-4" />
                  Book Appointment
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Appointments;
