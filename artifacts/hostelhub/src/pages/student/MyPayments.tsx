import { StudentLayout } from "@/components/layout/StudentLayout";
import { useListPayments } from "@workspace/api-client-react";
import { getListPaymentsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IndianRupee } from "lucide-react";

const HOSTEL_ID = 1;
const statusConfig: Record<string, string> = {
  paid: "bg-green-100 text-green-800",
  pending: "bg-yellow-100 text-yellow-800",
  overdue: "bg-red-100 text-red-800",
};

export default function MyPayments() {
  const { data, isLoading } = useListPayments(
    { hostelId: HOSTEL_ID },
    { query: { queryKey: getListPaymentsQueryKey({ hostelId: HOSTEL_ID }) } }
  );
  const payments = (data as any)?.data ?? [];
  const totalCollected = (data as any)?.totalCollected ?? 0;
  const totalPending = (data as any)?.totalPending ?? 0;

  return (
    <StudentLayout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">My Rent & Payments</h1>
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Paid</CardTitle></CardHeader><CardContent><p data-testid="text-total-paid" className="text-2xl font-bold text-green-600">₹{totalCollected.toLocaleString()}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Due</CardTitle></CardHeader><CardContent><p data-testid="text-total-due" className="text-2xl font-bold text-red-600">₹{totalPending.toLocaleString()}</p></CardContent></Card>
        </div>
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-3">{[1,2,3].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}</div>
            ) : payments.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No payment history found.</div>
            ) : (
              <div className="divide-y">
                {payments.map((p: any) => (
                  <div key={p.id} data-testid={`row-payment-${p.id}`} className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">{p.month}</p>
                      <p className="text-sm text-muted-foreground">Due: {p.dueDate}{p.paidDate && ` · Paid: ${p.paidDate}`}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">₹{p.amount.toLocaleString()}</p>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusConfig[p.status] ?? statusConfig.pending}`}>{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
}
