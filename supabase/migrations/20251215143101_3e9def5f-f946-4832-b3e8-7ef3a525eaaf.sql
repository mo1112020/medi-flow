-- 1) Allow 'note' as a valid request_type
ALTER TABLE public.staff_requests
  DROP CONSTRAINT IF EXISTS staff_requests_request_type_check;

ALTER TABLE public.staff_requests
  ADD CONSTRAINT staff_requests_request_type_check
  CHECK (request_type = ANY (ARRAY['ask'::text, 'order'::text, 'info'::text, 'note'::text]));

-- 2) Allow 'doctor' as a valid to_role
ALTER TABLE public.staff_requests
  DROP CONSTRAINT IF EXISTS staff_requests_to_role_check;

ALTER TABLE public.staff_requests
  ADD CONSTRAINT staff_requests_to_role_check
  CHECK (to_role = ANY (ARRAY['receptionist'::text, 'nurse'::text, 'doctor'::text]));

-- 3) Policy: Doctors can view requests sent to them
DROP POLICY IF EXISTS "Doctors can view requests for their role" ON public.staff_requests;
CREATE POLICY "Doctors can view requests for their role"
ON public.staff_requests
FOR SELECT
USING (
  (to_role = 'doctor'::text) AND has_role(auth.uid(), 'doctor'::app_role)
);

-- 4) Policy: Doctors can acknowledge/update requests sent to them
DROP POLICY IF EXISTS "Doctors can update request status" ON public.staff_requests;
CREATE POLICY "Doctors can update request status"
ON public.staff_requests
FOR UPDATE
USING (
  (to_role = 'doctor'::text) AND has_role(auth.uid(), 'doctor'::app_role)
);