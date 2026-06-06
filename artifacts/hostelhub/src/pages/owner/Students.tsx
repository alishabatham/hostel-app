import { useState } from "react";
import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { useListStudents, useCreateStudent } from "@workspace/api-client-react";
import { getListStudentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Search, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const HOSTEL_ID = 1;

const statusVariants: Record<string, string> = {
  enquiry: "bg-blue-100 text-blue-800",
  confirmed: "bg-purple-100 text-purple-800",
  active: "bg-green-100 text-green-800",
  checked_out: "bg-gray-100 text-gray-800",
};

export default function Students() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", mobile: "", collegeName: "",
    emergencyContact: "", emergencyName: "", monthlyRent: "",
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListStudents(
    { hostelId: HOSTEL_ID },
    { query: { queryKey: getListStudentsQueryKey({ hostelId: HOSTEL_ID }) } }
  );
  const createStudent = useCreateStudent();

  const students = data?.data ?? [];
  const filtered = search
    ? students.filter((s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        (s.email ?? "").toLowerCase().includes(search.toLowerCase())
      )
    : students;

  const handleAdd = () => {
    if (!form.name || !form.email || !form.mobile) {
      toast({ title: "Required fields missing", description: "Name, email and mobile are required.", variant: "destructive" });
      return;
    }
    createStudent.mutate(
      {
        data: {
          hostelId: HOSTEL_ID,
          name: form.name,
          email: form.email,
          mobile: form.mobile,
          collegeName: form.collegeName || undefined,
          emergencyContact: form.emergencyContact || undefined,
          emergencyName: form.emergencyName || undefined,
          monthlyRent: form.monthlyRent ? parseInt(form.monthlyRent) : undefined,
        } as any,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey({ hostelId: HOSTEL_ID }) });
          toast({ title: "Student added", description: `${form.name} has been added as a resident.` });
          setForm({ name: "", email: "", mobile: "", collegeName: "", emergencyContact: "", emergencyName: "", monthlyRent: "" });
          setOpen(false);
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to add student. Please try again.", variant: "destructive" });
        },
      }
    );
  };

  const f = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <OwnerLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Residents</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Student
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Resident</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 space-y-1">
                  <Label>Full Name *</Label>
                  <Input placeholder="Rahul Sharma" value={form.name} onChange={f("name")} />
                </div>
                <div className="space-y-1">
                  <Label>Email *</Label>
                  <Input type="email" placeholder="rahul@email.com" value={form.email} onChange={f("email")} />
                </div>
                <div className="space-y-1">
                  <Label>Mobile *</Label>
                  <Input placeholder="9876543210" value={form.mobile} onChange={f("mobile")} />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label>College Name</Label>
                  <Input placeholder="IIT Delhi" value={form.collegeName} onChange={f("collegeName")} />
                </div>
                <div className="space-y-1">
                  <Label>Emergency Contact</Label>
                  <Input placeholder="9000000000" value={form.emergencyContact} onChange={f("emergencyContact")} />
                </div>
                <div className="space-y-1">
                  <Label>Emergency Name</Label>
                  <Input placeholder="Parent name" value={form.emergencyName} onChange={f("emergencyName")} />
                </div>
                <div className="col-span-2 space-y-1">
                  <Label>Monthly Rent (₹)</Label>
                  <Input type="number" placeholder="8000" value={form.monthlyRent} onChange={f("monthlyRent")} />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleAdd} disabled={createStudent.isPending}>
                {createStudent.isPending ? "Adding..." : "Add Resident"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card border rounded-lg overflow-hidden flex flex-col">
        <div className="p-4 border-b flex items-center bg-muted/20">
          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>College</TableHead>
              <TableHead>Room / Bed</TableHead>
              <TableHead>Monthly Rent</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <TableCell key={j}><div className="h-5 w-24 bg-muted animate-pulse rounded" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length > 0 ? (
              filtered.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">{student.name}</TableCell>
                  <TableCell>
                    <div className="text-sm">{student.mobile}</div>
                    <div className="text-xs text-muted-foreground">{student.email}</div>
                  </TableCell>
                  <TableCell>{student.collegeName || <span className="text-muted-foreground text-sm">—</span>}</TableCell>
                  <TableCell>
                    {(student as any).roomNumber ? (
                      <span className="font-mono bg-muted px-2 py-1 rounded text-sm">
                        {(student as any).roomNumber}-{(student as any).bedNumber}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">Unassigned</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {student.monthlyRent ? `₹${student.monthlyRent.toLocaleString()}` : <span className="text-muted-foreground text-sm">—</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusVariants[student.status] || ""}>
                      {student.status.replace("_", " ").toUpperCase()}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  {search ? "No students match your search." : "No residents yet. Add your first resident."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </OwnerLayout>
  );
}
