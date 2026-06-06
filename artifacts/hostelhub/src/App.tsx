import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/AuthContext";
import NotFound from "@/pages/not-found";

// Public pages
import Home from "@/pages/public/Home";
import Hostels from "@/pages/public/Hostels";
import HostelDetail from "@/pages/public/HostelDetail";

// Auth pages
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";

// Student pages
import StudentDashboard from "@/pages/student/StudentDashboard";
import MyBookings from "@/pages/student/MyBookings";
import MyComplaints from "@/pages/student/MyComplaints";
import MyPayments from "@/pages/student/MyPayments";
import Profile from "@/pages/student/Profile";

// Owner pages
import Dashboard from "@/pages/owner/Dashboard";
import Leads from "@/pages/owner/Leads";
import Students from "@/pages/owner/Students";
import Rooms from "@/pages/owner/Rooms";
import Payments from "@/pages/owner/Payments";
import Complaints from "@/pages/owner/Complaints";

// Admin pages
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminHostels from "@/pages/admin/AdminHostels";
import AdminUsers from "@/pages/admin/AdminUsers";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function ProtectedRoute({ component: Component, roles }: { component: React.ComponentType; roles?: string[] }) {
  const { user } = useAuth();
  if (!user) return <Redirect to="/login" />;
  if (roles && !roles.includes(user.role)) {
    if (user.role === "admin") return <Redirect to="/admin" />;
    if (user.role === "owner") return <Redirect to="/dashboard" />;
    return <Redirect to="/" />;
  }
  return <Component />;
}

function Router() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/" component={Home} />
      <Route path="/hostels" component={Hostels} />
      <Route path="/hostels/:id" component={HostelDetail} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />

      {/* Student */}
      <Route path="/student">
        {() => <ProtectedRoute component={StudentDashboard} roles={["student"]} />}
      </Route>
      <Route path="/my-bookings">
        {() => <ProtectedRoute component={MyBookings} roles={["student"]} />}
      </Route>
      <Route path="/my-complaints">
        {() => <ProtectedRoute component={MyComplaints} roles={["student"]} />}
      </Route>
      <Route path="/my-payments">
        {() => <ProtectedRoute component={MyPayments} roles={["student"]} />}
      </Route>
      <Route path="/profile">
        {() => <ProtectedRoute component={Profile} roles={["student"]} />}
      </Route>

      {/* Owner */}
      <Route path="/dashboard">
        {() => <ProtectedRoute component={Dashboard} roles={["owner"]} />}
      </Route>
      <Route path="/leads">
        {() => <ProtectedRoute component={Leads} roles={["owner"]} />}
      </Route>
      <Route path="/students">
        {() => <ProtectedRoute component={Students} roles={["owner"]} />}
      </Route>
      <Route path="/rooms">
        {() => <ProtectedRoute component={Rooms} roles={["owner"]} />}
      </Route>
      <Route path="/payments">
        {() => <ProtectedRoute component={Payments} roles={["owner"]} />}
      </Route>
      <Route path="/complaints">
        {() => <ProtectedRoute component={Complaints} roles={["owner"]} />}
      </Route>

      {/* Admin */}
      <Route path="/admin">
        {() => <ProtectedRoute component={AdminDashboard} roles={["admin"]} />}
      </Route>
      <Route path="/admin/hostels">
        {() => <ProtectedRoute component={AdminHostels} roles={["admin"]} />}
      </Route>
      <Route path="/admin/users">
        {() => <ProtectedRoute component={AdminUsers} roles={["admin"]} />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
