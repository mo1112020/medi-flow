import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as bcrypt from "https://deno.land/x/bcrypt@v0.4.1/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// HMAC-SHA256 JWT helpers using Web Crypto API
async function createJWT(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = { alg: "HS256", typ: "JWT" };
  const enc = new TextEncoder();

  const headerB64 = btoa(JSON.stringify(header)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const payloadB64 = btoa(JSON.stringify(payload)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const data = `${headerB64}.${payloadB64}`;

  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

  return `${data}.${sigB64}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { username, password } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const jwtSecret = Deno.env.get("ADMIN_JWT_SECRET")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check admin credentials
    const { data: admin, error } = await supabase
      .from("admin_credentials")
      .select("*")
      .eq("username", username)
      .single();

    if (error || !admin) {
      return new Response(
        JSON.stringify({ error: "Invalid credentials" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if password is already bcrypt-hashed (starts with $2)
    const isHashed = admin.password_hash.startsWith("$2");
    let passwordValid = false;

    if (isHashed) {
      passwordValid = await bcrypt.compare(password, admin.password_hash);
    } else {
      // Legacy plaintext comparison — migrate to bcrypt on success
      if (admin.password_hash === password) {
        passwordValid = true;
        const hashed = await bcrypt.hash(password);
        await supabase
          .from("admin_credentials")
          .update({ password_hash: hashed })
          .eq("id", admin.id);
        console.log("Migrated admin password to bcrypt hash");
      }
    }

    if (!passwordValid) {
      return new Response(
        JSON.stringify({ error: "Invalid credentials" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate secure JWT token (1 hour expiry)
    const now = Math.floor(Date.now() / 1000);
    const token = await createJWT(
      { sub: admin.id, username: admin.username, role: "admin", iat: now, exp: now + 3600 },
      jwtSecret
    );

    return new Response(
      JSON.stringify({ success: true, token, username }),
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
