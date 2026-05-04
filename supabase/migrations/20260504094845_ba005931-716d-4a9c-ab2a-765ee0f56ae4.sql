-- Restrict user_roles SELECT to authenticated users
DROP POLICY IF EXISTS "Allow viewing all user roles" ON public.user_roles;

CREATE POLICY "Authenticated users can view all roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Validate staff_requests.to_user_id matches to_role
CREATE OR REPLACE FUNCTION public.validate_staff_request_target()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.to_user_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = NEW.to_user_id
        AND role::text = NEW.to_role
    ) THEN
      RAISE EXCEPTION 'to_user_id % does not have role %', NEW.to_user_id, NEW.to_role;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_requests_validate_target ON public.staff_requests;
CREATE TRIGGER staff_requests_validate_target
BEFORE INSERT OR UPDATE ON public.staff_requests
FOR EACH ROW
EXECUTE FUNCTION public.validate_staff_request_target();