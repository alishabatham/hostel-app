import { useState } from "react";
import { useParams, Link } from "wouter";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { useGetHostel, useGetHostelOccupancy, useListHostelRooms, useCreateLead } from "@workspace/api-client-react";
import { getGetHostelQueryKey, getGetHostelOccupancyQueryKey, getListHostelRoomsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Wifi, Zap, UtensilsCrossed, Car, ShieldCheck, DumbbellIcon, Waves, Check } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/hooks/use-toast";

const amenityIcons: Record<string, any> = {
  wifi: <Wifi className="h-4 w-4" />, ac: <Zap className="h-4 w-4" />, food: <UtensilsCrossed className="h-4 w-4" />,
  parking: <Car className="h-4 w-4" />, security: <ShieldCheck className="h-4 w-4" />, gym: <DumbbellIcon className="h-4 w-4" />, laundry: <Waves className="h-4 w-4" />,
};

export default function HostelDetail() {
  const { id } = useParams<{ id: string }>();
  const hostelId = parseInt(id ?? "0");
  const [visitOpen, setVisitOpen] = useState(false);
  const [preferredDate, setPreferredDate] = useState("");
  const [leadType, setLeadType] = useState("visit");
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: hostel, isLoading } = useGetHostel(hostelId, { query: { enabled: !!hostelId, queryKey: getGetHostelQueryKey(hostelId) } });
  const { data: occupancy } = useGetHostelOccupancy(hostelId, { query: { enabled: !!hostelId, queryKey: getGetHostelOccupancyQueryKey(hostelId) } });
  const { data: rooms } = useListHostelRooms(hostelId, { query: { enabled: !!hostelId, queryKey: getListHostelRoomsQueryKey(hostelId) } });
  const createLead = useCreateLead();
  const h = hostel as any;
  const occ = occupancy as any;

  const handleLead = () => {
    createLead.mutate({ data: { hostelId, type: leadType, preferredDate: preferredDate || undefined } } as any, {
      onSuccess: () => {
        toast({ title: leadType === "visit" ? "Visit scheduled!" : "Reservation requested!", description: "The owner will contact you soon." });
        setVisitOpen(false);
      }
    });
  };

  if (isLoading) return <PublicLayout><div className="max-w-4xl mx-auto px-4 py-8 space-y-4">{[1,2,3].map(i => <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />)}</div></PublicLayout>;
  if (!h) return <PublicLayout><div className="text-center py-16 text-muted-foreground">Hostel not found.</div></PublicLayout>;

  const builtinAmenities = [
    ...(h.hasWifi ? [{ label: "Wi-Fi", icon: "wifi" }] : []),
    ...(h.hasAC ? [{ label: "AC", icon: "ac" }] : []),
    ...(h.hasFood ? [{ label: "Food", icon: "food" }] : []),
    ...(h.hasParking ? [{ label: "Parking", icon: "parking" }] : []),
    ...(h.hasCctv ? [{ label: "CCTV", icon: "security" }] : []),
    ...(h.hasGym ? [{ label: "Gym", icon: "gym" }] : []),
    ...(h.hasLaundry ? [{ label: "Laundry", icon: "laundry" }] : []),
  ];

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="h-56 bg-gradient-to-br from-primary/30 to-primary/5 rounded-xl flex items-center justify-center mb-6">
          <span className="text-7xl font-bold text-primary/20">{h.name?.[0]}</span>
        </div>
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-1 min-w-0 space-y-6">
            <div>
              <div className="flex items-start justify-between mb-2">
                <h1 data-testid="text-hostel-name" className="text-2xl font-bold">{h.name}</h1>
                <Badge variant="outline" className="capitalize">{h.gender}</Badge>
              </div>
              <p className="text-muted-foreground flex items-center gap-1"><MapPin className="h-4 w-4" />{h.address}, {h.city}</p>
              <p className="text-xl font-semibold text-primary mt-1">₹{h.minPrice?.toLocaleString()} – ₹{h.maxPrice?.toLocaleString()}/mo</p>
            </div>
            {h.description && <p className="text-muted-foreground">{h.description}</p>}

            <Card>
              <CardHeader><CardTitle className="text-sm">Occupancy</CardTitle></CardHeader>
              <CardContent className="flex items-center gap-6">
                <div className="text-center"><div data-testid="text-total-beds" className="text-2xl font-bold">{occ?.totalBeds ?? h.totalBeds ?? 0}</div><div className="text-xs text-muted-foreground">Total Beds</div></div>
                <div className="text-center"><div className="text-2xl font-bold text-green-600">{occ?.availableBeds ?? h.availableBeds ?? 0}</div><div className="text-xs text-muted-foreground">Available</div></div>
                <div className="text-center"><div className="text-2xl font-bold text-primary">{occ?.occupancyRate ?? 0}%</div><div className="text-xs text-muted-foreground">Occupied</div></div>
              </CardContent>
            </Card>

            {builtinAmenities.length > 0 && (
              <div>
                <h2 className="font-semibold mb-3">Amenities</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {builtinAmenities.map(a => (
                    <div key={a.label} className="flex items-center gap-2 p-2 bg-muted/40 rounded-lg">
                      {amenityIcons[a.icon] ?? <Check className="h-4 w-4" />}
                      <span className="text-sm">{a.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(rooms as any[])?.length > 0 && (
              <div>
                <h2 className="font-semibold mb-3">Room Types</h2>
                <div className="space-y-2">
                  {(rooms as any[]).map((room: any) => (
                    <div key={room.id} data-testid={`card-room-${room.id}`} className="flex items-center justify-between p-3 border rounded-lg">
                      <div><span className="font-medium capitalize">{room.type}</span><span className="text-sm text-muted-foreground ml-2">· Floor {room.floor}</span></div>
                      <span className="text-sm text-green-600 font-medium">{room.availableBeds} available</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="md:w-64 shrink-0">
            <Card className="sticky top-24">
              <CardContent className="p-4 space-y-3">
                <Dialog open={visitOpen} onOpenChange={setVisitOpen}>
                  <DialogTrigger asChild>
                    <Button className="w-full" data-testid="button-book-visit">Book a Visit</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Schedule a Visit</DialogTitle></DialogHeader>
                    <div className="space-y-4 pt-2">
                      <div className="space-y-2">
                        <Label>Request Type</Label>
                        <Select value={leadType} onValueChange={setLeadType}>
                          <SelectTrigger data-testid="select-lead-type"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="visit">Schedule Visit</SelectItem>
                            <SelectItem value="reservation">Reserve Bed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Preferred Date</Label>
                        <Input data-testid="input-preferred-date" type="date" value={preferredDate} onChange={e => setPreferredDate(e.target.value)} />
                      </div>
                      {!user && <p className="text-xs text-muted-foreground">You'll be logged in as a demo student.</p>}
                      <Button className="w-full" data-testid="button-confirm-visit" onClick={handleLead} disabled={createLead.isPending}>
                        {createLead.isPending ? "Submitting..." : "Confirm"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
                <p className="text-xs text-center text-muted-foreground">Free to visit · No commitment</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
