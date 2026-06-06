import { StudentLayout } from "@/components/layout/StudentLayout";
import { useListLeads } from "@workspace/api-client-react";
import { getListLeadsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarDays, Building } from "lucide-react";

const statusConfig: Record<string, string> = {
  new: "bg-blue-100 text-blue-800",
  contacted: "bg-purple-100 text-purple-800",
  visit_scheduled: "bg-yellow-100 text-yellow-800",
  converted: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export default function MyBookings() {
  const { user } = useAuth();
  const { data, isLoading } = useListLeads(
    {},
    { query: { queryKey: getListLeadsQueryKey({}) } }
  );
  const leads = (data as any)?.data ?? [];

  return (
    <StudentLayout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">My Bookings & Visits</h1>
        {isLoading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />)}</div>
        ) : leads.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <CalendarDays className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p>No bookings yet. Browse hostels to schedule a visit.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {leads.map((lead: any) => (
              <Card key={lead.id} data-testid={`card-booking-${lead.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-3">
                      <Building className="h-5 w-5 mt-0.5 text-muted-foreground shrink-0" />
                      <div>
                        <p className="font-medium">{lead.hostelName ?? "Hostel"}</p>
                        <p className="text-sm text-muted-foreground capitalize">{lead.type} request</p>
                        {lead.preferredDate && <p className="text-sm text-muted-foreground">Date: {lead.preferredDate}</p>}
                      </div>
                    </div>
                    <span data-testid={`status-lead-${lead.id}`} className={`px-2 py-1 rounded text-xs font-medium ${statusConfig[lead.status] ?? "bg-muted text-muted-foreground"}`}>
                      {lead.status.replace("_", " ")}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
