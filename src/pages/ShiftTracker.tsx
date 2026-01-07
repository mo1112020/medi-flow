import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { Clock, Play, Square, CalendarIcon, TrendingUp, ArrowLeft, Timer, CheckCircle2, Coffee, Sun, Moon, Sunrise, History } from "lucide-react";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";
import { cn } from "@/lib/utils";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

const ShiftTracker = () => {
  const navigate = useNavigate();
  const [activeShift, setActiveShift] = useState<any>(null);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [dailyHours, setDailyHours] = useState(0);
  const [weeklyHours, setWeeklyHours] = useState(0);
  const [monthlyHours, setMonthlyHours] = useState(0);
  const [totalShiftsThisMonth, setTotalShiftsThisMonth] = useState(0);

  const DAILY_TARGET = 8; // 8 hours daily target
  const WEEKLY_TARGET = 40; // 40 hours weekly target

  // Live timer for active shift
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchShifts();
  }, [selectedDate]);

  const calculateTotalHours = (shifts: any[]) => {
    return shifts.reduce((total, shift) => {
      if (!shift.start_time) return total;
      const startTime = new Date(shift.start_time);
      const endTime = shift.end_time ? new Date(shift.end_time) : currentTime;
      const hours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
      return total + hours;
    }, 0);
  };

  const fetchShifts = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch shifts for selected date (daily)
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const nextDay = format(new Date(selectedDate.getTime() + 24 * 60 * 60 * 1000), 'yyyy-MM-dd');
    
    const { data } = await supabase
      .from("nurse_shifts")
      .select("*")
      .eq("nurse_id", user.id)
      .gte("start_time", dateStr)
      .lt("start_time", nextDay)
      .order("start_time", { ascending: false });

    setShifts(data || []);
    setDailyHours(calculateTotalHours(data || []));
    
    // Fetch weekly shifts
    const weekStart = format(startOfWeek(selectedDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const nextWeekDay = format(new Date(endOfWeek(selectedDate, { weekStartsOn: 1 }).getTime() + 24 * 60 * 60 * 1000), 'yyyy-MM-dd');
    
    const { data: weeklyData } = await supabase
      .from("nurse_shifts")
      .select("*")
      .eq("nurse_id", user.id)
      .gte("start_time", weekStart)
      .lt("start_time", nextWeekDay);
    
    setWeeklyHours(calculateTotalHours(weeklyData || []));
    
    // Fetch monthly shifts
    const monthStart = format(startOfMonth(selectedDate), 'yyyy-MM-dd');
    const nextMonthDay = format(new Date(endOfMonth(selectedDate).getTime() + 24 * 60 * 60 * 1000), 'yyyy-MM-dd');
    
    const { data: monthlyData } = await supabase
      .from("nurse_shifts")
      .select("*")
      .eq("nurse_id", user.id)
      .gte("start_time", monthStart)
      .lt("start_time", nextMonthDay);
    
    setMonthlyHours(calculateTotalHours(monthlyData || []));
    setTotalShiftsThisMonth((monthlyData || []).filter(s => s.end_time).length);
    
    // Check for active shift (any ongoing shift, not just for selected date)
    const { data: activeData } = await supabase
      .from("nurse_shifts")
      .select("*")
      .eq("nurse_id", user.id)
      .is("end_time", null)
      .order("start_time", { ascending: false })
      .limit(1);
    
    setActiveShift(activeData?.[0] || null);
    setLoading(false);
  };

  const startShift = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from("nurse_shifts")
      .insert({
        nurse_id: user.id,
        start_time: new Date().toISOString(),
      });

    if (error) {
      toast.error("Failed to start shift");
    } else {
      toast.success("Shift started successfully! Have a great day!");
      fetchShifts();
    }
  };

  const endShift = async () => {
    if (!activeShift) return;

    const { error } = await supabase
      .from("nurse_shifts")
      .update({ end_time: new Date().toISOString() })
      .eq("id", activeShift.id);

    if (error) {
      toast.error("Failed to end shift");
    } else {
      toast.success("Shift ended! Great work today!");
      fetchShifts();
    }
  };

  const calculateDuration = (start: string, end: string | null) => {
    const startTime = new Date(start);
    const endTime = end ? new Date(end) : currentTime;
    const diff = endTime.getTime() - startTime.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    if (end) {
      return `${hours}h ${minutes}m`;
    }
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatHours = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.floor((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const getTimeOfDayIcon = (dateStr: string) => {
    const hour = new Date(dateStr).getHours();
    if (hour >= 5 && hour < 12) return <Sunrise className="h-4 w-4 text-amber-500" />;
    if (hour >= 12 && hour < 17) return <Sun className="h-4 w-4 text-yellow-500" />;
    if (hour >= 17 && hour < 21) return <Coffee className="h-4 w-4 text-orange-500" />;
    return <Moon className="h-4 w-4 text-indigo-500" />;
  };

  const dailyProgress = Math.min((dailyHours / DAILY_TARGET) * 100, 100);
  const weeklyProgress = Math.min((weeklyHours / WEEKLY_TARGET) * 100, 100);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-8 space-y-6">
          <Skeleton className="h-10 w-48" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array(3).fill(0).map((_, i) => (
              <Card key={i}><CardContent className="p-6"><Skeleton className="h-24 w-full" /></CardContent></Card>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/nurse-dashboard")}
              className="rounded-xl"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Timer className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Shift Tracker</h1>
              <p className="text-muted-foreground">Track and manage your working hours</p>
            </div>
          </div>
          
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-[280px] justify-start text-left font-normal rounded-xl border-2 hover:border-primary/50",
                  !selectedDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Current Shift Card */}
        <Card className={`border-2 overflow-hidden ${activeShift ? 'border-emerald-500/50' : 'border-border'}`}>
          <div className={`h-1 ${activeShift ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-muted'}`} />
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Current Shift
              </CardTitle>
              {activeShift && (
                <Badge className="bg-emerald-500 animate-pulse">Live</Badge>
              )}
            </div>
            <CardDescription>Clock in and out to track your working hours</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {activeShift ? (
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    {getTimeOfDayIcon(activeShift.start_time)}
                    <div>
                      <p className="text-sm text-muted-foreground">Started at</p>
                      <p className="font-medium">{format(new Date(activeShift.start_time), "EEEE, MMMM d 'at' h:mm a")}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-5xl font-bold text-emerald-600 tabular-nums tracking-tight">
                      {calculateDuration(activeShift.start_time, null)}
                    </div>
                    <div className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                  </div>
                </div>
                <Button 
                  onClick={endShift} 
                  variant="destructive" 
                  size="lg"
                  className="gap-2 rounded-xl h-14 px-8"
                >
                  <Square className="h-5 w-5" />
                  End Shift
                </Button>
              </div>
            ) : (
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 py-4">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center">
                    <Clock className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium text-lg">No active shift</p>
                    <p className="text-muted-foreground">Start your shift to begin tracking time</p>
                  </div>
                </div>
                <Button 
                  onClick={startShift} 
                  size="lg" 
                  className="gap-2 rounded-xl h-14 px-8 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
                >
                  <Play className="h-5 w-5" />
                  Start Shift
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Progress Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Sun className="h-4 w-4 text-amber-500" />
                Daily Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-end justify-between">
                <div className="text-3xl font-bold">{formatHours(dailyHours)}</div>
                <div className="text-sm text-muted-foreground">of {DAILY_TARGET}h target</div>
              </div>
              <Progress value={dailyProgress} className="h-3" />
              <p className="text-xs text-muted-foreground">
                {dailyProgress >= 100 ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Daily target reached!
                  </span>
                ) : (
                  `${formatHours(Math.max(DAILY_TARGET - dailyHours, 0))} remaining`
                )}
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-violet-500" />
                Weekly Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-end justify-between">
                <div className="text-3xl font-bold">{formatHours(weeklyHours)}</div>
                <div className="text-sm text-muted-foreground">of {WEEKLY_TARGET}h target</div>
              </div>
              <Progress value={weeklyProgress} className="h-3" />
              <p className="text-xs text-muted-foreground">
                {weeklyProgress >= 100 ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Weekly target reached!
                  </span>
                ) : (
                  `${formatHours(Math.max(WEEKLY_TARGET - weeklyHours, 0))} remaining`
                )}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-border/50 bg-gradient-to-br from-blue-500/5 to-cyan-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Today</p>
                  <p className="text-xl font-bold">{formatHours(dailyHours)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-gradient-to-br from-violet-500/5 to-purple-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-violet-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">This Week</p>
                  <p className="text-xl font-bold">{formatHours(weeklyHours)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-gradient-to-br from-emerald-500/5 to-teal-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                  <CalendarIcon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">This Month</p>
                  <p className="text-xl font-bold">{formatHours(monthlyHours)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-gradient-to-br from-amber-500/5 to-orange-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                  <History className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Shifts</p>
                  <p className="text-xl font-bold">{totalShiftsThisMonth}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Shifts List */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Shifts for {format(selectedDate, "EEEE, MMMM d, yyyy")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {shifts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p className="font-medium">No shifts recorded</p>
                <p className="text-sm">No shifts found for this date</p>
              </div>
            ) : (
              <div className="space-y-3">
                {shifts.map((shift, index) => (
                  <div 
                    key={shift.id} 
                    className={cn(
                      "flex items-center justify-between p-4 rounded-xl border transition-all animate-fade-in",
                      !shift.end_time 
                        ? "border-emerald-500/50 bg-emerald-500/5" 
                        : "border-border hover:bg-muted/30"
                    )}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "h-12 w-12 rounded-xl flex items-center justify-center",
                        !shift.end_time ? "bg-emerald-500/20" : "bg-muted"
                      )}>
                        {getTimeOfDayIcon(shift.start_time)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">
                            {format(new Date(shift.start_time), "h:mm a")} 
                            {" - "}
                            {shift.end_time ? format(new Date(shift.end_time), "h:mm a") : "Ongoing"}
                          </p>
                          {!shift.end_time && (
                            <Badge className="bg-emerald-500 text-xs">Active</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Duration: {calculateDuration(shift.start_time, shift.end_time)}
                        </p>
                      </div>
                    </div>
                    {shift.end_time && (
                      <div className="flex items-center gap-2 text-emerald-600">
                        <CheckCircle2 className="h-5 w-5" />
                        <span className="text-sm font-medium">Completed</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ShiftTracker;
