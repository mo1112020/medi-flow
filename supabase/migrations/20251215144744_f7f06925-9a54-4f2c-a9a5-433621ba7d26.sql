-- Add to_user_id column to staff_requests for targeting specific users
ALTER TABLE public.staff_requests 
ADD COLUMN to_user_id UUID REFERENCES auth.users(id);

-- Create index for efficient queries
CREATE INDEX idx_staff_requests_to_user_id ON public.staff_requests(to_user_id);

-- Update RLS policy for doctors to view only requests directed to them
DROP POLICY IF EXISTS "Doctors can view requests for their role" ON public.staff_requests;

CREATE POLICY "Doctors can view requests directed to them"
ON public.staff_requests
FOR SELECT
USING (
  (to_role = 'doctor' AND to_user_id = auth.uid() AND has_role(auth.uid(), 'doctor'::app_role))
  OR (to_role = 'doctor' AND to_user_id IS NULL AND has_role(auth.uid(), 'doctor'::app_role))
);

-- Update RLS policy for doctors to update requests directed to them
DROP POLICY IF EXISTS "Doctors can update request status" ON public.staff_requests;

CREATE POLICY "Doctors can update requests directed to them"
ON public.staff_requests
FOR UPDATE
USING (
  (to_role = 'doctor' AND to_user_id = auth.uid() AND has_role(auth.uid(), 'doctor'::app_role))
  OR (to_role = 'doctor' AND to_user_id IS NULL AND has_role(auth.uid(), 'doctor'::app_role))
);