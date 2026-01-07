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
    const { adminToken } = await req.json();

    // Validate admin token
    if (!adminToken || !adminToken.startsWith("YWRtaW4")) {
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

    if (rolesError) {
      console.error("Error fetching user roles:", rolesError);
      throw rolesError;
    }

    // Get all profiles
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, full_name, email, is_online, last_active_at");

    if (profilesError) {
      console.error("Error fetching profiles:", profilesError);
      throw profilesError;
    }

    // Map profiles by user_id for easy lookup
    const profilesMap = new Map(profiles?.map(p => [p.id, p]) || []);

    // Combine user roles with profiles
    const usersWithProfiles = userRoles?.map(role => ({
      ...role,
      profiles: profilesMap.get(role.user_id) || null
    })) || [];

    // Get all nurse shifts for today
    const today = new Date().toISOString().split("T")[0];
    const { data: nurseShifts, error: nurseShiftsError } = await supabase
      .from("nurse_shifts")
      .select("*")
      .gte("start_time", `${today}T00:00:00`)
      .order("start_time", { ascending: false });

    if (nurseShiftsError) {
      console.error("Error fetching nurse shifts:", nurseShiftsError);
      throw nurseShiftsError;
    }

    // Get all receptionist shifts for today
    const { data: receptionistShifts, error: receptionistShiftsError } = await supabase
      .from("receptionist_shifts")
      .select("*")
      .gte("start_time", `${today}T00:00:00`)
      .order("start_time", { ascending: false });

    if (receptionistShiftsError) {
      console.error("Error fetching receptionist shifts:", receptionistShiftsError);
      throw receptionistShiftsError;
    }

    // Combine shifts with role info
    const allShifts = [
      ...(nurseShifts || []).map(s => ({ ...s, staff_id: s.nurse_id, role: 'nurse' })),
      ...(receptionistShifts || []).map(s => ({ ...s, staff_id: s.receptionist_id, role: 'receptionist' }))
    ].sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());

    // Get all doctors
    const { data: doctorsList, error: doctorsError } = await supabase
      .from("doctors")
      .select("id, full_name, specialty, email, contact, user_id")
      .order("full_name");

    if (doctorsError) {
      console.error("Error fetching doctors:", doctorsError);
      throw doctorsError;
    }

    // Get all nurse profiles
    const { data: nursesList, error: nursesError } = await supabase
      .from("nurse_profiles")
      .select("id, user_id, full_name, email, phone, specialization")
      .order("full_name");

    if (nursesError) {
      console.error("Error fetching nurses:", nursesError);
      throw nursesError;
    }

    // Get all receptionist profiles
    const { data: receptionistsList, error: receptionistsError } = await supabase
      .from("receptionist_profiles")
      .select("id, user_id, full_name, email, phone, desk_location")
      .order("full_name");

    if (receptionistsError) {
      console.error("Error fetching receptionists:", receptionistsError);
      throw receptionistsError;
    }

    // Get summary stats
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

    // Count total staff (doctors + nurses + receptionists)
    const totalStaff = totalDoctors + totalNurses + totalReceptionists;

    // Count active shifts (ongoing)
    const activeNurseShifts = nurseShifts?.filter(s => !s.end_time).length || 0;
    const activeReceptionistShifts = receptionistShifts?.filter(s => !s.end_time).length || 0;
    const activeShifts = activeNurseShifts + activeReceptionistShifts;

    // Get recent patients (last 5)
    const { data: recentPatients, error: recentPatientsError } = await supabase
      .from("patients")
      .select("id, full_name, created_at, gender")
      .order("created_at", { ascending: false })
      .limit(5);

    if (recentPatientsError) {
      console.error("Error fetching recent patients:", recentPatientsError);
    }

    // Get appointment statistics
    const { data: allAppointments, error: appointmentsError } = await supabase
      .from("appointments")
      .select("status")
      .eq("appointment_date", today);

    if (appointmentsError) {
      console.error("Error fetching appointments:", appointmentsError);
    }

    const appointmentStats = {
      pending: allAppointments?.filter(a => a.status === "pending").length || 0,
      confirmed: allAppointments?.filter(a => a.status === "confirmed").length || 0,
      completed: allAppointments?.filter(a => a.status === "completed").length || 0,
      cancelled: allAppointments?.filter(a => a.status === "cancelled").length || 0,
      total: allAppointments?.length || 0,
    };

    console.log("Successfully fetched admin data:", {
      usersCount: usersWithProfiles.length,
      shiftsCount: allShifts.length,
      doctorsCount: totalDoctors,
      nursesCount: totalNurses,
      receptionistsCount: totalReceptionists,
      stats: { totalPatients, totalDoctors, todayAppointments, pendingApprovals, totalStaff, activeShifts }
    });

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
          totalDoctors: totalDoctors,
          totalNurses: totalNurses,
          totalReceptionists: totalReceptionists,
          todayAppointments: todayAppointments || 0,
          pendingApprovals: pendingApprovals || 0,
          totalStaff: totalStaff,
          activeShifts: activeShifts,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Admin get users error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});