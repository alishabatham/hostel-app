import { PublicLayout } from "@/components/layout/PublicLayout";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin } from "lucide-react";
import { useListHostels } from "@workspace/api-client-react";
import { getListHostelsQueryKey } from "@workspace/api-client-react";

export default function Home() {
  const { data, isLoading } = useListHostels({ limit: 6 }, {
    query: {
      queryKey: getListHostelsQueryKey({ limit: 6 })
    }
  });

  return (
    <PublicLayout>
      <section className="bg-primary/5 py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl font-extrabold tracking-tight text-foreground mb-6">
            Find your perfect student home
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            HostelHub connects students with verified hostels and PGs. Book visits, pay rent, and manage your stay in one place.
          </p>
          
          <div className="max-w-3xl mx-auto bg-card p-2 rounded-lg shadow-lg flex flex-col md:flex-row gap-2 border">
            <div className="flex-1 flex items-center px-4 bg-muted/50 rounded-md">
              <MapPin className="h-5 w-5 text-muted-foreground mr-2" />
              <Input 
                placeholder="Search city, locality or college..." 
                className="border-0 bg-transparent shadow-none focus-visible:ring-0 px-0"
              />
            </div>
            <Link href="/hostels" className="md:w-auto w-full">
              <Button size="lg" className="w-full">
                <Search className="h-4 w-4 mr-2" />
                Search Hostels
              </Button>
            </Link>
          </div>
          
          <div className="flex flex-wrap justify-center gap-3 mt-8">
            <span className="text-sm text-muted-foreground py-1">Popular:</span>
            {['Boys', 'Girls', 'AC', 'Food Included', 'Single Room'].map(tag => (
              <span key={tag} className="px-3 py-1 bg-background border rounded-full text-sm font-medium shadow-sm">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-3xl font-bold">Featured Hostels</h2>
            <Link href="/hostels" className="text-primary font-medium hover:underline">View all</Link>
          </div>
          
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-80 bg-muted animate-pulse rounded-lg"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data?.data.map(hostel => (
                <Link key={hostel.id} href={`/hostels/${hostel.id}`} className="group block">
                  <div className="bg-card border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                    <div className="h-48 bg-muted relative">
                      {hostel.photos && hostel.photos.length > 0 ? (
                        <img src={hostel.photos[0]} alt={hostel.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">No image</div>
                      )}
                      <div className="absolute top-3 right-3 bg-background/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-semibold">
                        {hostel.gender.charAt(0).toUpperCase() + hostel.gender.slice(1)}
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-bold group-hover:text-primary transition-colors">{hostel.name}</h3>
                      <p className="text-muted-foreground text-sm flex items-center mt-1">
                        <MapPin className="h-3 w-3 mr-1" />
                        {hostel.city}
                      </p>
                      <div className="mt-4 flex items-center justify-between">
                        <div>
                          <span className="text-lg font-bold text-foreground">₹{hostel.minPrice}</span>
                          <span className="text-muted-foreground text-sm">/mo</span>
                        </div>
                        <div className="text-sm font-medium text-green-600 bg-green-50 px-2 py-1 rounded">
                          {hostel.availableBeds} beds left
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
