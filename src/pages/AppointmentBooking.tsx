import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/Layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  ArrowLeft, 
  Clock, 
  User, 
  Stethoscope, 
  CalendarDays, 
  CheckCircle2, 
  Search,
  Sparkles
} from "lucide-react";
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
  const [patientSearch, setPatientSearch] = useState("");
  const [currentStep, setCurrentStep] = useState(1);

  useEffect(() => {
    fetchDoctors();
    fetchPatients();
  }, []);

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      generateTimeSlots();
    }
  }, [selectedDoctor, selectedDate]);

  // Update current step based on selections
  useEffect(() => {
    if (selectedPatient && selectedDoctor && selectedDate && selectedTime) {
      setCurrentStep(4);
    } else if (selectedPatient && selectedDoctor && selectedDate) {
      setCurrentStep(3);
    } else if (selectedPatient && selectedDoctor) {
      setCurrentStep(2);
    } else if (selectedPatient) {
      setCurrentStep(1);
    }
  }, [selectedPatient, selectedDoctor, selectedDate, selectedTime]);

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

    const dayOfWeek = selectedDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      setTimeSlots([]);
      return;
    }

    const slots: TimeSlot[] = [];
    for (let hour = 10; hour < 17; hour++) {
      const timeString = `${hour.toString().padStart(2, "0")}:00:00`;
      slots.push({ time: timeString, available: true });
    }

    const dateStr = format(selectedDate, "yyyy-MM-dd");
    const { data: appointments } = await supabase
      .from("appointments")
      .select("appointment_time")
      .eq("doctor_id", selectedDoctor.id)
      .eq("appointment_date", dateStr)
      .neq("status", "cancelled");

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
        description: "Please complete all steps to book an appointment",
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
        title: "Appointment Booked!",
        description: `Successfully scheduled for ${format(selectedDate, "MMM d")} at ${selectedTime.slice(0, 5)}`,
      });
      setSelectedTime("");
      generateTimeSlots();
    }
  };

  const filteredPatients = patients.filter(patient =>
    patient.full_name.toLowerCase().includes(patientSearch.toLowerCase())
  );

  const steps = [
    { number: 1, label: "Patient", icon: User, completed: !!selectedPatient },
    { number: 2, label: "Doctor", icon: Stethoscope, completed: !!selectedDoctor },
    { number: 3, label: "Date & Time", icon: CalendarDays, completed: !!selectedDate && !!selectedTime },
    { number: 4, label: "Confirm", icon: CheckCircle2, completed: false },
  ];

  const formatTimeDisplay = (time: string) => {
    const hour = parseInt(time.slice(0, 2));
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour > 12 ? hour - 12 : hour;
    return `${displayHour}:00 ${period}`;
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/appointments")}
              className="rounded-full"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Book Appointment</h1>
              <p className="text-muted-foreground text-sm">Schedule a new appointment in a few steps</p>
            </div>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between max-w-2xl mx-auto">
            {steps.map((step, index) => (
              <div key={step.number} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300",
                      step.completed
                        ? "bg-primary text-primary-foreground"
                        : currentStep >= step.number
                        ? "bg-primary/20 text-primary border-2 border-primary"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {step.completed ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <step.icon className="h-5 w-5" />
                    )}
                  </div>
                  <span className={cn(
                    "text-xs mt-2 font-medium",
                    currentStep >= step.number ? "text-foreground" : "text-muted-foreground"
                  )}>
                    {step.label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      "w-16 lg:w-24 h-1 mx-2 rounded-full transition-all duration-300",
                      step.completed ? "bg-primary" : "bg-muted"
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Patient & Doctor Selection */}
          <div className="lg:col-span-2 space-y-6">
            {/* Patient Selection */}
            <Card className="shadow-lg border-0 bg-card/50 backdrop-blur overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10 border-b">
                <CardTitle className="flex items-center gap-3">
                  <div className={cn(
                    "p-2 rounded-lg",
                    selectedPatient ? "bg-primary text-primary-foreground" : "bg-muted"
                  )}>
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <span>Select Patient</span>
                    {selectedPatient && (
                      <p className="text-sm font-normal text-primary">{selectedPatient.full_name}</p>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search patients..."
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <ScrollArea className="h-[200px]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredPatients.map((patient) => (
                      <button
                        key={patient.id}
                        onClick={() => setSelectedPatient(patient)}
                        className={cn(
                          "p-3 text-left rounded-xl transition-all duration-200 flex items-center gap-3",
                          "hover:scale-[1.02] hover:shadow-md",
                          selectedPatient?.id === patient.id
                            ? "bg-primary text-primary-foreground shadow-lg"
                            : "bg-muted/50 hover:bg-muted"
                        )}
                      >
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold",
                          selectedPatient?.id === patient.id
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-primary/10 text-primary"
                        )}>
                          {patient.full_name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium truncate">{patient.full_name}</span>
                      </button>
                    ))}
                    {filteredPatients.length === 0 && (
                      <p className="text-muted-foreground text-center py-8 col-span-2">
                        No patients found
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Doctor Selection */}
            <Card className="shadow-lg border-0 bg-card/50 backdrop-blur overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10 border-b">
                <CardTitle className="flex items-center gap-3">
                  <div className={cn(
                    "p-2 rounded-lg",
                    selectedDoctor ? "bg-primary text-primary-foreground" : "bg-muted"
                  )}>
                    <Stethoscope className="h-5 w-5" />
                  </div>
                  <div>
                    <span>Select Doctor</span>
                    {selectedDoctor && (
                      <p className="text-sm font-normal text-primary">Dr. {selectedDoctor.full_name}</p>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {doctors.map((doctor) => (
                    <button
                      key={doctor.id}
                      onClick={() => {
                        setSelectedDoctor(doctor);
                        setSelectedTime("");
                      }}
                      className={cn(
                        "p-4 text-left rounded-xl transition-all duration-200",
                        "hover:scale-[1.02] hover:shadow-md",
                        selectedDoctor?.id === doctor.id
                          ? "bg-primary text-primary-foreground shadow-lg"
                          : "bg-muted/50 hover:bg-muted"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className={cn(
                          "w-12 h-12 rounded-full flex items-center justify-center",
                          selectedDoctor?.id === doctor.id
                            ? "bg-primary-foreground/20"
                            : "bg-primary/10"
                        )}>
                          <Stethoscope className={cn(
                            "h-6 w-6",
                            selectedDoctor?.id === doctor.id ? "text-primary-foreground" : "text-primary"
                          )} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">Dr. {doctor.full_name}</p>
                          <Badge 
                            variant={selectedDoctor?.id === doctor.id ? "secondary" : "outline"}
                            className="mt-1 text-xs"
                          >
                            {doctor.specialty}
                          </Badge>
                        </div>
                      </div>
                    </button>
                  ))}
                  {doctors.length === 0 && (
                    <p className="text-muted-foreground text-center py-8 col-span-2">
                      No doctors available
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Date & Time Selection */}
            {selectedDoctor && (
              <Card className="shadow-lg border-0 bg-card/50 backdrop-blur overflow-hidden animate-fade-in">
                <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10 border-b">
                  <CardTitle className="flex items-center gap-3">
                    <div className={cn(
                      "p-2 rounded-lg",
                      selectedDate && selectedTime ? "bg-primary text-primary-foreground" : "bg-muted"
                    )}>
                      <CalendarDays className="h-5 w-5" />
                    </div>
                    <div>
                      <span>Select Date & Time</span>
                      {selectedDate && (
                        <p className="text-sm font-normal text-primary">
                          {format(selectedDate, "EEEE, MMMM d, yyyy")}
                          {selectedTime && ` at ${formatTimeDisplay(selectedTime)}`}
                        </p>
                      )}
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex justify-center">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        disabled={(date) => {
                          const today = new Date(new Date().setHours(0, 0, 0, 0));
                          const dayOfWeek = date.getDay();
                          return date < today || dayOfWeek === 0 || dayOfWeek === 6;
                        }}
                        className={cn("pointer-events-auto rounded-xl border shadow-sm")}
                      />
                    </div>
                    
                    {selectedDate && (
                      <div className="animate-fade-in">
                        <p className="text-sm font-medium text-muted-foreground mb-3">
                          Available slots for {format(selectedDate, "MMM d")}
                        </p>
                        {timeSlots.length === 0 ? (
                          <div className="text-center py-8 text-muted-foreground">
                            <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p>No slots available on weekends</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            {timeSlots.map((slot) => (
                              <button
                                key={slot.time}
                                disabled={!slot.available}
                                onClick={() => setSelectedTime(slot.time)}
                                className={cn(
                                  "p-3 rounded-xl text-sm font-medium transition-all duration-200",
                                  "hover:scale-[1.02]",
                                  !slot.available && "opacity-40 cursor-not-allowed bg-muted line-through",
                                  slot.available && selectedTime !== slot.time && "bg-muted/50 hover:bg-muted hover:shadow",
                                  selectedTime === slot.time && "bg-primary text-primary-foreground shadow-lg"
                                )}
                              >
                                <Clock className="h-4 w-4 inline-block mr-2" />
                                {formatTimeDisplay(slot.time)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-6">
              <Card className={cn(
                "shadow-xl border-0 overflow-hidden transition-all duration-300",
                selectedPatient && selectedDoctor && selectedDate && selectedTime
                  ? "bg-gradient-to-br from-primary/5 via-card to-primary/10"
                  : "bg-card/50 backdrop-blur"
              )}>
                <CardHeader className="border-b bg-gradient-to-r from-primary/10 to-primary/5">
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    Appointment Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  {/* Patient Info */}
                  <div className={cn(
                    "p-4 rounded-xl transition-all duration-300",
                    selectedPatient ? "bg-primary/10" : "bg-muted/50"
                  )}>
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center",
                        selectedPatient ? "bg-primary text-primary-foreground" : "bg-muted"
                      )}>
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Patient</p>
                        <p className="font-semibold">
                          {selectedPatient?.full_name || "Not selected"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Doctor Info */}
                  <div className={cn(
                    "p-4 rounded-xl transition-all duration-300",
                    selectedDoctor ? "bg-primary/10" : "bg-muted/50"
                  )}>
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center",
                        selectedDoctor ? "bg-primary text-primary-foreground" : "bg-muted"
                      )}>
                        <Stethoscope className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Doctor</p>
                        <p className="font-semibold">
                          {selectedDoctor ? `Dr. ${selectedDoctor.full_name}` : "Not selected"}
                        </p>
                        {selectedDoctor && (
                          <Badge variant="outline" className="mt-1 text-xs">
                            {selectedDoctor.specialty}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Date & Time Info */}
                  <div className={cn(
                    "p-4 rounded-xl transition-all duration-300",
                    selectedDate && selectedTime ? "bg-primary/10" : "bg-muted/50"
                  )}>
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center",
                        selectedDate && selectedTime ? "bg-primary text-primary-foreground" : "bg-muted"
                      )}>
                        <CalendarDays className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Date & Time</p>
                        <p className="font-semibold">
                          {selectedDate ? format(selectedDate, "MMM d, yyyy") : "Not selected"}
                        </p>
                        {selectedTime && (
                          <p className="text-sm text-primary font-medium">
                            {formatTimeDisplay(selectedTime)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Book Button */}
                  <Button
                    onClick={bookAppointment}
                    disabled={loading || !selectedPatient || !selectedDoctor || !selectedDate || !selectedTime}
                    className="w-full h-12 text-base font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                    size="lg"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="animate-spin rounded-full h-4 w-4 border-2 border-primary-foreground border-t-transparent" />
                        Booking...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5" />
                        Confirm Appointment
                      </span>
                    )}
                  </Button>

                  {(!selectedPatient || !selectedDoctor || !selectedDate || !selectedTime) && (
                    <p className="text-xs text-muted-foreground text-center">
                      Complete all steps to book the appointment
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AppointmentBooking;