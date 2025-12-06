-- Add payment_status to patients table
ALTER TABLE public.patients 
ADD COLUMN payment_status text NOT NULL DEFAULT 'pending',
ADD COLUMN payment_confirmed_by uuid,
ADD COLUMN payment_confirmed_at timestamp with time zone;

-- Create RLS policy for receptionists to update payment status
CREATE POLICY "Receptionists can update payment status" 
ON public.patients 
FOR UPDATE 
USING (has_role(auth.uid(), 'receptionist'::app_role) OR has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'receptionist'::app_role) OR has_role(auth.uid(), 'admin'::app_role));