-- Drop the existing restrictive policy for managing appointments
DROP POLICY IF EXISTS "Admins and receptionists can manage appointments" ON public.appointments;

-- Create separate policies for insert, update, and delete
-- Allow admins, receptionists, doctors, and nurses to create appointments
CREATE POLICY "Staff can create appointments" 
ON public.appointments 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'receptionist'::app_role) OR 
  has_role(auth.uid(), 'doctor'::app_role) OR 
  has_role(auth.uid(), 'nurse'::app_role)
);

-- Allow admins and receptionists to update any appointments
CREATE POLICY "Admins and receptionists can update appointments" 
ON public.appointments 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'receptionist'::app_role)
);

-- Allow admins and receptionists to delete appointments
CREATE POLICY "Admins and receptionists can delete appointments" 
ON public.appointments 
FOR DELETE 
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'receptionist'::app_role)
);