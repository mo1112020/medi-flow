import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import SessionTimeoutWarning from "@/components/SessionTimeoutWarning";
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Activity,
  Calendar,
  Stethoscope,
  Shield,
  LogOut,
  CheckCircle,
  XCircle,
  AlertCircle,
  TrendingUp,
  UserPlus,
  CalendarDays,
  RefreshCw,
  Heart,
  User,
  Mail,
  Phone,
  MapPin,
  Timer,
  Zap,
  ArrowUpRight,
  BarChart3,
  Building2,
  CircleDot,
  Briefcase,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface UserRole {
  id: string;
  user_id: string;
  role: string;
  status: string;
  created_at: string;
  approved_at: string | null;
  profiles: {
    id: string;
    full_name: string;
    email: string;
    is_online: boolean;
    last_active_at: string | null;
  } | null;
}

interface Shift {
  id: string;
  staff_id: string;
  role: string;
  start_time: string;
  end_time: string | null;
}

interface Doctor {
  id: string;
  full_name: string;
  specialty: string;
  email: string | null;
  contact: string | null;
  user_id: string | null;
}

interface Nurse {
  id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  specialization: string | null;
}

interface Receptionist {
  id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  desk_location: string | null;
}

interface Stats {
  totalPatients: number;
  totalDoctors: number;
  totalNurses: number;
  totalReceptionists: number;
  todayAppointments: number;
  pendingApprovals: number;
  totalStaff: number;
  activeShifts: number;
}

interface RecentPatient {
  id: string;
  full_name: string;
  created_at: string;
  gender: string;
}

interface AppointmentStats {
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  total: number;
}

