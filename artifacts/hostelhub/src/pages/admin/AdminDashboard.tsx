import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetAdminStats } from "@workspace/api-client-react";
import { getGetAdminStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, Users, ShieldCheck, Clock, TrendingUp, MapPin } from "lucide-react";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useGetAdminStats({ query: { queryKey: getGetAdminStatsQueryKey() } });
  const s = stats as any;

  const kpis = [
    { label: "Total Hostels", value: s?.totalHostels ?? 0, icon: Building, color: "text-primary" },
    { label: "Pending Approvals", value: s?.pendingApprovals ?? 0, icon: Clock, color: "text-yellow-600" },
    { label: "Total Students", value: s?.totalStudents ?? 0, icon: Users, color: "text-blue-600" },
    { label: "Total Owners", value: s?.totalOwners ?? 0, icon: ShieldCheck, color: "text-purple-600" },
    { label: "Revenue", value: `₹${(s?.totalRevenue ?? 0).toLocaleString()}`, icon: TrendingUp, color: "text-green-600" },
    { label: "New Users (Month)", value: s?.newUsersThisMonth ?? 0, icon: Users, color: "text-cyan-600" },
  ];

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight">Platform Overview</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {kpis.map((kpi, i) => {
            const Icon = kpi.icon;
            return (
              <Card key={i} data-testid={`card-stat-${i}`}>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium">{kpi.label}</CardTitle>
                  <Icon className={`h-4 w-4 ${kpi.color}`} />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="h-8 w-20 bg-muted animate-pulse rounded" />
                  ) : (
                    <div data-testid={`text-stat-${i}`} className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
        {!isLoading && s?.cities?.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-sm font-medium flex items-center gap-2"><MapPin className="h-4 w-4" />Active Cities</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {s.cities.map((city: string) => (
                  <span key={city} data-testid={`badge-city-${city}`} className="px-3 py-1 bg-muted rounded-full text-sm font-medium">{city}</span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
