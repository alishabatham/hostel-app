import { useState } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { useListHostels } from "@workspace/api-client-react";
import { getListHostelsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { Wifi, Zap, UtensilsCrossed, MapPin, Filter } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export default function Hostels() {
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("all");
  const [hasFood, setHasFood] = useState(false);
  const [hasWifi, setHasWifi] = useState(false);
  const [hasAC, setHasAC] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");
  const { user } = useAuth();

  const params = {
    ...(search ? { search } : {}),
    ...(gender !== "all" ? { gender } : {}),
    ...(hasFood ? { hasFood: "true" } : {}),
    ...(hasWifi ? { hasWifi: "true" } : {}),
    ...(hasAC ? { hasAC: "true" } : {}),
    ...(maxPrice ? { maxPrice } : {}),
  };

  const { data, isLoading } = useListHostels(params, { query: { queryKey: getListHostelsQueryKey(params) } });
  const hostels = (data as any)?.data ?? [];

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex gap-6">
          {/* Filters */}
          <aside className="w-60 shrink-0 hidden md:block">
            <div className="sticky top-24 space-y-6">
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2"><Filter className="h-4 w-4" />Filters</h3>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">Gender</Label>
                    <Select value={gender} onValueChange={setGender}>
                      <SelectTrigger data-testid="select-gender"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="boys">Boys</SelectItem>
                        <SelectItem value="girls">Girls</SelectItem>
                        <SelectItem value="coed">Co-ed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">Max Budget (₹/mo)</Label>
                    <Input data-testid="input-max-price" type="number" placeholder="e.g. 8000" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">Amenities</Label>
                    {[
                      { id: "food", label: "Food Included", state: hasFood, set: setHasFood },
                      { id: "wifi", label: "Wi-Fi", state: hasWifi, set: setHasWifi },
                      { id: "ac", label: "Air Conditioning", state: hasAC, set: setHasAC },
                    ].map(f => (
                      <div key={f.id} className="flex items-center gap-2">
                        <Checkbox data-testid={`checkbox-${f.id}`} id={f.id} checked={f.state} onCheckedChange={(v) => f.set(!!v)} />
                        <Label htmlFor={f.id} className="text-sm cursor-pointer">{f.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            <div className="mb-4 flex items-center gap-3">
              <Input data-testid="input-search" placeholder="Search hostels or city..." value={search} onChange={e => setSearch(e.target.value)} />
              <span className="text-sm text-muted-foreground shrink-0">{hostels.length} found</span>
            </div>
            {isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2">{[1,2,3,4].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-lg" />)}</div>
            ) : hostels.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">No hostels match your filters.</div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {hostels.map((h: any) => (
                  <Card key={h.id} data-testid={`card-hostel-${h.id}`} className="overflow-hidden hover:shadow-md transition-shadow">
                    <div className="h-36 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                      <span className="text-4xl font-bold text-primary/30">{h.name[0]}</span>
                    </div>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold">{h.name}</h3>
                          <p className="text-sm text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{h.city}</p>
                        </div>
                        <Badge variant="outline" className="capitalize">{h.gender}</Badge>
                      </div>
                      <p className="text-sm font-medium text-primary mb-2">₹{h.minPrice.toLocaleString()} – ₹{h.maxPrice.toLocaleString()}/mo</p>
                      <div className="flex items-center gap-2 flex-wrap mb-3">
                        {h.hasWifi && <span className="flex items-center gap-1 text-xs text-muted-foreground"><Wifi className="h-3 w-3" />Wi-Fi</span>}
                        {h.hasAC && <span className="flex items-center gap-1 text-xs text-muted-foreground"><Zap className="h-3 w-3" />AC</span>}
                        {h.hasFood && <span className="flex items-center gap-1 text-xs text-muted-foreground"><UtensilsCrossed className="h-3 w-3" />Food</span>}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-green-600 font-medium">{h.availableBeds ?? 0} beds available</span>
                        <Link href={`/hostels/${h.id}`}>
                          <Button size="sm" variant="outline" data-testid={`button-view-${h.id}`}>View</Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