const AdminDashboard = () => {
  const [users, setUsers] = useState<UserRole[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [nurses, setNurses] = useState<Nurse[]>([]);
  const [receptionists, setReceptionists] = useState<Receptionist[]>([]);
  const [recentPatients, setRecentPatients] = useState<RecentPatient[]>([]);
  const [appointmentStats, setAppointmentStats] = useState<AppointmentStats>({
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    total: 0,
  });
  const [stats, setStats] = useState<Stats>({
    totalPatients: 0,
    totalDoctors: 0,
    totalNurses: 0,
    totalReceptionists: 0,
    todayAppointments: 0,
    pendingApprovals: 0,
    totalStaff: 0,
    activeShifts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const isAdmin = sessionStorage.getItem("isAdmin");
    if (!isAdmin) {
      navigate("/admin");
      return;
    }
    fetchData();
  }, [navigate]);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const adminToken = sessionStorage.getItem("adminToken");
      
      const { data, error } = await supabase.functions.invoke("admin-get-users", {
        body: { adminToken },
      });

      if (error) throw error;

      setUsers(data.users || []);
      setShifts(data.shifts || []);
      setStats(data.stats);
      setDoctors(data.doctors || []);
      setNurses(data.nurses || []);
      setReceptionists(data.receptionists || []);
      setRecentPatients(data.recentPatients || []);
      setAppointmentStats(data.appointmentStats || {
        pending: 0,
        confirmed: 0,
        completed: 0,
        cancelled: 0,
        total: 0,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchData(true);
  };

  const handleApprove = async (userId: string) => {
    try {
      const adminToken = sessionStorage.getItem("adminToken");
      const { error } = await supabase.functions.invoke("admin-approve-user", {
        body: { userId, action: "approve", adminToken },
      });

      if (error) throw error;

      toast({
        title: "User Approved",
        description: "The user can now access the system",
      });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleReject = async (userId: string) => {
    try {
      const adminToken = sessionStorage.getItem("adminToken");
      const { error } = await supabase.functions.invoke("admin-approve-user", {
        body: { userId, action: "reject", adminToken },
      });

      if (error) throw error;

      toast({
        title: "User Rejected",
        description: "The user has been rejected",
      });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("isAdmin");
    navigate("/admin?loggedOut=true");
  };

  const pendingUsers = users.filter((u) => u.status === "pending");
  const approvedUsers = users.filter((u) => u.status === "approved");

  const getRoleConfig = (role: string) => {
    switch (role) {
      case "doctor":
        return { 
          color: "text-blue-600", 
          bg: "bg-blue-500/10", 
          border: "border-blue-500/20",
          icon: Stethoscope,
          gradient: "from-blue-500/20 to-blue-600/10"
        };
      case "nurse":
        return { 
          color: "text-emerald-600", 
          bg: "bg-emerald-500/10", 
          border: "border-emerald-500/20",
          icon: Heart,
          gradient: "from-emerald-500/20 to-emerald-600/10"
        };
      case "receptionist":
        return { 
          color: "text-violet-600", 
          bg: "bg-violet-500/10", 
          border: "border-violet-500/20",
          icon: User,
          gradient: "from-violet-500/20 to-violet-600/10"
        };
      default:
        return { 
          color: "text-muted-foreground", 
          bg: "bg-muted", 
          border: "border-border",
          icon: User,
          gradient: "from-muted to-muted"
        };
    }
  };

  const isUserOnShift = (userId: string) => {
    return shifts.some((s) => s.staff_id === userId && !s.end_time);
  };

  const getShiftDuration = (startTime: string) => {
    const start = new Date(startTime);
    const now = new Date();
    const diffMs = now.getTime() - start.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-white/60">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Header */}
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/80 rounded-xl flex items-center justify-center shadow-lg shadow-primary/25">
                <Shield className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-bold text-xl">Admin Control Center</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CircleDot className="w-3 h-3 text-green-500 animate-pulse" />
                  <span>System Online</span>
                  <span className="text-border">•</span>
                  <span>{currentTime.toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRefresh}
                disabled={refreshing}
                className="gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="ghost" onClick={handleLogout} size="sm" className="gap-2 text-muted-foreground hover:text-destructive">
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 space-y-8">
        {/* Pending Approvals Alert */}
        {pendingUsers.length > 0 && (
          <Card className="border-amber-500/50 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-amber-800 dark:text-amber-400">
                      {pendingUsers.length} Pending Approval{pendingUsers.length > 1 ? 's' : ''}
                    </p>
                    <p className="text-sm text-amber-700/80 dark:text-amber-500/80">
                      New staff registrations require your review
                    </p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="border-amber-500/50 text-amber-700 hover:bg-amber-500/10"
                  onClick={() => document.getElementById('pending-tab')?.click()}
                >
                  Review Now
                  <ArrowUpRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none" />
            <CardContent className="p-6 relative">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Total Patients</p>
                  <p className="text-3xl font-bold tracking-tight">{stats.totalPatients}</p>
                  <div className="flex items-center gap-1 text-xs text-emerald-600">
                    <TrendingUp className="w-3 h-3" />
                    <span>Active records</span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-transparent pointer-events-none" />
            <CardContent className="p-6 relative">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Total Staff</p>
                  <p className="text-3xl font-bold tracking-tight">{stats.totalStaff}</p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-blue-600">{stats.totalDoctors} Doctors</span>
                    <span className="text-border">•</span>
                    <span className="text-emerald-600">{stats.totalNurses} Nurses</span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-violet-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Briefcase className="w-6 h-6 text-violet-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent pointer-events-none" />
            <CardContent className="p-6 relative">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Active Shifts</p>
                  <p className="text-3xl font-bold tracking-tight">{stats.activeShifts}</p>
                  <div className="flex items-center gap-1 text-xs text-emerald-600">
                    <Zap className="w-3 h-3" />
                    <span>Currently working</span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Activity className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent pointer-events-none" />
            <CardContent className="p-6 relative">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Today's Appointments</p>
                  <p className="text-3xl font-bold tracking-tight">{appointmentStats.total}</p>
                  <div className="flex items-center gap-1 text-xs text-orange-600">
                    <CalendarDays className="w-3 h-3" />
                    <span>{appointmentStats.completed} completed</span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Calendar className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Stats Overview */}
          <div className="space-y-6">
            {/* Appointment Breakdown */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Appointment Overview</CardTitle>
                    <CardDescription>Today's schedule breakdown</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <p className="text-2xl font-bold text-amber-600">{appointmentStats.pending}</p>
                    <p className="text-xs text-amber-700/80">Pending</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <p className="text-2xl font-bold text-blue-600">{appointmentStats.confirmed}</p>
                    <p className="text-xs text-blue-700/80">Confirmed</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-2xl font-bold text-emerald-600">{appointmentStats.completed}</p>
                    <p className="text-xs text-emerald-700/80">Completed</p>
                  </div>
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                    <p className="text-2xl font-bold text-red-600">{appointmentStats.cancelled}</p>
                    <p className="text-xs text-red-700/80">Cancelled</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Staff Breakdown */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-violet-500/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-violet-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Staff Distribution</CardTitle>
                    <CardDescription>By role breakdown</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium">Doctors</span>
                      </div>
                      <span className="text-sm font-bold text-blue-600">{stats.totalDoctors}</span>
                    </div>
                    <Progress 
                      value={stats.totalStaff > 0 ? (stats.totalDoctors / stats.totalStaff) * 100 : 0} 
                      className="h-2 bg-blue-100 dark:bg-blue-950"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Heart className="w-4 h-4 text-emerald-600" />
                        <span className="text-sm font-medium">Nurses</span>
                      </div>
                      <span className="text-sm font-bold text-emerald-600">{stats.totalNurses}</span>
                    </div>
                    <Progress 
                      value={stats.totalStaff > 0 ? (stats.totalNurses / stats.totalStaff) * 100 : 0} 
                      className="h-2 bg-emerald-100 dark:bg-emerald-950"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-violet-600" />
                        <span className="text-sm font-medium">Receptionists</span>
                      </div>
                      <span className="text-sm font-bold text-violet-600">{stats.totalReceptionists}</span>
                    </div>
                    <Progress 
                      value={stats.totalStaff > 0 ? (stats.totalReceptionists / stats.totalStaff) * 100 : 0} 
                      className="h-2 bg-violet-100 dark:bg-violet-950"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Patients */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/10 flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Recent Registrations</CardTitle>
                    <CardDescription>Latest patient records</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {recentPatients.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No recent patients</p>
                ) : (
                  <div className="space-y-3">
                    {recentPatients.slice(0, 5).map((patient) => (
                      <div key={patient.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                        <Avatar className="w-9 h-9">
                          <AvatarFallback className={patient.gender === 'male' ? 'bg-blue-500/10 text-blue-600' : 'bg-pink-500/10 text-pink-600'}>
                            {patient.full_name?.charAt(0) || "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{patient.full_name}</p>
                          <p className="text-xs text-muted-foreground capitalize">{patient.gender}</p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(patient.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Tabs Content */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="pending" className="space-y-6">
              <TabsList className="grid w-full grid-cols-5 bg-muted/50 p-1 h-auto">
                <TabsTrigger 
                  id="pending-tab"
                  value="pending" 
                  className="flex items-center gap-2 py-2.5 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-sm"
                >
                  <AlertCircle className="w-4 h-4" />
                  <span className="hidden sm:inline">Pending</span>
                  {pendingUsers.length > 0 && (
                    <Badge variant="secondary" className="ml-1 bg-amber-500/20 text-amber-700 text-xs px-1.5">
                      {pendingUsers.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger 
                  value="doctors" 
                  className="flex items-center gap-2 py-2.5 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-sm"
                >
                  <Stethoscope className="w-4 h-4" />
                  <span className="hidden sm:inline">Doctors</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="nurses" 
                  className="flex items-center gap-2 py-2.5 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-sm"
                >
                  <Heart className="w-4 h-4" />
                  <span className="hidden sm:inline">Nurses</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="receptionists" 
                  className="flex items-center gap-2 py-2.5 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-sm"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">Reception</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="shifts" 
                  className="flex items-center gap-2 py-2.5 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:shadow-sm"
                >
                  <Clock className="w-4 h-4" />
                  <span className="hidden sm:inline">Shifts</span>
                </TabsTrigger>
              </TabsList>

              {/* Pending Approvals */}
              <TabsContent value="pending" className="space-y-4 mt-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                        <AlertCircle className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <CardTitle>Pending Approvals</CardTitle>
                        <CardDescription>Review and approve new staff registrations</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {pendingUsers.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                          <CheckCircle className="w-8 h-8 text-emerald-600" />
                        </div>
                        <p className="font-medium text-emerald-700 dark:text-emerald-400">All caught up!</p>
                        <p className="text-sm text-muted-foreground mt-1">No pending approvals at this time</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {pendingUsers.map((user) => {
                          const roleConfig = getRoleConfig(user.role);
                          const RoleIcon = roleConfig.icon;
                          return (
                            <div
                              key={user.id}
                              className={`p-4 rounded-xl border-2 border-dashed bg-gradient-to-r ${roleConfig.gradient} hover:border-solid transition-all`}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-4">
                                  <Avatar className="w-12 h-12 border-2 border-background shadow-sm">
                                    <AvatarFallback className={`${roleConfig.bg} ${roleConfig.color}`}>
                                      {user.profiles?.full_name?.charAt(0) || "?"}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <p className="font-semibold">{user.profiles?.full_name || "Unknown"}</p>
                                      <Badge className={`${roleConfig.bg} ${roleConfig.color} ${roleConfig.border} border`}>
                                        <RoleIcon className="w-3 h-3 mr-1" />
                                        {user.role}
                                      </Badge>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                      <Mail className="w-3.5 h-3.5" />
                                      <span>{user.profiles?.email}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                      <Clock className="w-3 h-3" />
                                      <span>Requested {new Date(user.created_at).toLocaleDateString()}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() => handleApprove(user.user_id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 shadow-sm"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleReject(user.user_id)}
                                    className="border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    Reject
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Doctors */}
              <TabsContent value="doctors" className="space-y-4 mt-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                          <Stethoscope className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <CardTitle>Doctors</CardTitle>
                          <CardDescription>{doctors.length} registered doctors</CardDescription>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {doctors.length === 0 ? (
                      <div className="text-center py-12">
                        <Stethoscope className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                        <p className="text-muted-foreground">No doctors registered</p>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {doctors.map((doctor) => (
                          <div
                            key={doctor.id}
                            className="flex items-center justify-between p-4 rounded-xl border bg-gradient-to-r from-blue-500/5 to-transparent hover:shadow-md transition-all"
                          >
                            <div className="flex items-center gap-4">
                              <Avatar className="w-12 h-12 border-2 border-blue-200">
                                <AvatarFallback className="bg-blue-500/10 text-blue-600 font-semibold">
                                  {doctor.full_name?.charAt(0) || "?"}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-semibold">Dr. {doctor.full_name}</p>
                                <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                  <span className="flex items-center gap-1">
                                    <Briefcase className="w-3.5 h-3.5" />
                                    {doctor.specialty}
                                  </span>
                                  {doctor.email && (
                                    <span className="flex items-center gap-1">
                                      <Mail className="w-3.5 h-3.5" />
                                      {doctor.email}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                              <Stethoscope className="w-3 h-3 mr-1" />
                              Doctor
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Nurses */}
              <TabsContent value="nurses" className="space-y-4 mt-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                        <Heart className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <CardTitle>Nurses</CardTitle>
                        <CardDescription>{nurses.length} registered nurses</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {nurses.length === 0 ? (
                      <div className="text-center py-12">
                        <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                        <p className="text-muted-foreground">No nurses registered</p>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {nurses.map((nurse) => {
                          const onShift = isUserOnShift(nurse.user_id);
                          return (
                            <div
                              key={nurse.id}
                              className={`flex items-center justify-between p-4 rounded-xl border transition-all hover:shadow-md ${
                                onShift ? 'bg-gradient-to-r from-emerald-500/10 to-transparent border-emerald-500/30' : 'bg-gradient-to-r from-emerald-500/5 to-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-4">
                                <div className="relative">
                                  <Avatar className="w-12 h-12 border-2 border-emerald-200">
                                    <AvatarFallback className="bg-emerald-500/10 text-emerald-600 font-semibold">
                                      {nurse.full_name?.charAt(0) || "?"}
                                    </AvatarFallback>
                                  </Avatar>
                                  {onShift && (
                                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-2 border-background rounded-full animate-pulse" />
                                  )}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold">{nurse.full_name}</p>
                                    {onShift && (
                                      <Badge className="bg-emerald-500 text-white text-xs">
                                        <Activity className="w-3 h-3 mr-1" />
                                        On Shift
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                    {nurse.email && (
                                      <span className="flex items-center gap-1">
                                        <Mail className="w-3.5 h-3.5" />
                                        {nurse.email}
                                      </span>
                                    )}
                                    {nurse.specialization && (
                                      <span className="flex items-center gap-1">
                                        <Briefcase className="w-3.5 h-3.5" />
                                        {nurse.specialization}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                <Heart className="w-3 h-3 mr-1" />
                                Nurse
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Receptionists */}
              <TabsContent value="receptionists" className="space-y-4 mt-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-violet-500/20 flex items-center justify-center">
                        <User className="w-5 h-5 text-violet-600" />
                      </div>
                      <div>
                        <CardTitle>Receptionists</CardTitle>
                        <CardDescription>{receptionists.length} registered receptionists</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {receptionists.length === 0 ? (
                      <div className="text-center py-12">
                        <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                        <p className="text-muted-foreground">No receptionists registered</p>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {receptionists.map((receptionist) => {
                          const onShift = isUserOnShift(receptionist.user_id);
                          return (
                            <div
                              key={receptionist.id}
                              className={`flex items-center justify-between p-4 rounded-xl border transition-all hover:shadow-md ${
                                onShift ? 'bg-gradient-to-r from-violet-500/10 to-transparent border-violet-500/30' : 'bg-gradient-to-r from-violet-500/5 to-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-4">
                                <div className="relative">
                                  <Avatar className="w-12 h-12 border-2 border-violet-200">
                                    <AvatarFallback className="bg-violet-500/10 text-violet-600 font-semibold">
                                      {receptionist.full_name?.charAt(0) || "?"}
                                    </AvatarFallback>
                                  </Avatar>
                                  {onShift && (
                                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-2 border-background rounded-full animate-pulse" />
                                  )}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold">{receptionist.full_name}</p>
                                    {onShift && (
                                      <Badge className="bg-emerald-500 text-white text-xs">
                                        <Activity className="w-3 h-3 mr-1" />
                                        On Shift
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                    {receptionist.email && (
                                      <span className="flex items-center gap-1">
                                        <Mail className="w-3.5 h-3.5" />
                                        {receptionist.email}
                                      </span>
                                    )}
                                    {receptionist.desk_location && (
                                      <span className="flex items-center gap-1">
                                        <MapPin className="w-3.5 h-3.5" />
                                        {receptionist.desk_location}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <Badge className="bg-violet-500/10 text-violet-600 border-violet-500/20">
                                <User className="w-3 h-3 mr-1" />
                                Receptionist
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Shifts */}
              <TabsContent value="shifts" className="space-y-4 mt-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                        <Clock className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle>Today's Shifts</CardTitle>
                        <CardDescription>Monitor staff working hours in real-time</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {shifts.length === 0 ? (
                      <div className="text-center py-12">
                        <Clock className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                        <p className="text-muted-foreground">No shifts recorded today</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {shifts.map((shift) => {
                          const user = users.find((u) => u.user_id === shift.staff_id);
                          const startTime = new Date(shift.start_time);
                          const endTime = shift.end_time ? new Date(shift.end_time) : null;
                          const isActive = !shift.end_time;
                          const roleConfig = getRoleConfig(shift.role);
                          const RoleIcon = roleConfig.icon;

                          return (
                            <div
                              key={shift.id}
                              className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                                isActive 
                                  ? 'bg-gradient-to-r from-emerald-500/10 to-transparent border-emerald-500/30 shadow-sm' 
                                  : 'bg-muted/30'
                              }`}
                            >
                              <div className="flex items-center gap-4">
                                <div className="relative">
                                  <Avatar className="w-12 h-12 border-2 border-background shadow-sm">
                                    <AvatarFallback className={`${roleConfig.bg} ${roleConfig.color}`}>
                                      {user?.profiles?.full_name?.charAt(0) || "?"}
                                    </AvatarFallback>
                                  </Avatar>
                                  {isActive && (
                                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-2 border-background rounded-full animate-pulse" />
                                  )}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold">{user?.profiles?.full_name || "Unknown"}</p>
                                    <Badge className={`${roleConfig.bg} ${roleConfig.color} ${roleConfig.border} border text-xs`}>
                                      <RoleIcon className="w-3 h-3 mr-1" />
                                      {shift.role}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                    <span className="flex items-center gap-1">
                                      <Timer className="w-3.5 h-3.5" />
                                      Started: {startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                {isActive ? (
                                  <div className="space-y-1">
                                    <Badge className="bg-emerald-500 text-white shadow-sm">
                                      <Activity className="w-3 h-3 mr-1 animate-pulse" />
                                      Active
                                    </Badge>
                                    <p className="text-xs text-muted-foreground">
                                      Duration: {getShiftDuration(shift.start_time)}
                                    </p>
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    <p className="text-sm font-medium">
                                      Ended: {endTime?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      Duration:{" "}
                                      {endTime
                                        ? `${Math.floor((endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60))}h ${Math.floor(((endTime.getTime() - startTime.getTime()) % (1000 * 60 * 60)) / (1000 * 60))}m`
                                        : "-"}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>
      <SessionTimeoutWarning isAdmin />
    </div>
  );
};

export default AdminDashboard;
