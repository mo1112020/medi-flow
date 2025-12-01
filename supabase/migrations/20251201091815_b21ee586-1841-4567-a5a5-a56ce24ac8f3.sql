-- Allow nurses to insert patients as well
DROP POLICY IF EXISTS "Admins and receptionists can insert patients" ON public.patients;

CREATE POLICY "Admins, receptionists, and nurses can insert patients" 
ON public.patients 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'receptionist'::app_role)
  OR has_role(auth.uid(), 'nurse'::app_role)
);

-- Also allow nurses to update patients
DROP POLICY IF EXISTS "Admins and receptionists can update patients" ON public.patients;

CREATE POLICY "Admins, receptionists, and nurses can update patients" 
ON public.patients 
FOR UPDATE 
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'receptionist'::app_role)
  OR has_role(auth.uid(), 'nurse'::app_role)
);