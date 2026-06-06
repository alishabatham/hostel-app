import { Link } from "wouter";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { useAuth } from "@/lib/AuthContext";
import { useListPayments, useListComplaints, useListLeads } from "@workspace/api-client-react";
import { getListPaymentsQueryKey, getListComplaintsQueryKey, getListLeadsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  IndianRupee,
  MessageSquare,
  CalendarDays,
  User,
  BedDouble,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";

const HOSTEL_ID = 1;

const complaintStatusColors: Record<string, string> = {
  open: "bg-red-100 text-red-700",
  in_progress: "bg-yellow-100 text-yellow-700",
  resolved: "bg-green-100 text-green-700",
  closed: "bg-muted text-muted-foreground",
};

const paymentStatusIcon: Record<string, JSX.Element> = {
  paid: <CheckCircle2 className="h-4 w-4 text-green-500" />,
  pending: <Clock className="h-4 w-4 text-yellow-500" />,
  overdue: <AlertCircle className="h-4 w-4 text-red-500" />,
};

export default function StudentDashboard() {
  const { user } = useAuth();

  const { data: payData, isLoading: payLoading } = useListPayments(
    { hostelId: HOSTEL_ID },
    { query: { queryKey: getListPaymentsQueryKey({ hostelId: HOSTEL_ID }) } }
  );
  const { data: cmpData, isLoading: cmpLoading } = useListComplaints(
    { hostelId: HOSTEL_ID },
    { query: { queryKey: getListComplaintsQueryKey({ hostelId: HOSTEL_ID }) } }
  );
  const { data: leadData } = useListLeads(
    {},
    { query: { queryKey: getListLeadsQueryKey({}) } }
  );

  const payments = (payData as any)?.data ?? [];
  const totalPaid = (payData as any)?.totalCollected ?? 0;
  const totalDue = (payData as any)?.totalPending ?? 0;
  const pendingPayments = payments.filter((p: any) => p.status === "pending" || p.status === "overdue");

  const complaints = (cmpData as any)?.data ?? [];
  const openComplaints = complaints.filter((c: any) => c.status === "open" || c.status === "in_progress");

  const leads = (leadData as any)?.data ?? [];
  const activeBooking = leads.find((l: any) => l.status === "converted");

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <StudentLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Welcome */}
        <div>
          <h1 className="text-2xl font-bold">
            {greeting()}, {user?.name?.split(" ")[0] ?? "there"} 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Here's everything about your stay.
          </p>
        </div>

        {/* Current Stay Card */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-5">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <BedDouble className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground uppercase font-medium tracking-wide mb-1">
                  Current Stay
                </p>
                {activeBooking ? (
                  <>
                    <p className="font-semibold text-lg">{activeBooking.hostelName ?? "Your Hostel"}</p>
                    <p className="text-sm text-muted-foreground">
                      Booking confirmed · Check-in: {activeBooking.preferredDate ?? "—"}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold text-lg">Green Valley PG</p>
                    <p className="text-sm text-muted-foreground">Room 101 · Bed A · Active resident</p>
                  </>
                )}
              </div>
              <Link href="/my-bookings">
                <Button variant="outline" size="sm">View</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* KPI Row */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Total Paid
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {payLoading ? (
                <div className="h-7 w-20 bg-muted animate-pulse rounded" />
              ) : (
                <p className="text-2xl font-bold text-green-600">₹{totalPaid.toLocaleString()}</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Rent Due
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {payLoading ? (
                <div className="h-7 w-20 bg-muted animate-pulse rounded" />
              ) : (
                <p className={`text-2xl font-bold ${totalDue > 0 ? "text-red-600" : "text-green-600"}`}>
                  ₹{totalDue.toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Open Issues
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {cmpLoading ? (
                <div className="h-7 w-10 bg-muted animate-pulse rounded" />
              ) : (
                <p className={`text-2xl font-bold ${openComplaints.length > 0 ? "text-orange-500" : "text-green-600"}`}>
                  {openComplaints.length}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Pending Rent Alert */}
        {pendingPayments.length > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
                <div>
                  <p className="font-medium text-red-800">Rent Due</p>
                  <p className="text-sm text-red-600">
                    {pendingPayments.length} payment{pendingPayments.length > 1 ? "s" : ""} pending — ₹{totalDue.toLocaleString()}
                  </p>
                </div>
              </div>
              <Link href="/my-payments">
                <Button size="sm" className="bg-red-600 hover:bg-red-700">Pay Now</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Link href="/my-payments">
            <Card className="cursor-pointer hover:shadow-md transition-shadow h-full">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <IndianRupee className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">Rent & Payments</p>
                  <p className="text-xs text-muted-foreground">View payment history</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          </Link>

          <Link href="/my-complaints">
            <Card className="cursor-pointer hover:shadow-md transition-shadow h-full">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <MessageSquare className="h-5 w-5 text-orange-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">Complaints</p>
                  <p className="text-xs text-muted-foreground">
                    {openComplaints.length > 0 ? `${openComplaints.length} open` : "Raise an issue"}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          </Link>

          <Link href="/my-bookings">
            <Card className="cursor-pointer hover:shadow-md transition-shadow h-full">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <CalendarDays className="h-5 w-5 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">My Bookings</p>
                  <p className="text-xs text-muted-foreground">Visit history & status</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          </Link>

          <Link href="/profile">
            <Card className="cursor-pointer hover:shadow-md transition-shadow h-full">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <User className="h-5 w-5 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">My Profile</p>
                  <p className="text-xs text-muted-foreground">Edit your details</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Recent Complaints */}
        {openComplaints.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Open Complaints</CardTitle>
                <Link href="/my-complaints" className="text-xs text-primary hover:underline">
                  View all
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {openComplaints.slice(0, 3).map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium capitalize">{c.category}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">{c.description}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${complaintStatusColors[c.status] ?? "bg-muted text-muted-foreground"}`}>
                      {c.status.replace("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Payments */}
        {payments.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Recent Payments</CardTitle>
                <Link href="/my-payments" className="text-xs text-primary hover:underline">
                  View all
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {payments.slice(0, 3).map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2">
                      {paymentStatusIcon[p.status] ?? paymentStatusIcon.pending}
                      <div>
                        <p className="text-sm font-medium">{p.month}</p>
                        <p className="text-xs text-muted-foreground">Due: {p.dueDate}</p>
                      </div>
                    </div>
                    <p className="text-sm font-semibold">₹{p.amount?.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </StudentLayout>
  );
}
