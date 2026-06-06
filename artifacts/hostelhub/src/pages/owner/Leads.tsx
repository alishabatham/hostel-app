import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { useListLeads, useUpdateLead } from "@workspace/api-client-react";
import { getListLeadsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Phone, Calendar, CheckCircle, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Leads() {
  const { data, isLoading } = useListLeads({});
  const updateLead = useUpdateLead();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleStatusChange = (id: number, status: string) => {
    updateLead.mutate(
      { leadId: id, data: { status: status as any } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
          toast({ title: "Status updated", description: `Lead status changed to ${status.replace('_', ' ')}` });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to update lead status", variant: "destructive" });
        }
      }
    );
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      new: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-200",
      contacted: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-200",
      visit_scheduled: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 border-purple-200",
      converted: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-green-200",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-red-200"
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
        <h1 className="text-3xl font-bold tracking-tight">Leads Pipeline</h1>
        <Button>Add Lead</Button>
      </div>

      <div className="bg-card border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><div className="h-5 w-32 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-5 w-24 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-5 w-16 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-5 w-20 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-5 w-24 bg-muted animate-pulse rounded"></div></TableCell>
                  <TableCell><div className="h-8 w-8 bg-muted animate-pulse rounded ml-auto"></div></TableCell>
                </TableRow>
              ))
            ) : data?.data && data.data.length > 0 ? (
              data.data.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="font-medium">{lead.studentName || "Anonymous"}</TableCell>
                  <TableCell>{lead.studentMobile}</TableCell>
                  <TableCell className="capitalize">{lead.type}</TableCell>
                  <TableCell>{getStatusBadge(lead.status)}</TableCell>
                  <TableCell>{new Date(lead.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleStatusChange(lead.id, 'contacted')}>
                          <Phone className="mr-2 h-4 w-4" /> Mark Contacted
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange(lead.id, 'visit_scheduled')}>
                          <Calendar className="mr-2 h-4 w-4" /> Schedule Visit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange(lead.id, 'converted')} className="text-green-600">
                          <CheckCircle className="mr-2 h-4 w-4" /> Convert to Student
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange(lead.id, 'rejected')} className="text-red-600">
                          <XCircle className="mr-2 h-4 w-4" /> Reject Lead
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No leads found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </OwnerLayout>
  );
}
