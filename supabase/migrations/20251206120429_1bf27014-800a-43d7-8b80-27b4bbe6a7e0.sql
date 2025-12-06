-- Create staff_requests table for notifications between doctor and staff
CREATE TABLE public.staff_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  from_user_id UUID NOT NULL,
  to_role TEXT NOT NULL CHECK (to_role IN ('receptionist', 'nurse')),
  request_type TEXT NOT NULL CHECK (request_type IN ('ask', 'order', 'info')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('urgent', 'normal')),
  message TEXT NOT NULL,
  patient_id UUID REFERENCES public.patients(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'completed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create patient_vitals table for nurse to record vitals
CREATE TABLE public.patient_vitals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  recorded_by UUID NOT NULL,
  blood_pressure_systolic INTEGER,
  blood_pressure_diastolic INTEGER,
  temperature DECIMAL(4,1),
  pulse INTEGER,
  weight DECIMAL(5,1),
  height DECIMAL(5,1),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create prescriptions table
CREATE TABLE public.prescriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  medication_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL,
  duration TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.staff_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_vitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;

-- RLS for staff_requests
CREATE POLICY "Doctors can create requests"
ON public.staff_requests FOR INSERT
WITH CHECK (has_role(auth.uid(), 'doctor'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Doctors can view their sent requests"
ON public.staff_requests FOR SELECT
USING (from_user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view requests for their role"
ON public.staff_requests FOR SELECT
USING (
  (to_role = 'receptionist' AND has_role(auth.uid(), 'receptionist'::app_role)) OR
  (to_role = 'nurse' AND has_role(auth.uid(), 'nurse'::app_role))
);

CREATE POLICY "Staff can update request status"
ON public.staff_requests FOR UPDATE
USING (
  (to_role = 'receptionist' AND has_role(auth.uid(), 'receptionist'::app_role)) OR
  (to_role = 'nurse' AND has_role(auth.uid(), 'nurse'::app_role)) OR
  has_role(auth.uid(), 'admin'::app_role)
);

-- RLS for patient_vitals
CREATE POLICY "Nurses can record vitals"
ON public.patient_vitals FOR INSERT
WITH CHECK (has_role(auth.uid(), 'nurse'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can view vitals"
ON public.patient_vitals FOR SELECT
USING (auth.uid() IS NOT NULL);

-- RLS for prescriptions
CREATE POLICY "Doctors can create prescriptions"
ON public.prescriptions FOR INSERT
WITH CHECK (has_role(auth.uid(), 'doctor'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can view prescriptions"
ON public.prescriptions FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Enable realtime for staff_requests (for popup notifications)
ALTER PUBLICATION supabase_realtime ADD TABLE public.staff_requests;

-- Add triggers for updated_at
CREATE TRIGGER update_staff_requests_updated_at
BEFORE UPDATE ON public.staff_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();