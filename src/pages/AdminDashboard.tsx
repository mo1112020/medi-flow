import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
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
  FileText,
  RefreshCw,
  PieChart,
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
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const isAdmin = localStorage.getItem("isAdmin");
    if (!isAdmin) {
      navigate("/admin");
      return;
    }
    fetchData();
  }, [navigate]);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const adminToken = localStorage.getItem("adminToken");
      
      // Fetch admin data from edge function (includes doctors)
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
      const adminToken = localStorage.getItem("adminToken");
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
      const adminToken = localStorage.getItem("adminToken");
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
    localStorage.removeItem("adminToken");
    localStorage.removeItem("isAdmin");
    navigate("/admin");
  };

  const pendingUsers = users.filter((u) => u.status === "pending");
  const approvedUsers = users.filter((u) => u.status === "approved");
  const rejectedUsers = users.filter((u) => u.status === "rejected");

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "doctor":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "nurse":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "receptionist":
        return "bg-purple-500/10 text-purple-500 border-purple-500/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20"><AlertCircle className="w-3 h-3 mr-1" />Pending</Badge>;
      case "approved":
        return <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case "rejected":
        return <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return null;
    }
  };

  const isUserOnShift = (userId: string) => {
    return shifts.some((s) => s.staff_id === userId && !s.end_time);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Header */}
      <header className="bg-card border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Admin Dashboard</h1>
              <p className="text-xs text-muted-foreground">MediFlow Control Center</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" onClick={handleLogout} size="sm">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-blue-500/10 to-transparent border-blue-500/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Patients</p>
                  <p className="text-2xl font-bold">{stats.totalPatients}</p>
                </div>
                <Users className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-purple-500/10 to-transparent border-purple-500/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Staff</p>
                  <p className="text-2xl font-bold">{stats.totalStaff}</p>
                </div>
                <Users className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-green-500/10 to-transparent border-green-500/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Shifts</p>
                  <p className="text-2xl font-bold">{stats.activeShifts}</p>
                </div>
                <Activity className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-orange-500/10 to-transparent border-orange-500/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Approvals</p>
                  <p className="text-2xl font-bold">{stats.pendingApprovals}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Stats & Today's Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* System Overview */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                System Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-2 rounded-lg bg-blue-500/10">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span className="text-sm">Patients</span>
                </div>
                <span className="font-bold text-blue-600">{stats.totalPatients}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-green-500/10">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-green-500" />
                  <span className="text-sm">Today's Appointments</span>
                </div>
                <span className="font-bold text-green-600">{appointmentStats.total}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-purple-500/10">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-purple-500" />
                  <span className="text-sm">Staff Members</span>
                </div>
                <span className="font-bold text-purple-600">{stats.totalStaff}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-orange-500/10">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-orange-500" />
                  <span className="text-sm">Active Shifts Now</span>
                </div>
                <span className="font-bold text-orange-600">{stats.activeShifts}</span>
              </div>
            </CardContent>
          </Card>

          {/* Today's Appointments */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CalendarDays className="w-4 h-4" />
                Today's Appointments
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-center">
                <p className="text-3xl font-bold">{appointmentStats.total}</p>
                <p className="text-xs text-muted-foreground">Total Appointments</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Pending</span>
                  <span className="font-medium text-yellow-600">{appointmentStats.pending}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Confirmed</span>
                  <span className="font-medium text-blue-600">{appointmentStats.confirmed}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Completed</span>
                  <span className="font-medium text-green-600">{appointmentStats.completed}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Cancelled</span>
                  <span className="font-medium text-red-600">{appointmentStats.cancelled}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Staff Breakdown */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <PieChart className="w-4 h-4" />
                Staff Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="flex items-center gap-2">
                      <Stethoscope className="w-3 h-3 text-blue-500" />
                      Doctors
                    </span>
                    <span className="font-medium">{stats.totalDoctors}</span>
                  </div>
                  <Progress value={stats.totalStaff > 0 ? (stats.totalDoctors / stats.totalStaff) * 100 : 0} className="h-2" />
                </div>
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="flex items-center gap-2">
                      <UserCheck className="w-3 h-3 text-green-500" />
                      Nurses
                    </span>
                    <span className="font-medium">{stats.totalNurses}</span>
                  </div>
                  <Progress value={stats.totalStaff > 0 ? (stats.totalNurses / stats.totalStaff) * 100 : 0} className="h-2" />
                </div>
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="flex items-center gap-2">
                      <Users className="w-3 h-3 text-purple-500" />
                      Receptionists
                    </span>
                    <span className="font-medium">{stats.totalReceptionists}</span>
                  </div>
                  <Progress value={stats.totalStaff > 0 ? (stats.totalReceptionists / stats.totalStaff) * 100 : 0} className="h-2" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Patients */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              Recent Patient Registrations
            </CardTitle>
            <CardDescription>Latest patients added to the system</CardDescription>
          </CardHeader>
          <CardContent>
            {recentPatients.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No recent patients</p>
            ) : (
              <div className="space-y-2">
                {recentPatients.map((patient) => (
                  <div key={patient.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-medium">{patient.full_name?.charAt(0) || "?"}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium">{patient.full_name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{patient.gender}</p>
                      </div>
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


        {/* Main Content */}
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
            <TabsTrigger value="pending" className="gap-2">
              <AlertCircle className="w-4 h-4" />
              Pending ({pendingUsers.length})
            </TabsTrigger>
            <TabsTrigger value="doctors" className="gap-2">
              <Stethoscope className="w-4 h-4" />
              Doctors
            </TabsTrigger>
            <TabsTrigger value="nurses" className="gap-2">
              <UserCheck className="w-4 h-4" />
              Nurses
            </TabsTrigger>
            <TabsTrigger value="receptionists" className="gap-2">
              <Users className="w-4 h-4" />
              Receptionists
            </TabsTrigger>
            <TabsTrigger value="shifts" className="gap-2">
              <Clock className="w-4 h-4" />
              Shifts
            </TabsTrigger>
          </TabsList>

          {/* Pending Approvals */}
          <TabsContent value="pending" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-orange-500" />
                  Pending Approvals
                </CardTitle>
                <CardDescription>Review and approve new staff registrations</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingUsers.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <UserCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No pending approvals</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingUsers.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-sm font-medium">
                              {user.profiles?.full_name?.charAt(0) || "?"}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">{user.profiles?.full_name || "Unknown"}</p>
                            <p className="text-sm text-muted-foreground">{user.profiles?.email}</p>
                          </div>
                          <Badge variant="outline" className={getRoleBadgeColor(user.role)}>
                            {user.role}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleApprove(user.user_id)}
                            className="bg-green-500 hover:bg-green-600"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleReject(user.user_id)}
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Doctors */}
          <TabsContent value="doctors" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-blue-500" />
                  Doctors ({doctors.length})
                </CardTitle>
                <CardDescription>All registered doctors in the clinic</CardDescription>
              </CardHeader>
              <CardContent>
                {doctors.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Stethoscope className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No doctors registered</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {doctors.map((doctor) => (
                      <div
                        key={doctor.id}
                        className="flex items-center justify-between p-4 rounded-lg border bg-card"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">
                              {doctor.full_name?.charAt(0) || "?"}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">Dr. {doctor.full_name}</p>
                            <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
                            {doctor.email && (
                              <p className="text-xs text-muted-foreground">{doctor.email}</p>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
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
          <TabsContent value="nurses" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-green-500" />
                  Nurses ({nurses.length})
                </CardTitle>
                <CardDescription>All registered nurses</CardDescription>
              </CardHeader>
              <CardContent>
                {nurses.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <UserCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No nurses registered</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {nurses.map((nurse) => (
                      <div
                        key={nurse.id}
                        className="flex items-center justify-between p-4 rounded-lg border bg-card"
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-green-600">
                                {nurse.full_name?.charAt(0) || "?"}
                              </span>
                            </div>
                            {isUserOnShift(nurse.user_id) && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{nurse.full_name}</p>
                              {isUserOnShift(nurse.user_id) && (
                                <Badge variant="outline" className="bg-green-500/10 text-green-600 text-xs">
                                  <Activity className="w-3 h-3 mr-1" />
                                  On Shift
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{nurse.email}</p>
                            {nurse.specialization && (
                              <p className="text-xs text-muted-foreground">{nurse.specialization}</p>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                          Nurse
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Receptionists */}
          <TabsContent value="receptionists" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-500" />
                  Receptionists ({receptionists.length})
                </CardTitle>
                <CardDescription>All registered receptionists</CardDescription>
              </CardHeader>
              <CardContent>
                {receptionists.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No receptionists registered</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {receptionists.map((receptionist) => (
                      <div
                        key={receptionist.id}
                        className="flex items-center justify-between p-4 rounded-lg border bg-card"
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-purple-600">
                                {receptionist.full_name?.charAt(0) || "?"}
                              </span>
                            </div>
                            {isUserOnShift(receptionist.user_id) && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{receptionist.full_name}</p>
                              {isUserOnShift(receptionist.user_id) && (
                                <Badge variant="outline" className="bg-green-500/10 text-green-600 text-xs">
                                  <Activity className="w-3 h-3 mr-1" />
                                  On Shift
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{receptionist.email}</p>
                            {receptionist.desk_location && (
                              <p className="text-xs text-muted-foreground">Desk: {receptionist.desk_location}</p>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className="bg-purple-500/10 text-purple-500 border-purple-500/20">
                          Receptionist
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Shifts */}
          <TabsContent value="shifts" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-500" />
                  Today's Shifts
                </CardTitle>
                <CardDescription>Monitor staff working hours</CardDescription>
              </CardHeader>
              <CardContent>
                {shifts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No shifts recorded today</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {shifts.map((shift) => {
                      const user = users.find((u) => u.user_id === shift.staff_id);
                      const startTime = new Date(shift.start_time);
                      const endTime = shift.end_time ? new Date(shift.end_time) : null;
                      const isActive = !shift.end_time;

                      return (
                        <div
                          key={shift.id}
                          className={`flex items-center justify-between p-4 rounded-lg border ${
                            isActive ? "bg-green-500/5 border-green-500/20" : "bg-card"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className="relative">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-medium">
                                  {user?.profiles?.full_name?.charAt(0) || "?"}
                                </span>
                              </div>
                              {isActive && (
                                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full animate-pulse" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium">{user?.profiles?.full_name || "Unknown"}</p>
                                <Badge variant="outline" className={getRoleBadgeColor(shift.role)}>
                                  {shift.role}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                Started: {startTime.toLocaleTimeString()}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            {isActive ? (
                              <Badge className="bg-green-500">
                                <Activity className="w-3 h-3 mr-1" />
                                Working
                              </Badge>
                            ) : (
                              <div>
                                <p className="text-sm font-medium">
                                  Ended: {endTime?.toLocaleTimeString()}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Duration:{" "}
                                  {endTime
                                    ? `${Math.round((endTime.getTime() - startTime.getTime()) / 60000)} min`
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
      </main>
    </div>
  );
};

export default AdminDashboard;
