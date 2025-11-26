import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Clock, Play, Square } from "lucide-react";
import { format } from "date-fns";

const ShiftTracker = () => {
  const [activeShift, setActiveShift] = useState<any>(null);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchShifts();
  }, []);

  const fetchShifts = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch today's shifts
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from("nurse_shifts")
      .select("*")
      .eq("nurse_id", user.id)
      .gte("start_time", today)
      .order("start_time", { ascending: false });

    setShifts(data || []);
    
    // Check for active shift
    const active = data?.find((shift: any) => !shift.end_time);
    setActiveShift(active || null);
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
    const endTime = end ? new Date(end) : new Date();
    const diff = endTime.getTime() - startTime.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Shift Tracker</h1>
        <p className="text-muted-foreground mt-2">Track your working hours</p>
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
                  Started: {format(new Date(activeShift.start_time), "PPp")}
                </p>
                <p className="text-sm text-muted-foreground">
                  Duration: {calculateDuration(activeShift.start_time, null)}
                </p>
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
          <CardTitle>Today's Shifts</CardTitle>
        </CardHeader>
        <CardContent>
          {shifts.length === 0 ? (
            <p className="text-muted-foreground">No shifts recorded today</p>
          ) : (
            <div className="space-y-4">
              {shifts.map((shift) => (
                <div key={shift.id} className="flex justify-between items-center p-4 border border-border rounded-lg">
                  <div>
                    <p className="font-medium">
                      {format(new Date(shift.start_time), "p")} - {shift.end_time ? format(new Date(shift.end_time), "p") : "Ongoing"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Duration: {calculateDuration(shift.start_time, shift.end_time)}
                    </p>
                  </div>
                  {!shift.end_time && (
                    <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">Active</span>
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
