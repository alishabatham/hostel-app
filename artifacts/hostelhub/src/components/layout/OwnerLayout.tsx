import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Building, Users, CreditCard, LayoutDashboard, MessageSquare, LogOut, Bell } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";

const ownerNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/rooms", label: "Rooms", icon: Building },
  { href: "/students", label: "Students", icon: Users },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/complaints", label: "Complaints", icon: MessageSquare },
];

export function OwnerLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();

  return (
    <div className="min-h-[100dvh] flex bg-muted/40">
      <aside className="w-64 bg-sidebar border-r flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border bg-sidebar-primary/5">
          <Link href="/dashboard" className="text-xl font-bold text-sidebar-primary flex items-center gap-2">
            HostelHub Owner
          </Link>
        </div>
        <nav className="flex-1 py-4 flex flex-col gap-1 px-3">
          {ownerNav.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || location.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive 
                    ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-sidebar-border">
          <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b bg-card flex items-center px-6 justify-between shrink-0">
          <div className="font-semibold">{ownerNav.find(n => location.startsWith(n.href))?.label || "Dashboard"}</div>
          <div className="flex items-center gap-4">
             <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5" />
             </Button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
