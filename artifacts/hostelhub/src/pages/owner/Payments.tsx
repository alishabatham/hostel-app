import { useState } from "react";
import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { useListPayments, useRecordPayment } from "@workspace/api-client-react";
import { getListPaymentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { IndianRupee, TrendingUp, Clock, AlertCircle } from "lucide-react";

const HOSTEL_ID = 1;

const statusConfig: Record<string, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-green-100 text-green-800" },
  pending: { label: "Pending", className: "bg-yellow-100 text-yellow-800" },
  overdue: { label: "Overdue", className: "bg-red-100 text-red-800" },
};

export default function Payments() {
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [method, setMethod] = useState("cash");
  const [paidDate, setPaidDate] = useState(new Date().toISOString().split("T")[0]);
  const queryClient = useQueryClient();
  const { data, isLoading } = useListPayments(
    { hostelId: HOSTEL_ID },
    { query: { queryKey: getListPaymentsQueryKey({ hostelId: HOSTEL_ID }) } }
  );
  const recordPayment = useRecordPayment();

  const payments = (data as any)?.data ?? [];
  const totalCollected = (data as any)?.totalCollected ?? 0;
  const totalPending = (data as any)?.totalPending ?? 0;
  const overdue = payments.filter((p: any) => p.status === "overdue").length;

  const handleRecord = () => {
    if (!selectedPayment) return;
    recordPayment.mutate({ paymentId: selectedPayment.id, data: { method, paidDate } } as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey({ hostelId: HOSTEL_ID }) });
        setSelectedPayment(null);
      }
    });
  };

  return (
    <OwnerLayout>
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight">Rent & Payments</h1>

        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0"><CardTitle className="text-sm font-medium">Collected</CardTitle><TrendingUp className="h-4 w-4 text-green-600" /></CardHeader><CardContent><div data-testid="text-collected" className="text-2xl font-bold text-green-600">₹{totalCollected.toLocaleString()}</div></CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0"><CardTitle className="text-sm font-medium">Pending</CardTitle><Clock className="h-4 w-4 text-yellow-600" /></CardHeader><CardContent><div data-testid="text-pending" className="text-2xl font-bold text-yellow-600">₹{totalPending.toLocaleString()}</div></CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0"><CardTitle className="text-sm font-medium">Overdue</CardTitle><AlertCircle className="h-4 w-4 text-red-600" /></CardHeader><CardContent><div data-testid="text-overdue" className="text-2xl font-bold text-red-600">{overdue} payments</div></CardContent></Card>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}</div>
            ) : payments.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">No payments found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b bg-muted/40"><th className="text-left p-4 font-medium">Student</th><th className="text-left p-4 font-medium">Month</th><th className="text-left p-4 font-medium">Amount</th><th className="text-left p-4 font-medium">Due Date</th><th className="text-left p-4 font-medium">Status</th><th className="text-left p-4 font-medium">Action</th></tr></thead>
                  <tbody>
                    {payments.map((p: any) => {
                      const cfg = statusConfig[p.status] ?? statusConfig.pending;
                      return (
                        <tr key={p.id} data-testid={`row-payment-${p.id}`} className="border-b hover:bg-muted/30 transition-colors">
                          <td className="p-4 font-medium">{p.studentName ?? "—"}</td>
                          <td className="p-4">{p.month}</td>
                          <td className="p-4">₹{p.amount.toLocaleString()}</td>
                          <td className="p-4">{p.dueDate}</td>
                          <td className="p-4"><span className={`px-2 py-1 rounded text-xs font-medium ${cfg.className}`}>{cfg.label}</span></td>
                          <td className="p-4">
                            {p.status !== "paid" && (
                              <Button size="sm" variant="outline" data-testid={`button-record-${p.id}`} onClick={() => setSelectedPayment(p)}>
                                Record Payment
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={!!selectedPayment} onOpenChange={() => setSelectedPayment(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Record Payment — {selectedPayment?.studentName}</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <span className="text-sm text-muted-foreground">Amount Due</span>
                <span className="font-semibold">₹{selectedPayment?.amount?.toLocaleString()}</span>
              </div>
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger data-testid="select-method"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Paid Date</Label>
                <Input data-testid="input-paid-date" type="date" value={paidDate} onChange={e => setPaidDate(e.target.value)} />
              </div>
              <Button className="w-full" data-testid="button-confirm-payment" onClick={handleRecord} disabled={recordPayment.isPending}>
                {recordPayment.isPending ? "Recording..." : "Confirm Payment"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </OwnerLayout>
  );
}
