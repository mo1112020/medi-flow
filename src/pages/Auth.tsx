import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Activity, Mail, Lock, User, Stethoscope, UserCog, Heart, ArrowRight, Clock, Shield, XCircle, CheckCircle, UserPlus, Eye, EyeOff } from "lucide-react";
import AnimatedMascot, { MascotMood } from "@/components/AnimatedMascot";
import { toast } from "sonner";
import { User as SupabaseUser, Session } from "@supabase/supabase-js";

const Auth = () => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"doctor" | "receptionist" | "nurse">("doctor");
  const [mascotMood, setMascotMood] = useState<MascotMood>("happy");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<{ type: "login" | "signup"; message: string } | null>(null);
  const [rejected, setRejected] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Check if user just logged out
  useEffect(() => {
    const loggedOut = searchParams.get("loggedOut");
    if (loggedOut === "true") {
      setMascotMood("goodbye");
      toast.success("Goodbye! See you soon! 👋");
      // Reset mood after a few seconds
      setTimeout(() => setMascotMood("happy"), 5000);
    }
  }, [searchParams]);

  const redirectToDashboard = async (userId: string) => {
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role, status")
      .eq("user_id", userId)
      .maybeSingle();

    if (!roleData) return;

    if (roleData.status === "pending") {
      navigate("/pending-approval");
    } else if (roleData.status === "approved") {
      switch (roleData.role) {
        case "doctor":
          navigate("/doctor-dashboard");
          break;
        case "nurse":
          navigate("/nurse-dashboard");
          break;
        case "receptionist":
          navigate("/receptionist-dashboard");
          break;
        case "admin":
          navigate("/admin/dashboard");
          break;
        default:
          navigate("/");
      }
    } else if (roleData.status === "rejected") {
      setAuthSuccess(null);
      setRejected(true);
      setMascotMood("concerned");
      await supabase.auth.signOut();
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session) {
          setTimeout(() => {
            redirectToDashboard(session.user.id);
          }, 0);
        }
      }
    );

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session) {
        redirectToDashboard(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Clear error when user starts typing
  const handleInputChange = (setter: (value: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value);
    if (authError) {
      setAuthError(null);
      setMascotMood("happy");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    setAuthSuccess(null);
    setRejected(false);
    setMascotMood("thinking");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMascotMood("concerned");
      setAuthError(error.message);
      toast.error(error.message);
      setTimeout(() => {
        if (!authSuccess) setMascotMood("neutral");
      }, 3000);
    } else {
      setMascotMood("excited");
      setAuthSuccess({ type: "login", message: "Welcome back!" });
      toast.success("Logged in successfully!");
    }
    setLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    setAuthSuccess(null);
    setMascotMood("thinking");

    const redirectUrl = `${window.location.origin}/`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      setMascotMood("concerned");
      setAuthError(error.message);
      toast.error(error.message);
      setTimeout(() => {
        if (!authSuccess) setMascotMood("neutral");
      }, 3000);
    } else if (data.user) {
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({ user_id: data.user.id, role });

      if (roleError) {
        setMascotMood("concerned");
        setAuthError("Error assigning role. Please contact admin.");
        toast.error("Error assigning role. Please contact admin.");
      } else {
        setMascotMood("excited");
        setAuthSuccess({ type: "signup", message: `Welcome to the team, ${fullName}!` });
        toast.success("Account created successfully!");
      }
    }
    setLoading(false);
  };

  const getRoleIcon = (roleType: string) => {
    switch (roleType) {
      case "doctor":
        return <Stethoscope className="h-4 w-4" />;
      case "receptionist":
        return <UserCog className="h-4 w-4" />;
      case "nurse":
        return <Heart className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getCardHeaderIcon = () => {
    if (rejected) return <Shield className="w-8 h-8 text-white animate-[pulse_0.5s_ease-in-out]" />;
    if (authError) return <XCircle className="w-8 h-8 text-white animate-[pulse_0.5s_ease-in-out]" />;
    if (authSuccess) return <CheckCircle className="w-8 h-8 text-white animate-[scale-in_0.3s_ease-out]" />;
    return <Activity className="w-8 h-8 text-primary-foreground" />;
  };

  const getCardHeaderStyle = () => {
    if (rejected) return 'bg-gradient-to-br from-orange-500 to-orange-700';
    if (authError) return 'bg-gradient-to-br from-red-500 to-red-600';
    if (authSuccess) return 'bg-gradient-to-br from-green-500 to-green-600';
    return 'bg-primary';
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branding & Features */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary via-primary/90 to-primary/80 p-12 flex-col justify-between relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-white rounded-full blur-3xl" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
              <Activity className="h-8 w-8 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">MediFlow</span>
          </div>
          <p className="text-white/80 text-lg">
            Clinic Management System
          </p>
        </div>

        <div className="relative z-10 flex-1 flex flex-col items-center justify-center">
          <AnimatedMascot variant="staff" mood={mascotMood} />
        </div>

        <div className="relative z-10">
          <p className="text-white/60 text-sm">
            © 2024 MediFlow. Trusted by 500+ clinics worldwide.
          </p>
        </div>
      </div>

      {/* Right Side - Auth Forms */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-gradient-to-br from-background via-muted/20 to-background">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="bg-primary p-3 rounded-xl">
              <Activity className="h-8 w-8 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold">MediFlow</span>
          </div>

          <Card className={`shadow-xl border-0 bg-card/80 backdrop-blur-sm transition-all duration-300 ${
            rejected ? 'ring-2 ring-orange-500/50 animate-[shake_0.5s_ease-in-out]' :
            authError ? 'ring-2 ring-red-500/50 animate-[shake_0.5s_ease-in-out]' : ''
          } ${authSuccess ? 'ring-2 ring-green-500/50' : ''}`}>
            <CardHeader className="text-center pb-2">
              <div className={`mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg transition-all duration-300 ${getCardHeaderStyle()}`}>
                {getCardHeaderIcon()}
              </div>
              <CardTitle className={`text-2xl font-bold transition-colors duration-300 ${
                rejected ? 'text-orange-600 dark:text-orange-400' :
                authError ? 'text-red-600 dark:text-red-400' : authSuccess ? 'text-green-600 dark:text-green-400' : ''
              }`}>
                {rejected
                  ? 'Account Rejected'
                  : authError 
                    ? 'Oops! Something went wrong' 
                    : authSuccess 
                      ? authSuccess.type === 'signup' ? 'Account Created!' : 'Welcome Back!'
                      : 'Welcome Back'}
              </CardTitle>
              <CardDescription className={`transition-colors duration-300 ${
                rejected ? 'text-orange-500/80' :
                authError ? 'text-red-500/80' : authSuccess ? 'text-green-500/80' : 'text-muted-foreground'
              }`}>
                {rejected
                  ? 'Your account has been rejected by an administrator'
                  : authError 
                    ? "Let's try that again"
                    : authSuccess 
                      ? authSuccess.message
                      : 'Sign in to access your dashboard'}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-muted/50">
                  <TabsTrigger 
                    value="login" 
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                    onClick={() => { setAuthError(null); setAuthSuccess(null); setMascotMood("happy"); }}
                  >
                    Login
                  </TabsTrigger>
                  <TabsTrigger 
                    value="signup"
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                    onClick={() => { setAuthError(null); setAuthSuccess(null); setMascotMood("happy"); }}
                  >
                    Sign Up
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="space-y-0">
                  {rejected && (
                    <div className="flex items-start gap-3 p-4 mb-4 bg-orange-50 dark:bg-orange-950/30 rounded-lg border border-orange-300 dark:border-orange-800 animate-[fade-in_0.3s_ease-out]">
                      <Shield className="h-5 w-5 text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-orange-800 dark:text-orange-300">
                          Account Rejected
                        </p>
                        <p className="text-xs text-orange-700 dark:text-orange-400/80 mt-1">
                          Your registration was reviewed and rejected by an administrator. Please contact the clinic for more information.
                        </p>
                      </div>
                    </div>
                  )}
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="login-email" className="text-sm font-medium">
                        Email Address
                      </Label>
                      <div className="relative">
                        <Mail className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                          authError ? 'text-red-500' : 'text-muted-foreground'
                        }`} />
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="doctor@clinic.com"
                          value={email}
                          onChange={handleInputChange(setEmail)}
                          className={`pl-10 h-11 transition-all duration-200 ${
                            authError 
                              ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500' 
                              : 'bg-background/50 border-border/50 focus:border-primary'
                          }`}
                          required
                          disabled={!!authSuccess}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password" className="text-sm font-medium">
                        Password
                      </Label>
                      <div className="relative">
                        <Lock className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                          authError ? 'text-red-500' : 'text-muted-foreground'
                        }`} />
                        <Input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={password}
                          onChange={handleInputChange(setPassword)}
                          className={`pl-10 pr-10 h-11 transition-all duration-200 ${
                            authError 
                              ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500' 
                              : 'bg-background/50 border-border/50 focus:border-primary'
                          }`}
                          required
                          disabled={!!authSuccess}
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
                        id="remember-me" 
                        checked={rememberMe}
                        onCheckedChange={(checked) => setRememberMe(checked === true)}
                        disabled={!!authSuccess}
                      />
                      <Label 
                        htmlFor="remember-me" 
                        className="text-sm font-medium cursor-pointer text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Remember me
                      </Label>
                    </div>

                    {/* Error Message */}
                    {authError && (
                      <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-800 animate-[fade-in_0.3s_ease-out]">
                        <XCircle className="h-5 w-5 text-red-600 dark:text-red-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-red-800 dark:text-red-400">
                            Authentication Failed
                          </p>
                          <p className="text-xs text-red-700 dark:text-red-500/80">
                            {authError}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Success Message */}
                    {authSuccess && authSuccess.type === "login" && (
                      <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800 animate-[fade-in_0.3s_ease-out]">
                        <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-green-800 dark:text-green-400">
                            Login Successful! 🎉
                          </p>
                          <p className="text-xs text-green-700 dark:text-green-500/80">
                            Redirecting to your dashboard...
                          </p>
                        </div>
                      </div>
                    )}

                    <Button 
                      type="submit" 
                      className={`w-full h-11 font-medium transition-all duration-300 ${
                        authError 
                          ? 'bg-red-600 hover:bg-red-700 text-white' 
                          : authSuccess && authSuccess.type === "login"
                            ? 'bg-green-600 hover:bg-green-700 text-white'
                            : 'bg-primary hover:bg-primary/90'
                      }`}
                      disabled={loading || !!authSuccess}
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                          Signing in...
                        </span>
                      ) : authSuccess && authSuccess.type === "login" ? (
                        <span className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" />
                          Success!
                        </span>
                      ) : authError ? (
                        <span className="flex items-center gap-2">
                          Try Again
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          Sign In
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </form>
                </TabsContent>
                
                <TabsContent value="signup" className="space-y-0">
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-name" className="text-sm font-medium">
                        Full Name
                      </Label>
                      <div className="relative">
                        <User className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                          authError ? 'text-red-500' : 'text-muted-foreground'
                        }`} />
                        <Input
                          id="signup-name"
                          type="text"
                          placeholder="Dr. John Smith"
                          value={fullName}
                          onChange={handleInputChange(setFullName)}
                          className={`pl-10 h-11 transition-all duration-200 ${
                            authError 
                              ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500' 
                              : 'bg-background/50 border-border/50 focus:border-primary'
                          }`}
                          required
                          disabled={!!authSuccess}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email" className="text-sm font-medium">
                        Email Address
                      </Label>
                      <div className="relative">
                        <Mail className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                          authError ? 'text-red-500' : 'text-muted-foreground'
                        }`} />
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="doctor@clinic.com"
                          value={email}
                          onChange={handleInputChange(setEmail)}
                          className={`pl-10 h-11 transition-all duration-200 ${
                            authError 
                              ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500' 
                              : 'bg-background/50 border-border/50 focus:border-primary'
                          }`}
                          required
                          disabled={!!authSuccess}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password" className="text-sm font-medium">
                        Password
                      </Label>
                      <div className="relative">
                        <Lock className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                          authError ? 'text-red-500' : 'text-muted-foreground'
                        }`} />
                        <Input
                          id="signup-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={password}
                          onChange={handleInputChange(setPassword)}
                          className={`pl-10 pr-10 h-11 transition-all duration-200 ${
                            authError 
                              ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500' 
                              : 'bg-background/50 border-border/50 focus:border-primary'
                          }`}
                          required
                          disabled={!!authSuccess}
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
                    <div className="space-y-2">
                      <Label htmlFor="signup-role" className="text-sm font-medium">
                        Select Your Role
                      </Label>
                      <Select value={role} onValueChange={(value: any) => setRole(value)} disabled={!!authSuccess}>
                        <SelectTrigger 
                          id="signup-role" 
                          className={`h-11 transition-all duration-200 ${
                            authError 
                              ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800' 
                              : 'bg-background/50 border-border/50'
                          }`}
                        >
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="doctor">
                            <div className="flex items-center gap-2">
                              <Stethoscope className="h-4 w-4 text-primary" />
                              <span>Doctor</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="receptionist">
                            <div className="flex items-center gap-2">
                              <UserCog className="h-4 w-4 text-primary" />
                              <span>Receptionist</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="nurse">
                            <div className="flex items-center gap-2">
                              <Heart className="h-4 w-4 text-primary" />
                              <span>Nurse</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Error Message */}
                    {authError && (
                      <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-800 animate-[fade-in_0.3s_ease-out]">
                        <XCircle className="h-5 w-5 text-red-600 dark:text-red-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-red-800 dark:text-red-400">
                            Registration Failed
                          </p>
                          <p className="text-xs text-red-700 dark:text-red-500/80">
                            {authError}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Success Message */}
                    {authSuccess && authSuccess.type === "signup" && (
                      <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800 animate-[fade-in_0.3s_ease-out]">
                        <UserPlus className="h-5 w-5 text-green-600 dark:text-green-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-green-800 dark:text-green-400">
                            Account Created! 🎉
                          </p>
                          <p className="text-xs text-green-700 dark:text-green-500/80">
                            Waiting for admin approval...
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Role Preview - Only show when no error/success */}
                    {!authError && !authSuccess && (
                      <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border border-border/50">
                        <div className="bg-primary/10 p-2 rounded-lg">
                          {getRoleIcon(role)}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium capitalize">{role}</p>
                          <p className="text-xs text-muted-foreground">
                            Requires admin approval
                          </p>
                        </div>
                        <Clock className="h-4 w-4 text-warning" />
                      </div>
                    )}

                    <Button 
                      type="submit" 
                      className={`w-full h-11 font-medium transition-all duration-300 ${
                        authError 
                          ? 'bg-red-600 hover:bg-red-700 text-white' 
                          : authSuccess && authSuccess.type === "signup"
                            ? 'bg-green-600 hover:bg-green-700 text-white'
                            : 'bg-primary hover:bg-primary/90'
                      }`}
                      disabled={loading || !!authSuccess}
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                          Creating account...
                        </span>
                      ) : authSuccess && authSuccess.type === "signup" ? (
                        <span className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" />
                          Account Created!
                        </span>
                      ) : authError ? (
                        <span className="flex items-center gap-2">
                          Try Again
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          Create Account
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>

              {/* Admin Login Link */}
              <div className="mt-6 pt-6 border-t border-border/50">
                <Button
                  variant="ghost"
                  onClick={() => navigate("/admin")}
                  className="w-full h-10 text-muted-foreground hover:text-foreground hover:bg-muted/50 group"
                  disabled={!!authSuccess}
                >
                  <Shield className="h-4 w-4 mr-2 group-hover:text-primary transition-colors" />
                  Admin Login
                  <ArrowRight className="h-4 w-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Footer */}
          <p className="text-center text-xs text-muted-foreground mt-6">
            By signing in, you agree to our Terms of Service and Privacy Policy
          </p>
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

export default Auth;
