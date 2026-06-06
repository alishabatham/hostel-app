import { useState } from "react";
import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { useListComplaints, useAssignComplaint, useResolveComplaint } from "@workspace/api-client-react";
import { getListComplaintsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const HOSTEL_ID = 1;

const statusConfig: Record<string, string> = {
  open: "bg-red-100 text-red-800",
  in_progress: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-800",
  closed: "bg-muted text-muted-foreground",
};

export default function Complaints() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [assignTo, setAssignTo] = useState("");
  const queryClient = useQueryClient();
  const params = { hostelId: HOSTEL_ID, ...(statusFilter !== "all" ? { status: statusFilter } : {}) };
  const { data, isLoading } = useListComplaints(params, { query: { queryKey: getListComplaintsQueryKey(params) } });
  const assignComplaint = useAssignComplaint();
  const resolveComplaint = useResolveComplaint();

  const complaints = (data as any)?.data ?? [];

  const handleAssign = () => {
    if (!selectedComplaint || !assignTo) return;
    assignComplaint.mutate({ complaintId: selectedComplaint.id, data: { assignedTo: assignTo } } as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListComplaintsQueryKey(params) });
        setSelectedComplaint(null); setAssignTo("");
      }
    });
  };

  const handleResolve = (complaintId: number) => {
    resolveComplaint.mutate({ complaintId } as any, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListComplaintsQueryKey(params) })
    });
  };

  return (
    <OwnerLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Complaints</h1>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40" data-testid="select-status-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded" />)}</div>
            ) : complaints.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">No complaints found.</div>
            ) : (
              <div className="divide-y">
                {complaints.map((c: any) => (
                  <div key={c.id} data-testid={`row-complaint-${c.id}`} className="p-4 hover:bg-muted/30 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{c.studentName ?? "Unknown"}</span>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusConfig[c.status] ?? statusConfig.open}`}>{c.status.replace("_", " ")}</span>
                          <span className="text-xs text-muted-foreground capitalize">{c.category}</span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">{c.description}</p>
                        {c.assignedTo && <p className="text-xs text-muted-foreground mt-1">Assigned to: {c.assignedTo}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {c.status === "open" && (
                          <Button size="sm" variant="outline" data-testid={`button-assign-${c.id}`} onClick={() => setSelectedComplaint(c)}>
                            Assign
                          </Button>
                        )}
                        {(c.status === "open" || c.status === "in_progress") && (
                          <Button size="sm" data-testid={`button-resolve-${c.id}`} onClick={() => handleResolve(c.id)} disabled={resolveComplaint.isPending}>
                            Resolve
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={!!selectedComplaint} onOpenChange={() => setSelectedComplaint(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Assign Complaint</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <p className="text-sm text-muted-foreground">{selectedComplaint?.description}</p>
              <div className="space-y-2">
                <Label>Assign To</Label>
                <Input data-testid="input-assign-to" value={assignTo} onChange={e => setAssignTo(e.target.value)} placeholder="Staff name or department" />
              </div>
              <Button className="w-full" data-testid="button-confirm-assign" onClick={handleAssign} disabled={assignComplaint.isPending}>
                {assignComplaint.isPending ? "Assigning..." : "Assign"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </OwnerLayout>
  );
}
