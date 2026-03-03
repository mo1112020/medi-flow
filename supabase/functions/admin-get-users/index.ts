import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// HMAC-SHA256 JWT verification using Web Crypto API
async function verifyJWT(token: string, secret: string): Promise<Record<string, unknown> | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]
    );

    const data = `${parts[0]}.${parts[1]}`;
    const sig = Uint8Array.from(atob(parts[2].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const valid = await crypto.subtle.verify("HMAC", key, sig, enc.encode(data));
    if (!valid) return null;

    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (payload.role !== "admin") return null;

    return payload;
  } catch {
    return null;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { adminToken } = await req.json();
    const jwtSecret = Deno.env.get("ADMIN_JWT_SECRET")!;

    const claims = await verifyJWT(adminToken, jwtSecret);
    if (!claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all user roles
    const { data: userRoles, error: rolesError } = await supabase
      .from("user_roles")
      .select("*")
      .order("created_at", { ascending: false });

    if (rolesError) throw rolesError;

    // Get all profiles
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, full_name, email, is_online, last_active_at");

    if (profilesError) throw profilesError;

    const profilesMap = new Map(profiles?.map(p => [p.id, p]) || []);
    const usersWithProfiles = userRoles?.map(role => ({
      ...role,
      profiles: profilesMap.get(role.user_id) || null
    })) || [];

    const today = new Date().toISOString().split("T")[0];

    const { data: nurseShifts, error: nurseShiftsError } = await supabase
      .from("nurse_shifts")
      .select("*")
      .gte("start_time", `${today}T00:00:00`)
      .order("start_time", { ascending: false });

    if (nurseShiftsError) throw nurseShiftsError;

    const { data: receptionistShifts, error: receptionistShiftsError } = await supabase
      .from("receptionist_shifts")
      .select("*")
      .gte("start_time", `${today}T00:00:00`)
      .order("start_time", { ascending: false });

    if (receptionistShiftsError) throw receptionistShiftsError;

    const allShifts = [
      ...(nurseShifts || []).map(s => ({ ...s, staff_id: s.nurse_id, role: 'nurse' })),
      ...(receptionistShifts || []).map(s => ({ ...s, staff_id: s.receptionist_id, role: 'receptionist' }))
    ].sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());

    const { data: doctorsList, error: doctorsError } = await supabase
      .from("doctors")
      .select("id, full_name, specialty, email, contact, user_id")
      .order("full_name");
    if (doctorsError) throw doctorsError;

    const { data: nursesList, error: nursesError } = await supabase
      .from("nurse_profiles")
      .select("id, user_id, full_name, email, phone, specialization")
      .order("full_name");
    if (nursesError) throw nursesError;

    const { data: receptionistsList, error: receptionistsError } = await supabase
      .from("receptionist_profiles")
      .select("id, user_id, full_name, email, phone, desk_location")
      .order("full_name");
    if (receptionistsError) throw receptionistsError;

    const { count: totalPatients } = await supabase
      .from("patients")
      .select("*", { count: "exact", head: true });

    const totalDoctors = doctorsList?.length || 0;
    const totalNurses = nursesList?.length || 0;
    const totalReceptionists = receptionistsList?.length || 0;

    const { count: todayAppointments } = await supabase
      .from("appointments")
      .select("*", { count: "exact", head: true })
      .eq("appointment_date", today);

    const { count: pendingApprovals } = await supabase
      .from("user_roles")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending");

    const totalStaff = totalDoctors + totalNurses + totalReceptionists;
    const activeNurseShifts = nurseShifts?.filter(s => !s.end_time).length || 0;
    const activeReceptionistShifts = receptionistShifts?.filter(s => !s.end_time).length || 0;
    const activeShifts = activeNurseShifts + activeReceptionistShifts;

    const { data: recentPatients } = await supabase
      .from("patients")
      .select("id, full_name, created_at, gender")
      .order("created_at", { ascending: false })
      .limit(5);

    const { data: allAppointments } = await supabase
      .from("appointments")
      .select("status")
      .eq("appointment_date", today);

    const appointmentStats = {
      pending: allAppointments?.filter(a => a.status === "pending").length || 0,
      confirmed: allAppointments?.filter(a => a.status === "confirmed").length || 0,
      completed: allAppointments?.filter(a => a.status === "completed").length || 0,
      cancelled: allAppointments?.filter(a => a.status === "cancelled").length || 0,
      total: allAppointments?.length || 0,
    };

    return new Response(
      JSON.stringify({
        users: usersWithProfiles,
        shifts: allShifts,
        doctors: doctorsList || [],
        nurses: nursesList || [],
        receptionists: receptionistsList || [],
        recentPatients: recentPatients || [],
        appointmentStats,
        stats: {
          totalPatients: totalPatients || 0,
          totalDoctors,
          totalNurses,
          totalReceptionists,
          todayAppointments: todayAppointments || 0,
          pendingApprovals: pendingApprovals || 0,
          totalStaff,
          activeShifts,
        },
      }),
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
