import { useState } from "react";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { useGetMe, useUpdateMe } from "@workspace/api-client-react";
import { getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function Profile() {
  const { data: user, isLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [editing, setEditing] = useState(false);
  const queryClient = useQueryClient();
  const updateMe = useUpdateMe();
  const { toast } = useToast();

  const startEdit = () => {
    setName((user as any)?.name ?? "");
    setMobile((user as any)?.mobile ?? "");
    setEditing(true);
  };

  const handleSave = () => {
    updateMe.mutate({ data: { name, mobile } } as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setEditing(false);
        toast({ title: "Profile updated" });
      }
    });
  };

  return (
    <StudentLayout>
      <div className="max-w-lg mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">My Profile</h1>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Personal Information</CardTitle>
            {!editing && <Button variant="outline" size="sm" data-testid="button-edit-profile" onClick={startEdit}>Edit</Button>}
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-10 bg-muted animate-pulse rounded" />)}</div>
            ) : editing ? (
              <>
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input data-testid="input-name" value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Mobile</Label>
                  <Input data-testid="input-mobile" value={mobile} onChange={e => setMobile(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <Button className="flex-1" data-testid="button-save-profile" onClick={handleSave} disabled={updateMe.isPending}>
                    {updateMe.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={() => setEditing(false)}>Cancel</Button>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                {[
                  { label: "Name", value: (user as any)?.name, testId: "text-name" },
                  { label: "Email", value: (user as any)?.email, testId: "text-email" },
                  { label: "Mobile", value: (user as any)?.mobile, testId: "text-mobile" },
                  { label: "Role", value: (user as any)?.role, testId: "text-role" },
                ].map(f => (
                  <div key={f.label} className="flex justify-between py-2 border-b last:border-0">
                    <span className="text-sm text-muted-foreground">{f.label}</span>
                    <span data-testid={f.testId} className="text-sm font-medium capitalize">{f.value ?? "—"}</span>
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
