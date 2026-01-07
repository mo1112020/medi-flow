import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Lock, User, ArrowRight, Activity, Settings, Users, BarChart3, KeyRound, AlertTriangle } from "lucide-react";

const AdminLogin = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("admin-login", {
        body: { username, password },
      });

      if (error) throw error;

      if (data.success) {
        localStorage.setItem("adminToken", data.token);
        localStorage.setItem("isAdmin", "true");
        toast({
          title: "Welcome, Admin",
          description: "Successfully logged in to admin panel",
        });
        navigate("/admin/dashboard");
      } else {
        throw new Error(data.error || "Login failed");
      }
    } catch (error: any) {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const adminFeatures = [
    { icon: Users, label: "Staff Management", description: "Manage doctors, nurses & receptionists" },
    { icon: Settings, label: "System Settings", description: "Configure clinic operations" },
    { icon: BarChart3, label: "Analytics", description: "View comprehensive reports" },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Admin Features */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-12 flex-col justify-between relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,rgba(59,130,246,0.1),transparent_50%)]" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_80%,rgba(139,92,246,0.1),transparent_50%)]" />
          {/* Grid Pattern */}
          <div 
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
              backgroundSize: '50px 50px'
            }}
          />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-white/10 backdrop-blur-sm p-3 rounded-xl border border-white/10">
              <Activity className="h-8 w-8 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">MediFlow</span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Shield className="h-4 w-4 text-amber-400" />
            <span className="text-amber-400 text-sm font-medium">Admin Portal</span>
          </div>
        </div>

        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-4xl font-bold text-white mb-4 leading-tight">
              System<br />Administration
            </h2>
            <p className="text-slate-400 text-lg max-w-md">
              Full control over your clinic management system. Manage staff, approve registrations, and monitor operations.
            </p>
          </div>

          <div className="space-y-4">
            {adminFeatures.map((feature, index) => (
              <div 
                key={index} 
                className="flex items-start gap-4 bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-colors"
              >
                <div className="bg-gradient-to-br from-blue-500/20 to-purple-500/20 p-3 rounded-lg border border-white/10">
                  <feature.icon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <span className="text-white font-medium block">{feature.label}</span>
                  <span className="text-slate-400 text-sm">{feature.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-slate-500 text-sm">
          <AlertTriangle className="h-4 w-4" />
          <span>Authorized personnel only</span>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex flex-col items-center gap-2 mb-8">
            <div className="bg-slate-900 dark:bg-slate-800 p-4 rounded-xl">
              <Shield className="h-8 w-8 text-white" />
            </div>
            <span className="text-2xl font-bold">Admin Portal</span>
            <span className="text-sm text-muted-foreground">MediFlow</span>
          </div>

          <Card className="shadow-2xl border-0 bg-card/95 backdrop-blur-sm">
            <CardHeader className="text-center pb-2 pt-8">
              <div className="mx-auto w-16 h-16 bg-gradient-to-br from-slate-800 to-slate-900 dark:from-slate-700 dark:to-slate-800 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
                <KeyRound className="w-8 h-8 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold">Admin Access</CardTitle>
              <CardDescription className="text-muted-foreground">
                Enter your credentials to continue
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6 pb-8">
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-sm font-medium">
                    Username
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="username"
                      type="text"
                      placeholder="Enter admin username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="pl-10 h-12 bg-muted/30 border-border/50 focus:border-slate-500 focus:ring-slate-500"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 h-12 bg-muted/30 border-border/50 focus:border-slate-500 focus:ring-slate-500"
                      required
                    />
                  </div>
                </div>

                {/* Security Notice */}
                <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                  <Shield className="h-5 w-5 text-amber-600 dark:text-amber-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-400">
                      Secure Connection
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-500/80">
                      This session is encrypted and monitored
                    </p>
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 font-medium text-white" 
                  disabled={loading}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Authenticating...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Access Admin Panel
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </form>

              {/* Staff Login Link */}
              <div className="mt-6 pt-6 border-t border-border/50">
                <Button
                  variant="ghost"
                  onClick={() => navigate("/auth")}
                  className="w-full h-10 text-muted-foreground hover:text-foreground hover:bg-muted/50 group"
                >
                  <Activity className="h-4 w-4 mr-2 group-hover:text-primary transition-colors" />
                  Staff Login
                  <ArrowRight className="h-4 w-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Footer */}
          <div className="text-center mt-6 space-y-2">
            <p className="text-xs text-muted-foreground">
              Protected by enterprise-grade security
            </p>
            <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground/60">
              <span>256-bit SSL</span>
              <span>•</span>
              <span>2FA Ready</span>
              <span>•</span>
              <span>Audit Logged</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
