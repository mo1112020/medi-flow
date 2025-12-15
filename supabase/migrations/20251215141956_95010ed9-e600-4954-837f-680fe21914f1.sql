-- Drop the existing insert policy and create a new one that allows receptionists to also insert
DROP POLICY IF EXISTS "Doctors can create requests" ON public.staff_requests;

CREATE POLICY "Doctors and receptionists can create requests" 
ON public.staff_requests 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'doctor'::app_role) OR 
  has_role(auth.uid(), 'receptionist'::app_role) OR 
  has_role(auth.uid(), 'admin'::app_role)
);