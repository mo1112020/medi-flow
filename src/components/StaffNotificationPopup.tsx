import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle, Bell } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface StaffRequest {
  id: string;
  from_user_id: string;
  to_role: string;
  request_type: string;
  priority: string;
  message: string;
  patient_id: string | null;
  status: string;
  created_at: string;
}

const StaffNotificationPopup = () => {
  const { role, isReceptionist, isNurse } = useUserRole();
  const queryClient = useQueryClient();
  const [showPopup, setShowPopup] = useState(false);
  const [latestRequest, setLatestRequest] = useState<StaffRequest | null>(null);

  // Get pending requests for current staff role
  const { data: pendingRequests } = useQuery({
    queryKey: ["staffPendingRequests", role],
    queryFn: async () => {
      if (!isReceptionist && !isNurse) return [];
      const targetRole = isReceptionist ? "receptionist" : "nurse";
      
      const { data, error } = await supabase
        .from("staff_requests")
        .select("*")
        .eq("to_role", targetRole)
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: isReceptionist || isNurse,
    refetchInterval: 10000, // Poll every 10 seconds
  });

  // Subscribe to realtime updates
  useEffect(() => {
    if (!isReceptionist && !isNurse) return;
    const targetRole = isReceptionist ? "receptionist" : "nurse";

    const channel = supabase
      .channel("staff-requests-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "staff_requests",
          filter: `to_role=eq.${targetRole}`,
        },
        (payload) => {
          const newRequest = payload.new as StaffRequest;
          setLatestRequest(newRequest);
          setShowPopup(true);
          
          // Play sound for urgent requests
          if (newRequest.priority === "urgent") {
            // Simple beep notification
            const audio = new Audio("data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU" + btoa(String.fromCharCode(...new Array(1000).fill(128).map((v, i) => v + 50 * Math.sin(i * 0.1)))));
            audio.play().catch(() => {});
          }
          
          queryClient.invalidateQueries({ queryKey: ["staffPendingRequests"] });
          toast.info(
            newRequest.priority === "urgent" 
              ? "🔴 URGENT request from doctor!" 
              : "New request from doctor",
            { duration: 5000 }
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isReceptionist, isNurse, queryClient]);

  // Acknowledge request
  const acknowledgeRequest = useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase
        .from("staff_requests")
        .update({ status: "acknowledged" })
        .eq("id", requestId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Request acknowledged");
      setShowPopup(false);
      setLatestRequest(null);
      queryClient.invalidateQueries({ queryKey: ["staffPendingRequests"] });
    },
    onError: () => {
      toast.error("Failed to acknowledge request");
    },
  });

  // Complete request
  const completeRequest = useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase
        .from("staff_requests")
        .update({ status: "completed" })
        .eq("id", requestId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Request marked as completed");
      queryClient.invalidateQueries({ queryKey: ["staffPendingRequests"] });
    },
    onError: () => {
      toast.error("Failed to complete request");
    },
  });

  if (!isReceptionist && !isNurse) return null;

  return (
    <>
      {/* Popup for new urgent/normal requests */}
      <Dialog open={showPopup} onOpenChange={setShowPopup}>
        <DialogContent className={latestRequest?.priority === "urgent" ? "border-red-500 border-2" : ""}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {latestRequest?.priority === "urgent" ? (
                <AlertCircle className="h-6 w-6 text-red-500" />
              ) : (
                <Bell className="h-6 w-6 text-blue-500" />
              )}
              {latestRequest?.priority === "urgent" ? "URGENT Request!" : "New Request"}
            </DialogTitle>
          </DialogHeader>
          {latestRequest && (
            <div className="space-y-4 py-4">
              <Badge variant={latestRequest.priority === "urgent" ? "destructive" : "secondary"}>
                {latestRequest.priority === "urgent" ? "🔴 URGENT" : "🟢 Normal"}
              </Badge>
              <p className="text-lg">{latestRequest.message}</p>
              <p className="text-sm text-muted-foreground">
                Received: {format(new Date(latestRequest.created_at), "h:mm a")}
              </p>
              <Button 
                onClick={() => acknowledgeRequest.mutate(latestRequest.id)}
                disabled={acknowledgeRequest.isPending}
                className="w-full"
              >
                Acknowledge Request
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Floating notification badge */}
      {pendingRequests && pendingRequests.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50">
          <Button 
            className="relative gap-2"
            onClick={() => {
              if (pendingRequests.length > 0) {
                setLatestRequest(pendingRequests[0]);
                setShowPopup(true);
              }
            }}
          >
            <Bell className="h-5 w-5" />
            Requests
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center">
              {pendingRequests.length}
            </span>
          </Button>
        </div>
      )}
    </>
  );
};

export default StaffNotificationPopup;
