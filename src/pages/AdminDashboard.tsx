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
} from "lucide-react";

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

interface Stats {
  totalPatients: number;
  totalDoctors: number;
  todayAppointments: number;
  pendingApprovals: number;
  totalStaff: number;
  activeShifts: number;
}

const AdminDashboard = () => {
  const [users, setUsers] = useState<UserRole[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalPatients: 0,
    totalDoctors: 0,
    todayAppointments: 0,
    pendingApprovals: 0,
    totalStaff: 0,
    activeShifts: 0,
  });
  const [loading, setLoading] = useState(true);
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

  const fetchData = async () => {
    try {
      const adminToken = localStorage.getItem("adminToken");
      
      // Fetch admin data from edge function
      const { data, error } = await supabase.functions.invoke("admin-get-users", {
        body: { adminToken },
      });

      if (error) throw error;

      // Fetch doctors directly from database
      const { data: doctorsData, error: doctorsError } = await supabase
        .from("doctors")
        .select("id, full_name, specialty, email, contact, user_id")
        .order("full_name");
      
      if (doctorsError) throw doctorsError;

      setUsers(data.users || []);
      setShifts(data.shifts || []);
      setStats(data.stats);
      setDoctors(doctorsData || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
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
  const approvedNurses = approvedUsers.filter((u) => u.role === "nurse");
  const approvedReceptionists = approvedUsers.filter((u) => u.role === "receptionist");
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
          <Button variant="outline" onClick={handleLogout} size="sm">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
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
          <Card className="bg-gradient-to-br from-green-500/10 to-transparent border-green-500/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Doctors</p>
                  <p className="text-2xl font-bold">{stats.totalDoctors}</p>
                </div>
                <Stethoscope className="w-8 h-8 text-green-500" />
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
                  Nurses ({approvedNurses.length})
                </CardTitle>
                <CardDescription>All approved nurses</CardDescription>
              </CardHeader>
              <CardContent>
                {approvedNurses.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <UserCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No approved nurses</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {approvedNurses.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-4 rounded-lg border bg-card"
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-green-600">
                                {user.profiles?.full_name?.charAt(0) || "?"}
                              </span>
                            </div>
                            {(user.profiles?.is_online || isUserOnShift(user.user_id)) && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{user.profiles?.full_name || "Unknown"}</p>
                              {(user.profiles?.is_online || isUserOnShift(user.user_id)) && (
                                <Badge variant="outline" className="bg-green-500/10 text-green-600 text-xs">
                                  <Activity className="w-3 h-3 mr-1" />
                                  Online
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{user.profiles?.email}</p>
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
                  Receptionists ({approvedReceptionists.length})
                </CardTitle>
                <CardDescription>All approved receptionists</CardDescription>
              </CardHeader>
              <CardContent>
                {approvedReceptionists.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No approved receptionists</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {approvedReceptionists.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-4 rounded-lg border bg-card"
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-purple-600">
                                {user.profiles?.full_name?.charAt(0) || "?"}
                              </span>
                            </div>
                            {(user.profiles?.is_online || isUserOnShift(user.user_id)) && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{user.profiles?.full_name || "Unknown"}</p>
                              {(user.profiles?.is_online || isUserOnShift(user.user_id)) && (
                                <Badge variant="outline" className="bg-green-500/10 text-green-600 text-xs">
                                  <Activity className="w-3 h-3 mr-1" />
                                  Online
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{user.profiles?.email}</p>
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
