import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListAdminUsers, useBlockUser, useUnblockUser } from "@workspace/api-client-react";
import { getListAdminUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users } from "lucide-react";

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const queryClient = useQueryClient();
  const params = { ...(search ? { search } : {}), ...(roleFilter !== "all" ? { role: roleFilter } : {}) };
  const { data, isLoading } = useListAdminUsers(params, { query: { queryKey: getListAdminUsersQueryKey(params) } });
  const blockUser = useBlockUser();
  const unblockUser = useUnblockUser();
  const users = (data as any)?.data ?? [];

  const handleBlock = (userId: number) => {
    blockUser.mutate({ userId } as any, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey(params) })
    });
  };
  const handleUnblock = (userId: number) => {
    unblockUser.mutate({ userId } as any, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey(params) })
    });
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
        <div className="flex gap-3">
          <Input data-testid="input-search" placeholder="Search by name..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-36" data-testid="select-role-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="student">Students</SelectItem>
              <SelectItem value="owner">Owners</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}</div>
            ) : users.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-3 opacity-40" />
                <p>No users found.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b bg-muted/40"><th className="text-left p-4 font-medium">Name</th><th className="text-left p-4 font-medium">Email</th><th className="text-left p-4 font-medium">Role</th><th className="text-left p-4 font-medium">Status</th><th className="text-left p-4 font-medium">Action</th></tr></thead>
                  <tbody>
                    {users.map((u: any) => (
                      <tr key={u.id} data-testid={`row-user-${u.id}`} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="p-4 font-medium">{u.name}</td>
                        <td className="p-4 text-muted-foreground">{u.email}</td>
                        <td className="p-4 capitalize">{u.role}</td>
                        <td className="p-4">
                          <span data-testid={`status-user-${u.id}`} className={`px-2 py-0.5 rounded text-xs font-medium ${u.isBlocked ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}>
                            {u.isBlocked ? "Blocked" : "Active"}
                          </span>
                        </td>
                        <td className="p-4">
                          {u.isBlocked ? (
                            <Button size="sm" variant="outline" data-testid={`button-unblock-${u.id}`} onClick={() => handleUnblock(u.id)} disabled={unblockUser.isPending}>Unblock</Button>
                          ) : (
                            <Button size="sm" variant="outline" data-testid={`button-block-${u.id}`} onClick={() => handleBlock(u.id)} disabled={blockUser.isPending}>Block</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
