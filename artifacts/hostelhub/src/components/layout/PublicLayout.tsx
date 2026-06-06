import { ReactNode } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";

export function PublicLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-primary flex items-center gap-2">
            HostelHub
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/hostels" className="text-sm font-medium text-muted-foreground hover:text-foreground">
              Browse Hostels
            </Link>
            {user ? (
              <>
                <Link 
                  href={user.role === 'owner' ? '/dashboard' : user.role === 'admin' ? '/admin' : '/my-bookings'}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Dashboard
                </Link>
                <Button variant="outline" onClick={logout}>Logout</Button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-muted-foreground hover:text-foreground">
                  Login
                </Link>
                <Link href="/register" className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90">
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        {children}
      </main>
      <footer className="border-t bg-card mt-auto">
        <div className="container mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} HostelHub. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
