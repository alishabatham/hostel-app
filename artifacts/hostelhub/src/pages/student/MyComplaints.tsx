import { useState } from "react";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { useListComplaints, useCreateComplaint } from "@workspace/api-client-react";
import { getListComplaintsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, MessageSquare } from "lucide-react";

const HOSTEL_ID = 1;

const statusColors: Record<string, string> = {
  open: "bg-red-100 text-red-800",
  in_progress: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-800",
  closed: "bg-muted text-muted-foreground",
};

export default function MyComplaints() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("maintenance");
  const [description, setDescription] = useState("");
  const queryClient = useQueryClient();
  const { data, isLoading } = useListComplaints(
    { hostelId: HOSTEL_ID },
    { query: { queryKey: getListComplaintsQueryKey({ hostelId: HOSTEL_ID }) } }
  );
  const createComplaint = useCreateComplaint();
  const complaints = (data as any)?.data ?? [];

  const handleSubmit = () => {
    if (!description) return;
    createComplaint.mutate({ data: { hostelId: HOSTEL_ID, category, description } } as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListComplaintsQueryKey({ hostelId: HOSTEL_ID }) });
        setDescription(""); setCategory("maintenance"); setOpen(false);
      }
    });
  };

  return (
    <StudentLayout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">My Complaints</h1>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-new-complaint"><Plus className="h-4 w-4 mr-2" />New Complaint</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Submit a Complaint</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger data-testid="select-category"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="hygiene">Hygiene</SelectItem>
                      <SelectItem value="facilities">Facilities</SelectItem>
                      <SelectItem value="food">Food</SelectItem>
                      <SelectItem value="security">Security</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea data-testid="textarea-description" value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the issue..." rows={4} />
                </div>
                <Button className="w-full" data-testid="button-submit-complaint" onClick={handleSubmit} disabled={createComplaint.isPending}>
                  {createComplaint.isPending ? "Submitting..." : "Submit Complaint"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        {isLoading ? (
          <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />)}</div>
        ) : complaints.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p>No complaints yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {complaints.map((c: any) => (
              <Card key={c.id} data-testid={`card-complaint-${c.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium capitalize">{c.category}</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[c.status] ?? statusColors.open}`}>{c.status.replace("_"," ")}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{c.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(c.createdAt).toLocaleDateString()}</p>
                    </div>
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
