import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, User, Stethoscope } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Doctor {
  id: string;
  full_name: string;
  specialty: string;
  working_hours: string | null;
}

interface Patient {
  id: string;
  full_name: string;
}

interface TimeSlot {
  time: string;
  available: boolean;
}

const AppointmentBooking = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDoctors();
    fetchPatients();
  }, []);

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      generateTimeSlots();
    }
  }, [selectedDoctor, selectedDate]);

  const fetchDoctors = async () => {
    const { data, error } = await supabase
      .from("doctors")
      .select("*")
      .order("full_name");

    if (!error && data) {
      setDoctors(data);
    }
  };

  const fetchPatients = async () => {
    const { data, error } = await supabase
      .from("patients")
      .select("id, full_name")
      .order("full_name");

    if (!error && data) {
      setPatients(data);
    }
  };

  const generateTimeSlots = async () => {
    if (!selectedDoctor || !selectedDate) return;

    // Check if selected date is a weekend (Saturday = 6, Sunday = 0)
    const dayOfWeek = selectedDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      setTimeSlots([]);
      return;
    }

    // Generate time slots from 10 AM to 5 PM (weekdays only)
    const slots: TimeSlot[] = [];
    for (let hour = 10; hour < 17; hour++) {
      const timeString = `${hour.toString().padStart(2, "0")}:00:00`;
      slots.push({ time: timeString, available: true });
    }

    // Check existing appointments
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    const { data: appointments } = await supabase
      .from("appointments")
      .select("appointment_time")
      .eq("doctor_id", selectedDoctor.id)
      .eq("appointment_date", dateStr)
      .neq("status", "cancelled");

    // Mark booked slots as unavailable
    if (appointments) {
      const bookedTimes = new Set(appointments.map((apt) => apt.appointment_time));
      slots.forEach((slot) => {
        if (bookedTimes.has(slot.time)) {
          slot.available = false;
        }
      });
    }

    setTimeSlots(slots);
  };

  const bookAppointment = async () => {
    if (!selectedDoctor || !selectedPatient || !selectedDate || !selectedTime) {
      toast({
        title: "Missing information",
        description: "Please select doctor, patient, date, and time",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase.from("appointments").insert({
      doctor_id: selectedDoctor.id,
      patient_id: selectedPatient.id,
      appointment_date: format(selectedDate, "yyyy-MM-dd"),
      appointment_time: selectedTime,
      status: "pending",
      created_by: user?.id,
    });

    setLoading(false);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to book appointment",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Success",
        description: "Appointment booked successfully",
      });
      // Reset selections
      setSelectedTime("");
      generateTimeSlots();
    }
  };

  return (
    <DashboardLayout>
      <div className="p-8">
        <Button
          variant="ghost"
          onClick={() => navigate("/appointments")}
          className="gap-2 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Appointments
        </Button>

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground">Book Appointment</h1>
          <p className="text-muted-foreground">Schedule a new appointment with available doctors</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Selection */}
          <div className="space-y-6">
            {/* Patient Selection */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Select Patient
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {patients.map((patient) => (
                    <button
                      key={patient.id}
                      onClick={() => setSelectedPatient(patient)}
                      className={cn(
                        "w-full p-3 text-left border rounded-lg transition-all hover:bg-accent",
                        selectedPatient?.id === patient.id
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      )}
                    >
                      {patient.full_name}
                    </button>
                  ))}
                  {patients.length === 0 && (
                    <p className="text-muted-foreground text-center py-4">
                      No patients found
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Doctor Selection */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5" />
                  Select Doctor
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {doctors.map((doctor) => (
                    <button
                      key={doctor.id}
                      onClick={() => {
                        setSelectedDoctor(doctor);
                        setSelectedTime("");
                      }}
                      className={cn(
                        "w-full p-3 text-left border rounded-lg transition-all hover:bg-accent",
                        selectedDoctor?.id === doctor.id
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      )}
                    >
                      <div className="font-semibold">{doctor.full_name}</div>
                      <div className="text-sm text-muted-foreground">{doctor.specialty}</div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Date Selection */}
            {selectedDoctor && (
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Select Date</CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    disabled={(date) => {
                      const today = new Date(new Date().setHours(0, 0, 0, 0));
                      const dayOfWeek = date.getDay();
                      // Disable past dates and weekends (Saturday = 6, Sunday = 0)
                      return date < today || dayOfWeek === 0 || dayOfWeek === 6;
                    }}
                    className={cn("pointer-events-auto")}
                  />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Time Slots & Booking */}
          <div className="space-y-6">
            {selectedDoctor && selectedDate && (
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Available Time Slots
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {format(selectedDate, "EEEE, MMMM d, yyyy")}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-2 max-h-[400px] overflow-y-auto">
                    {timeSlots.map((slot) => (
                      <button
                        key={slot.time}
                        disabled={!slot.available}
                        onClick={() => setSelectedTime(slot.time)}
                        className={cn(
                          "p-2 text-sm rounded-lg border transition-all",
                          !slot.available && "opacity-50 cursor-not-allowed line-through",
                          slot.available && "hover:bg-accent",
                          selectedTime === slot.time && "border-primary bg-primary/5"
                        )}
                      >
                        {slot.time.slice(0, 5)}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {selectedDoctor && selectedDate && selectedTime && selectedPatient && (
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Appointment Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Patient</p>
                    <p className="font-semibold">{selectedPatient.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Doctor</p>
                    <p className="font-semibold">{selectedDoctor.full_name}</p>
                    <Badge variant="outline" className="mt-1">
                      {selectedDoctor.specialty}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Date & Time</p>
                    <p className="font-semibold">
                      {format(selectedDate, "EEEE, MMMM d, yyyy")} at {selectedTime.slice(0, 5)}
                    </p>
                  </div>
                  <Button onClick={bookAppointment} disabled={loading} className="w-full">
                    {loading ? "Booking..." : "Confirm Appointment"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {(!selectedDoctor || !selectedDate) && (
              <Card className="shadow-card">
                <CardContent className="py-12 text-center">
                  <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    Select a doctor and date to view available time slots
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AppointmentBooking;
