import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListAdminHostels, useApproveHostel, useRejectHostel } from "@workspace/api-client-react";
import { getListAdminHostelsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, XCircle, Building } from "lucide-react";

const statusConfig: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export default function AdminHostels() {
  const [statusFilter, setStatusFilter] = useState("pending");
  const queryClient = useQueryClient();
  const params = { status: statusFilter };
  const { data, isLoading } = useListAdminHostels(params, { query: { queryKey: getListAdminHostelsQueryKey(params) } });
  const approveHostel = useApproveHostel();
  const rejectHostel = useRejectHostel();
  const hostels = (data as any)?.data ?? [];

  const handleApprove = (hostelId: number) => {
    approveHostel.mutate({ hostelId } as any, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAdminHostelsQueryKey(params) })
    });
  };
  const handleReject = (hostelId: number) => {
    rejectHostel.mutate({ hostelId } as any, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAdminHostelsQueryKey(params) })
    });
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Hostel Approvals</h1>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40" data-testid="select-status-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded" />)}</div>
            ) : hostels.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Building className="h-12 w-12 mx-auto mb-3 opacity-40" />
                <p>No {statusFilter} hostels.</p>
              </div>
            ) : (
              <div className="divide-y">
                {hostels.map((h: any) => (
                  <div key={h.id} data-testid={`row-hostel-${h.id}`} className="p-4 flex items-center justify-between gap-4 hover:bg-muted/30 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{h.name}</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusConfig[h.status] ?? ""}`}>{h.status}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{h.city} · {h.gender} · ₹{h.minPrice}–₹{h.maxPrice}/mo</p>
                    </div>
                    {h.status === "pending" && (
                      <div className="flex gap-2 shrink-0">
                        <Button size="sm" data-testid={`button-approve-${h.id}`} onClick={() => handleApprove(h.id)} disabled={approveHostel.isPending}>
                          <CheckCircle className="h-4 w-4 mr-1" />Approve
                        </Button>
                        <Button size="sm" variant="outline" data-testid={`button-reject-${h.id}`} onClick={() => handleReject(h.id)} disabled={rejectHostel.isPending}>
                          <XCircle className="h-4 w-4 mr-1" />Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
