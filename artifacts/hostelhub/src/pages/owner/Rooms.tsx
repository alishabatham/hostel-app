import { useState } from "react";
import { OwnerLayout } from "@/components/layout/OwnerLayout";
import { useListHostelRooms, useCreateRoom, useListRoomBeds, useCreateBed, useAssignBed, useVacateBed } from "@workspace/api-client-react";
import { getListHostelRoomsQueryKey, getListRoomBedsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

const HOSTEL_ID = 1;

function BedStatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    available: "bg-green-100 text-green-800",
    occupied: "bg-red-100 text-red-800",
    reserved: "bg-yellow-100 text-yellow-800",
  };
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${variants[status] ?? "bg-muted text-muted-foreground"}`}>{status}</span>;
}

function RoomAccordion({ room }: { room: any }) {
  const [open, setOpen] = useState(false);
  const [addBedOpen, setAddBedOpen] = useState(false);
  const [bedNumber, setBedNumber] = useState("");
  const queryClient = useQueryClient();
  const { data: beds, isLoading } = useListRoomBeds(room.id, { query: { enabled: open, queryKey: getListRoomBedsQueryKey(room.id) } });
  const createBed = useCreateBed();
  const assignBed = useAssignBed();
  const vacateBed = useVacateBed();

  const handleAddBed = () => {
    if (!bedNumber) return;
    createBed.mutate({ roomId: room.id, data: { bedNumber } } as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRoomBedsQueryKey(room.id) });
        queryClient.invalidateQueries({ queryKey: getListHostelRoomsQueryKey(HOSTEL_ID) });
        setBedNumber(""); setAddBedOpen(false);
      }
    });
  };

  const handleVacate = (bedId: number) => {
    vacateBed.mutate({ bedId } as any, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListRoomBedsQueryKey(room.id) })
    });
  };

  return (
    <Card data-testid={`card-room-${room.id}`}>
      <CardHeader className="cursor-pointer py-4" onClick={() => setOpen(!open)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            <CardTitle className="text-base">Room {room.roomNumber}</CardTitle>
            <Badge variant="outline">{room.type}</Badge>
            <span className="text-sm text-muted-foreground">Floor {room.floor}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="text-green-600 font-medium">{room.availableBeds} available</span>
            <span>/ {room.capacity} beds</span>
          </div>
        </div>
      </CardHeader>
      {open && (
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-10 bg-muted animate-pulse rounded" />)}</div>
          ) : (
            <div className="space-y-2">
              {(beds as any[])?.map((bed: any) => (
                <div key={bed.id} data-testid={`row-bed-${bed.id}`} className="flex items-center justify-between p-3 bg-muted/40 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-sm">Bed {bed.bedNumber}</span>
                    <BedStatusBadge status={bed.status} />
                    {bed.assignedStudentName && <span className="text-sm text-muted-foreground">{bed.assignedStudentName}</span>}
                  </div>
                  {bed.status === "occupied" && (
                    <Button size="sm" variant="outline" onClick={() => handleVacate(bed.id)} disabled={vacateBed.isPending}>
                      Vacate
                    </Button>
                  )}
                </div>
              ))}
              <div className="flex justify-end pt-2">
                <Dialog open={addBedOpen} onOpenChange={setAddBedOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline" data-testid="button-add-bed">
                      <Plus className="h-4 w-4 mr-1" />Add Bed
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Add Bed to Room {room.roomNumber}</DialogTitle></DialogHeader>
                    <div className="space-y-4 pt-2">
                      <div className="space-y-2">
                        <Label>Bed Number</Label>
                        <Input data-testid="input-bed-number" value={bedNumber} onChange={e => setBedNumber(e.target.value)} placeholder="e.g. A1" />
                      </div>
                      <Button className="w-full" data-testid="button-submit-bed" onClick={handleAddBed} disabled={createBed.isPending}>
                        {createBed.isPending ? "Adding..." : "Add Bed"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export default function Rooms() {
  const [addRoomOpen, setAddRoomOpen] = useState(false);
  const [roomNumber, setRoomNumber] = useState("");
  const [floor, setFloor] = useState("0");
  const [type, setType] = useState("double");
  const [capacity, setCapacity] = useState("2");
  const queryClient = useQueryClient();
  const { data: rooms, isLoading } = useListHostelRooms(HOSTEL_ID, { query: { queryKey: getListHostelRoomsQueryKey(HOSTEL_ID) } });
  const createRoom = useCreateRoom();

  const handleAddRoom = () => {
    if (!roomNumber) return;
    createRoom.mutate({ hostelId: HOSTEL_ID, data: { roomNumber, floor: parseInt(floor), type, capacity: parseInt(capacity) } } as any, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHostelRoomsQueryKey(HOSTEL_ID) });
        setRoomNumber(""); setFloor("0"); setType("double"); setCapacity("2");
        setAddRoomOpen(false);
      }
    });
  };

  return (
    <OwnerLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Rooms & Beds</h1>
          <Dialog open={addRoomOpen} onOpenChange={setAddRoomOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-room"><Plus className="h-4 w-4 mr-2" />Add Room</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add New Room</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Room Number</Label>
                  <Input data-testid="input-room-number" value={roomNumber} onChange={e => setRoomNumber(e.target.value)} placeholder="e.g. 101" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Floor</Label>
                    <Input data-testid="input-floor" type="number" value={floor} onChange={e => setFloor(e.target.value)} min="0" />
                  </div>
                  <div className="space-y-2">
                    <Label>Capacity</Label>
                    <Input data-testid="input-capacity" type="number" value={capacity} onChange={e => setCapacity(e.target.value)} min="1" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Room Type</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger data-testid="select-room-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single">Single</SelectItem>
                      <SelectItem value="double">Double</SelectItem>
                      <SelectItem value="triple">Triple</SelectItem>
                      <SelectItem value="dormitory">Dormitory</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full" data-testid="button-submit-room" onClick={handleAddRoom} disabled={createRoom.isPending}>
                  {createRoom.isPending ? "Creating..." : "Create Room"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        {isLoading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />)}</div>
        ) : (rooms as any[])?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">No rooms yet. Add your first room.</div>
        ) : (
          <div className="space-y-3">
            {(rooms as any[])?.map((room: any) => <RoomAccordion key={room.id} room={room} />)}
          </div>
        )}
      </div>
    </OwnerLayout>
  );
}
