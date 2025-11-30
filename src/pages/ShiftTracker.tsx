import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { Clock, Play, Square, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const ShiftTracker = () => {
  const [activeShift, setActiveShift] = useState<any>(null);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live timer for active shift
  useEffect(() => {
    if (activeShift) {
      const timer = setInterval(() => {
        setCurrentTime(new Date());
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [activeShift]);

  useEffect(() => {
    fetchShifts();
  }, [selectedDate]);

  const fetchShifts = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch shifts for selected date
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
      toast.success("Shift started");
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
      toast.success("Shift ended");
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
    return `${hours}h ${minutes}m ${seconds}s`;
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Shift Tracker</h1>
          <p className="text-muted-foreground mt-2">Track your working hours</p>
        </div>
        
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-[280px] justify-start text-left font-normal",
                !selectedDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current Shift</CardTitle>
          <CardDescription>Clock in and out of your shifts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {activeShift ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-lg">
                <Clock className="h-5 w-5 text-primary animate-pulse" />
                <span className="font-semibold">Shift in progress</span>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Started: {format(new Date(activeShift.start_time), "EEEE, MMMM d, yyyy 'at' p")}
                </p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold text-primary tabular-nums">
                    {calculateDuration(activeShift.start_time, null)}
                  </p>
                  <Clock className="h-5 w-5 text-primary animate-pulse" />
                </div>
              </div>
              <Button onClick={endShift} variant="destructive" className="gap-2">
                <Square className="h-4 w-4" />
                End Shift
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-muted-foreground">No active shift</p>
              <Button onClick={startShift} className="gap-2">
                <Play className="h-4 w-4" />
                Start Shift
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shifts for {format(selectedDate, "EEEE, MMMM d, yyyy")}</CardTitle>
        </CardHeader>
        <CardContent>
          {shifts.length === 0 ? (
            <p className="text-muted-foreground">No shifts recorded for this date</p>
          ) : (
            <div className="space-y-4">
              {shifts.map((shift) => (
                <div key={shift.id} className="flex justify-between items-center p-4 border border-border rounded-lg bg-card hover:bg-accent/5 transition-colors">
                  <div className="space-y-1">
                    <p className="font-medium">
                      {format(new Date(shift.start_time), "EEEE, p")} - {shift.end_time ? format(new Date(shift.end_time), "p") : "Ongoing"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Duration: {calculateDuration(shift.start_time, shift.end_time)}
                    </p>
                  </div>
                  {!shift.end_time && (
                    <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium animate-pulse">Active</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ShiftTracker;
