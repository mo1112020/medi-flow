import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Lock, User, ArrowRight, Activity, KeyRound, AlertTriangle, XCircle, CheckCircle, Eye, EyeOff } from "lucide-react";
import AnimatedMascot, { MascotMood } from "@/components/AnimatedMascot";

const AdminLogin = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>("happy");
  const [loginSuccess, setLoginSuccess] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  // Check if user just logged out
  useEffect(() => {
    const loggedOut = searchParams.get("loggedOut");
    if (loggedOut === "true") {
      setMascotMood("goodbye");
      toast({
        title: "Goodbye, Commander! 👋",
        description: "See you soon!",
      });
      // Reset mood after a few seconds
      setTimeout(() => setMascotMood("happy"), 5000);
    }
  }, [searchParams, toast]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLoginError(null);
    setMascotMood("thinking");

    try {
      const { data, error } = await supabase.functions.invoke("admin-login", {
        body: { username, password },
      });

      if (error) throw error;

      if (data.success) {
        sessionStorage.setItem("adminToken", data.token);
        sessionStorage.setItem("isAdmin", "true");
        setMascotMood("excited");
        setLoginSuccess(true);
        toast({
          title: "Welcome back, Admin! 🎉",
          description: "Successfully logged in to admin panel",
        });
        setTimeout(() => navigate("/admin/dashboard"), 1500);
      } else {
        throw new Error(data.error || "Login failed");
      }
    } catch (error: any) {
      setMascotMood("concerned");
      setLoginError(error.message || "Invalid credentials. Please try again.");
      toast({
        title: "Login Failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
      // Reset mascot mood after a delay
      setTimeout(() => {
        if (!loginSuccess) setMascotMood("neutral");
      }, 3000);
    } finally {
      setLoading(false);
    }
  };

  // Clear error when user starts typing
  const handleInputChange = (setter: (value: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value);
    if (loginError) {
      setLoginError(null);
      setMascotMood("happy");
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Animated Mascot */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-12 flex-col justify-between relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,rgba(59,130,246,0.1),transparent_50%)]" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_80%,rgba(139,92,246,0.1),transparent_50%)]" />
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

        <div className="relative z-10 flex-1 flex flex-col items-center justify-center">
          <AnimatedMascot variant="admin" mood={mascotMood} />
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

          <Card className={`shadow-2xl border-0 bg-card/95 backdrop-blur-sm transition-all duration-300 ${
            loginError ? 'ring-2 ring-red-500/50 animate-[shake_0.5s_ease-in-out]' : ''
          } ${loginSuccess ? 'ring-2 ring-green-500/50' : ''}`}>
            <CardHeader className="text-center pb-2 pt-8">
              <div className={`mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg transition-all duration-300 ${
                loginError 
                  ? 'bg-gradient-to-br from-red-500 to-red-600' 
                  : loginSuccess 
                    ? 'bg-gradient-to-br from-green-500 to-green-600'
                    : 'bg-gradient-to-br from-slate-800 to-slate-900 dark:from-slate-700 dark:to-slate-800'
              }`}>
                {loginError ? (
                  <XCircle className="w-8 h-8 text-white animate-[pulse_0.5s_ease-in-out]" />
                ) : loginSuccess ? (
                  <CheckCircle className="w-8 h-8 text-white animate-[scale-in_0.3s_ease-out]" />
                ) : (
                  <KeyRound className="w-8 h-8 text-white" />
                )}
              </div>
              <CardTitle className={`text-2xl font-bold transition-colors duration-300 ${
                loginError ? 'text-red-600 dark:text-red-400' : loginSuccess ? 'text-green-600 dark:text-green-400' : ''
              }`}>
                {loginError ? 'Access Denied' : loginSuccess ? 'Welcome Back!' : 'Admin Access'}
              </CardTitle>
              <CardDescription className={`transition-colors duration-300 ${
                loginError ? 'text-red-500/80' : loginSuccess ? 'text-green-500/80' : 'text-muted-foreground'
              }`}>
                {loginError 
                  ? "The credentials you entered don't match our records" 
                  : loginSuccess 
                    ? 'Redirecting to your dashboard...'
                    : 'Enter your credentials to continue'}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6 pb-8">
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-sm font-medium">
                    Username
                  </Label>
                  <div className="relative">
                    <User className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                      loginError ? 'text-red-500' : 'text-muted-foreground'
                    }`} />
                    <Input
                      id="username"
                      type="text"
                      placeholder="Enter admin username"
                      value={username}
                      onChange={handleInputChange(setUsername)}
                      className={`pl-10 h-12 transition-all duration-200 ${
                        loginError 
                          ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500' 
                          : 'bg-muted/30 border-border/50 focus:border-slate-500 focus:ring-slate-500'
                      }`}
                      required
                      disabled={loginSuccess}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                      loginError ? 'text-red-500' : 'text-muted-foreground'
                    }`} />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={handleInputChange(setPassword)}
                      className={`pl-10 pr-10 h-12 transition-all duration-200 ${
                        loginError 
                          ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500' 
                          : 'bg-muted/30 border-border/50 focus:border-slate-500 focus:ring-slate-500'
                      }`}
                      required
                      disabled={loginSuccess}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me Checkbox */}
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="admin-remember-me" 
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked === true)}
                    disabled={loginSuccess}
                  />
                  <Label 
                    htmlFor="admin-remember-me" 
                    className="text-sm font-medium cursor-pointer text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Remember me
                  </Label>
                </div>

                {/* Error Message */}
                {loginError && (
                  <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-800 animate-[fade-in_0.3s_ease-out]">
                    <XCircle className="h-5 w-5 text-red-600 dark:text-red-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-red-800 dark:text-red-400">
                        Authentication Failed
                      </p>
                      <p className="text-xs text-red-700 dark:text-red-500/80">
                        {loginError}
                      </p>
                    </div>
                  </div>
                )}

                {/* Success Message */}
                {loginSuccess && (
                  <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800 animate-[fade-in_0.3s_ease-out]">
                    <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-green-800 dark:text-green-400">
                        Login Successful! 🎉
                      </p>
                      <p className="text-xs text-green-700 dark:text-green-500/80">
                        Preparing your admin dashboard...
                      </p>
                    </div>
                  </div>
                )}

                {/* Security Notice - Only show when no error/success */}
                {!loginError && !loginSuccess && (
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
                )}

                <Button 
                  type="submit" 
                  className={`w-full h-12 font-medium text-white transition-all duration-300 ${
                    loginError 
                      ? 'bg-red-600 hover:bg-red-700' 
                      : loginSuccess 
                        ? 'bg-green-600 hover:bg-green-700'
                        : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700'
                  }`}
                  disabled={loading || loginSuccess}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Authenticating...
                    </span>
                  ) : loginSuccess ? (
                    <span className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Access Granted
                    </span>
                  ) : loginError ? (
                    <span className="flex items-center gap-2">
                      Try Again
                      <ArrowRight className="h-4 w-4" />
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
                  disabled={loginSuccess}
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

      {/* Shake Animation */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-4px); }
          20%, 40%, 60%, 80% { transform: translateX(4px); }
        }
      `}</style>
    </div>
  );
};

export default AdminLogin;
