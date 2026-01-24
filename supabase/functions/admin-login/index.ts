import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { username, password } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Login attempt for username:", username);

    // Check admin credentials
    const { data: admin, error } = await supabase
      .from("admin_credentials")
      .select("*")
      .eq("username", username)
      .single();

    console.log("Query result - admin:", admin, "error:", error);

    if (error || !admin) {
      console.log("Admin not found or error:", error?.message);
      return new Response(
        JSON.stringify({ error: "Invalid credentials" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Simple password check (in production, use proper hashing)
    console.log("Comparing passwords - stored:", admin.password_hash, "provided:", password);
    if (admin.password_hash !== password) {
      console.log("Password mismatch");
      return new Response(
        JSON.stringify({ error: "Invalid credentials" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate a simple admin token (in production, use JWT)
    const adminToken = btoa(`${username}:${Date.now()}`);

    return new Response(
      JSON.stringify({ success: true, token: adminToken, username }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
