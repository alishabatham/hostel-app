import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { useListStudents } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus } from "lucide-react";

export default function Students() {
  const { data, isLoading } = useListStudents({});

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      enquiry: "bg-blue-100 text-blue-800",
      confirmed: "bg-purple-100 text-purple-800",
      active: "bg-green-100 text-green-800",
      checked_out: "bg-gray-100 text-gray-800"
    };
    return (
      <Badge variant="outline" className={variants[status] || ""}>
        {status.replace('_', ' ').toUpperCase()}
      </Badge>
    );
  };

  return (
    <OwnerLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Residents</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Student
        </Button>
      </div>

      <div className="bg-card border rounded-lg overflow-hidden flex flex-col">
        <div className="p-4 border-b flex items-center justify-between bg-muted/20">
          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search students..." className="pl-8" />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>College</TableHead>
              <TableHead>Room/Bed</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><div className="h-5 w-32 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-5 w-24 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-5 w-32 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-5 w-16 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-5 w-20 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-8 w-16 bg-muted animate-pulse rounded ml-auto"></div></TableCell>
                </TableRow>
              ))
            ) : data?.data && data.data.length > 0 ? (
              data.data.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">{student.name}</TableCell>
                  <TableCell>
                    <div className="text-sm">{student.mobile}</div>
                    <div className="text-xs text-muted-foreground">{student.email}</div>
                  </TableCell>
                  <TableCell>{student.collegeName || "-"}</TableCell>
                  <TableCell>
                    {student.roomNumber ? (
                      <span className="font-mono bg-muted px-2 py-1 rounded text-sm">
                        {student.roomNumber}-{student.bedNumber}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">Unassigned</span>
                    )}
                  </TableCell>
                  <TableCell>{getStatusBadge(student.status)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm">View</Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No students found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </OwnerLayout>
  );
}
