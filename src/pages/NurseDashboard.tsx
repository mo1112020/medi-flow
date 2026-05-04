import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Activity, Clock, Heart, Users, Stethoscope, ClipboardList, TrendingUp, ArrowRight, Timer } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { auth, db } from "@/lib/firebase";
import { collection, getDocs, query, where, orderBy, limit, doc, getDoc } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { useState, useEffect } from "react";

const NurseDashboard = () => {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live timer for active shift duration
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const { data: activeShift, isLoading: shiftLoading } = useQuery({
    queryKey: ["nurseActiveShift"],
    queryFn: async () => {
      const user = auth.currentUser;
      if (!user) return null;
      const snap = await getDocs(query(
        collection(db, "nurse_shifts"),
        where("nurse_id", "==", user.uid),
        orderBy("start_time", "desc")
      ));
      return snap.docs.map(d => ({ id: d.id, ...d.data() })).find((s: any) => !s.end_time) || null;
    },
  });

  const { data: appointmentsCount, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["todayAppointmentsCount"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const snap = await getDocs(query(collection(db, "appointments"), where("appointment_date", "==", today)));
      return snap.size;
    },
  });

  const { data: vitalsRecordedToday, isLoading: vitalsLoading } = useQuery({
    queryKey: ["vitalsRecordedToday"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const snap = await getDocs(query(
        collection(db, "patient_vitals"),
        where("created_at", ">=", `${today}T00:00:00`),
        where("created_at", "<=", `${today}T23:59:59`)
      ));
      return snap.size;
    },
  });

  const { data: weeklyHours, isLoading: weeklyLoading } = useQuery({
    queryKey: ["nurseWeeklyHours"],
    queryFn: async () => {
      const user = auth.currentUser;
      if (!user) return 0;
      const today = new Date();
      const weekStart = format(startOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd');
      const weekEnd = format(new Date(endOfWeek(today, { weekStartsOn: 1 }).getTime() + 24 * 60 * 60 * 1000), 'yyyy-MM-dd');
      const snap = await getDocs(query(
        collection(db, "nurse_shifts"),
        where("nurse_id", "==", user.uid),
        orderBy("start_time")
      ));
      const shifts = snap.docs.map(d => d.data()).filter((s: any) => s.start_time >= weekStart && s.start_time < weekEnd);
      return shifts.reduce((total, shift: any) => {
        const startTime = new Date(shift.start_time);
        const endTime = shift.end_time ? new Date(shift.end_time) : new Date();
        return total + (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
      }, 0);
    },
  });

  const { data: pendingAppointments, isLoading: pendingLoading } = useQuery({
    queryKey: ["pendingAppointmentsToday"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const snap = await getDocs(query(
        collection(db, "appointments"),
        where("appointment_date", "==", today),
        where("status", "==", "pending")
      ));
      return snap.size;
    },
  });

  const { data: recentVitals, isLoading: recentVitalsLoading } = useQuery({
    queryKey: ["recentVitalsRecords"],
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, "patient_vitals"), orderBy("created_at", "desc"), limit(5)));
      const vitals = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
      const patientIds = [...new Set(vitals.map(v => v.patient_id).filter(Boolean))];
      const patientDocs = await Promise.all(patientIds.map(id => getDoc(doc(db, "patients", id))));
      const patientMap = Object.fromEntries(patientDocs.filter(d => d.exists()).map(d => [d.id, d.data()]));
      return vitals.map(v => ({ ...v, patients: patientMap[v.patient_id] || null }));
    },
  });

  const isShiftActive = !!activeShift;

  const calculateDuration = (start: string) => {
    const startTime = new Date(start);
    const diff = currentTime.getTime() - startTime.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatHours = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.floor((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const isLoading = shiftLoading || appointmentsLoading || vitalsLoading;

  const stats = [
    {
      title: "Today's Appointments",
      value: appointmentsCount?.toString() || "0",
      icon: Calendar,
      gradient: "from-blue-500 to-cyan-500",
      bgGradient: "from-blue-500/10 to-cyan-500/10",
    },
    {
      title: "Vitals Recorded Today",
      value: vitalsRecordedToday?.toString() || "0",
      icon: Heart,
      gradient: "from-rose-500 to-pink-500",
      bgGradient: "from-rose-500/10 to-pink-500/10",
    },
    {
      title: "Pending Checkups",
      value: pendingAppointments?.toString() || "0",
      icon: ClipboardList,
      gradient: "from-amber-500 to-orange-500",
      bgGradient: "from-amber-500/10 to-orange-500/10",
    },
    {
      title: "Weekly Hours",
      value: formatHours(weeklyHours || 0),
      icon: TrendingUp,
      gradient: "from-violet-500 to-purple-500",
      bgGradient: "from-violet-500/10 to-purple-500/10",
    },
  ];

  return (
    <DashboardLayout>
      <div className="p-8 space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg hover:scale-105 hover:rotate-3 transition-all duration-300">
              <Stethoscope className="h-7 w-7 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Nurse Dashboard</h1>
              <p className="text-muted-foreground">Welcome to your nursing station</p>
            </div>
          </div>
          
          {/* Current Date & Time */}
          <div className="flex items-center gap-3 px-4 py-2 bg-muted/50 rounded-xl border border-border/50">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <div className="text-sm">
              <p className="font-medium text-foreground">{format(currentTime, "EEEE, MMMM d")}</p>
              <p className="text-muted-foreground tabular-nums">{format(currentTime, "h:mm:ss a")}</p>
            </div>
          </div>
        </div>

        {/* Shift Status Banner */}
        <Card className={`border-2 transition-all ${isShiftActive ? 'border-emerald-500/50 bg-gradient-to-r from-emerald-500/5 to-teal-500/5' : 'border-orange-500/50 bg-gradient-to-r from-orange-500/5 to-amber-500/5'}`}>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${isShiftActive ? 'bg-emerald-500/20' : 'bg-orange-500/20'}`}>
                  {isShiftActive ? (
                    <Timer className="h-6 w-6 text-emerald-600 animate-pulse" />
                  ) : (
                    <Activity className="h-6 w-6 text-orange-600" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold">
                      {isShiftActive ? "Shift Active" : "No Active Shift"}
                    </h3>
                    <Badge variant={isShiftActive ? "default" : "secondary"} className={isShiftActive ? "bg-emerald-500" : ""}>
                      {isShiftActive ? "Clocked In" : "Clocked Out"}
                    </Badge>
                  </div>
                  {isShiftActive && activeShift ? (
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-sm text-muted-foreground">
                        Started at {format(new Date(activeShift.start_time), "h:mm a")}
                      </p>
                      <span className="text-2xl font-bold text-emerald-600 tabular-nums">
                        {calculateDuration(activeShift.start_time)}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Start your shift to begin tracking hours</p>
                  )}
                </div>
              </div>
              <Button 
                onClick={() => navigate("/shift-tracker")} 
                className={`gap-2 ${isShiftActive ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-orange-600 hover:bg-orange-700'}`}
              >
                <Clock className="h-4 w-4" />
                {isShiftActive ? "View Shift Details" : "Start Shift"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {isLoading ? (
            Array(4).fill(0).map((_, i) => (
              <Card key={i} className="border-border/50">
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-24 mb-4" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          ) : (
            stats.map((stat, index) => (
              <Card 
                key={stat.title} 
                className="border-border/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden relative"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${stat.bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
                <CardContent className="p-6 relative">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">{stat.title}</p>
                    <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                      <stat.icon className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-foreground animate-fade-in">{stat.value}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <Card className="border-border/50 shadow-sm lg:col-span-1">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500/10 to-purple-500/10 flex items-center justify-center">
                  <Activity className="h-4 w-4 text-indigo-600" />
                </div>
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                variant="outline" 
                className="w-full justify-between group hover:bg-primary/5 hover:border-primary/50 hover:shadow-md transition-all duration-300" 
                onClick={() => navigate("/patients")}
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500 group-hover:scale-110 transition-all duration-300">
                    <Users className="h-4 w-4 text-blue-600 group-hover:text-white transition-colors" />
                  </div>
                  <span>View Patients</span>
                </div>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </Button>
              
              <Button 
                variant="outline" 
                className="w-full justify-between group hover:bg-primary/5 hover:border-primary/50 hover:shadow-md transition-all duration-300" 
                onClick={() => navigate("/appointments")}
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500 group-hover:scale-110 transition-all duration-300">
                    <Calendar className="h-4 w-4 text-emerald-600 group-hover:text-white transition-colors" />
                  </div>
                  <span>View Appointments</span>
                </div>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </Button>

              <Button 
                variant="outline" 
                className="w-full justify-between group hover:bg-primary/5 hover:border-primary/50 hover:shadow-md transition-all duration-300" 
                onClick={() => navigate("/shift-tracker")}
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-violet-500/10 flex items-center justify-center group-hover:bg-violet-500 group-hover:scale-110 transition-all duration-300">
                    <Clock className="h-4 w-4 text-violet-600 group-hover:text-white transition-colors" />
                  </div>
                  <span>Shift Tracker</span>
                </div>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </Button>
            </CardContent>
          </Card>

          {/* Recent Vitals Records */}
          <Card className="border-border/50 shadow-sm lg:col-span-2">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-rose-500/10 to-pink-500/10 flex items-center justify-center">
                    <Heart className="h-4 w-4 text-rose-600" />
                  </div>
                  Recent Vitals Records
                </CardTitle>
                <Button variant="ghost" size="sm" className="text-primary" onClick={() => navigate("/patients")}>
                  View All
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentVitalsLoading ? (
                <div className="space-y-3">
                  {Array(4).fill(0).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-lg border border-border/50">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-32 mb-2" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentVitals && recentVitals.length > 0 ? (
                <div className="space-y-3">
                  {recentVitals.map((vital: any, index: number) => (
                    <div 
                      key={vital.id} 
                      className="flex items-center gap-4 p-3 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors animate-fade-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center text-white font-semibold text-sm">
                        {vital.patients?.full_name?.charAt(0) || "P"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">
                          {vital.patients?.full_name || "Unknown Patient"}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {vital.blood_pressure_systolic && vital.blood_pressure_diastolic && (
                            <Badge variant="outline" className="text-xs">
                              BP: {vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic}
                            </Badge>
                          )}
                          {vital.temperature && (
                            <Badge variant="outline" className="text-xs">
                              Temp: {vital.temperature}°C
                            </Badge>
                          )}
                          {vital.pulse && (
                            <Badge variant="outline" className="text-xs">
                              Pulse: {vital.pulse}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(vital.created_at), "MMM d, h:mm a")}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Heart className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No vitals recorded yet</p>
                  <Button variant="link" className="mt-2" onClick={() => navigate("/patients")}>
                    Record patient vitals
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

export default NurseDashboard;
