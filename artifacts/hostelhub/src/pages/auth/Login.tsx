import { useState } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/AuthContext";

type UserRole = "student" | "owner" | "admin";

const ROLE_REDIRECT: Record<UserRole, string> = {
  student: "/student",
  owner: "/dashboard",
  admin: "/admin",
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const { login } = useAuth();
  const [, setLocation] = useLocation();

  const handleDemoLogin = (demoRole: UserRole) => {
    const mockUser = {
      id: demoRole === "student" ? 2 : demoRole === "owner" ? 1 : 3,
      name: `Demo ${demoRole.charAt(0).toUpperCase() + demoRole.slice(1)}`,
      email: `${demoRole}@hostelhub.com`,
      mobile: "9000000000",
      role: demoRole,
      isBlocked: false,
      isVerified: true,
      createdAt: new Date().toISOString(),
    };
    login(mockUser, "mock-jwt-token");
    setLocation(ROLE_REDIRECT[demoRole]);
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Login to your HostelHub account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex bg-muted p-1 rounded-lg">
              <button 
                className={`flex-1 py-2 text-sm font-medium rounded-md ${role === 'student' ? 'bg-background shadow' : 'text-muted-foreground'}`}
                onClick={() => setRole('student')}
              >
                Student
              </button>
              <button 
                className={`flex-1 py-2 text-sm font-medium rounded-md ${role === 'owner' ? 'bg-background shadow' : 'text-muted-foreground'}`}
                onClick={() => setRole('owner')}
              >
                Owner
              </button>
              <button 
                className={`flex-1 py-2 text-sm font-medium rounded-md ${role === 'admin' ? 'bg-background shadow' : 'text-muted-foreground'}`}
                onClick={() => setRole('admin')}
              >
                Admin
              </button>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="m@example.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link href="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
              </div>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <Button className="w-full" onClick={() => handleDemoLogin(role)}>
              Sign In
            </Button>
            
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Demo Accounts</span>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" size="sm" onClick={() => handleDemoLogin('student')}>
                Student
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleDemoLogin('owner')}>
                Owner
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleDemoLogin('admin')}>
                Admin
              </Button>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center">
            <div className="text-sm text-muted-foreground">
              Don't have an account? <Link href="/register" className="text-primary hover:underline">Sign up</Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </PublicLayout>
  );
}
