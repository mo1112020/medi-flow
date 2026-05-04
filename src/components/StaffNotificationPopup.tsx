import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot, updateDoc, doc, orderBy, getDocs } from "firebase/firestore";
import { useUserRole } from "@/hooks/useUserRole";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Bell } from "lucide-react";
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
  created_at: any;
}

const StaffNotificationPopup = () => {
  const { role, isReceptionist, isNurse } = useUserRole();
  const queryClient = useQueryClient();
  const [showPopup, setShowPopup] = useState(false);
  const [latestRequest, setLatestRequest] = useState<StaffRequest | null>(null);

  const { data: pendingRequests } = useQuery({
    queryKey: ["staffPendingRequests", role],
    queryFn: async () => {
      if (!isReceptionist && !isNurse) return [];
      const targetRole = isReceptionist ? "receptionist" : "nurse";
      const q = query(
        collection(db, "staff_requests"),
        where("to_role", "==", targetRole),
        where("status", "==", "pending"),
        orderBy("created_at", "desc")
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as StaffRequest[];
    },
    enabled: isReceptionist || isNurse,
    refetchInterval: 10000,
  });

  useEffect(() => {
    if (!isReceptionist && !isNurse) return;
    const targetRole = isReceptionist ? "receptionist" : "nurse";
    const q = query(
      collection(db, "staff_requests"),
      where("to_role", "==", targetRole),
      where("status", "==", "pending")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const newRequest = { id: change.doc.id, ...change.doc.data() } as StaffRequest;
          setLatestRequest(newRequest);
          setShowPopup(true);
          toast.info(
            newRequest.priority === "urgent" ? "🔴 URGENT request from doctor!" : "New request from doctor",
            { duration: 5000 }
          );
          queryClient.invalidateQueries({ queryKey: ["staffPendingRequests"] });
        }
      });
    });
    return unsubscribe;
  }, [isReceptionist, isNurse, queryClient]);

  const acknowledgeRequest = useMutation({
    mutationFn: async (requestId: string) => {
      await updateDoc(doc(db, "staff_requests", requestId), { status: "acknowledged" });
    },
    onSuccess: () => {
      toast.success("Request acknowledged");
      setShowPopup(false);
      setLatestRequest(null);
      queryClient.invalidateQueries({ queryKey: ["staffPendingRequests"] });
    },
    onError: () => toast.error("Failed to acknowledge request"),
  });

  const completeRequest = useMutation({
    mutationFn: async (requestId: string) => {
      await updateDoc(doc(db, "staff_requests", requestId), { status: "completed" });
    },
    onSuccess: () => {
      toast.success("Request marked as completed");
      queryClient.invalidateQueries({ queryKey: ["staffPendingRequests"] });
    },
    onError: () => toast.error("Failed to complete request"),
  });

  if (!isReceptionist && !isNurse) return null;

  const formatCreatedAt = (created_at: any) => {
    if (!created_at) return "";
    const date = created_at?.toDate ? created_at.toDate() : new Date(created_at);
    return format(date, "h:mm a");
  };

  return (
    <>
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
                Received: {formatCreatedAt(latestRequest.created_at)}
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
