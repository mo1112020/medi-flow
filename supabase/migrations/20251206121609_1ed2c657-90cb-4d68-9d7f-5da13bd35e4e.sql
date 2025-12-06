-- Drop existing INSERT policy for patients
DROP POLICY IF EXISTS "Admins, receptionists, and nurses can insert patients" ON public.patients;

-- Create new INSERT policy that includes doctors
CREATE POLICY "Admins, doctors, receptionists, and nurses can insert patients" 
ON public.patients 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'doctor'::app_role) OR 
  has_role(auth.uid(), 'receptionist'::app_role) OR 
  has_role(auth.uid(), 'nurse'::app_role)
);