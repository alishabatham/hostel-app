import { useState } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useRegisterStudent, useRegisterOwner } from "@workspace/api-client-react";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/hooks/use-toast";

export default function Register() {
  const [tab, setTab] = useState<"student" | "owner">("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const registerStudent = useRegisterStudent();
  const registerOwner = useRegisterOwner();

  const handleSubmit = () => {
    const data = { name, email, mobile, password, ...(tab === "student" ? { collegeName } : { hostelName: collegeName }) };
    const mutation = tab === "student" ? registerStudent : registerOwner;
    (mutation as any).mutate({ data }, {
      onSuccess: (res: any) => {
        login(res.user, res.token);
        setLocation(tab === "student" ? "/" : "/dashboard");
      },
      onError: (err: any) => {
        toast({ title: "Registration failed", description: err?.message ?? "Please try again.", variant: "destructive" });
      }
    });
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Create Account</CardTitle>
            <CardDescription>Join HostelHub today</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex bg-muted p-1 rounded-lg">
              {(["student", "owner"] as const).map(r => (
                <button key={r} className={`flex-1 py-2 text-sm font-medium rounded-md capitalize ${tab === r ? "bg-background shadow" : "text-muted-foreground"}`} onClick={() => setTab(r)}>{r}</button>
              ))}
            </div>
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input data-testid="input-name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input data-testid="input-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <Label>Mobile</Label>
              <Input data-testid="input-mobile" value={mobile} onChange={e => setMobile(e.target.value)} placeholder="10-digit number" />
            </div>
            {tab === "student" ? (
              <div className="space-y-2">
                <Label>College Name</Label>
                <Input data-testid="input-college" value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="Your college" />
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Hostel/PG Name</Label>
                <Input data-testid="input-hostel-name" value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="Your hostel name" />
              </div>
            )}
            <div className="space-y-2">
              <Label>Password</Label>
              <Input data-testid="input-password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <Button className="w-full" data-testid="button-register" onClick={handleSubmit} disabled={(tab === "student" ? registerStudent : registerOwner).isPending}>
              {(tab === "student" ? registerStudent : registerOwner).isPending ? "Creating..." : "Create Account"}
            </Button>
          </CardContent>
          <CardFooter className="flex justify-center">
            <div className="text-sm text-muted-foreground">
              Already have an account? <Link href="/login" className="text-primary hover:underline">Sign in</Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </PublicLayout>
  );
}
