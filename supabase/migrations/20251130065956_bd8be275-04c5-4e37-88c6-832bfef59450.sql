-- Create nurse_shifts table for shift tracking
CREATE TABLE public.nurse_shifts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nurse_id UUID NOT NULL,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.nurse_shifts ENABLE ROW LEVEL SECURITY;

-- Nurses can view their own shifts
CREATE POLICY "Nurses can view their own shifts"
ON public.nurse_shifts
FOR SELECT
USING (auth.uid() = nurse_id);

-- Nurses can create their own shifts
CREATE POLICY "Nurses can create their own shifts"
ON public.nurse_shifts
FOR INSERT
WITH CHECK (auth.uid() = nurse_id);

-- Nurses can update their own shifts
CREATE POLICY "Nurses can update their own shifts"
ON public.nurse_shifts
FOR UPDATE
USING (auth.uid() = nurse_id);

-- Admins can view all shifts
CREATE POLICY "Admins can view all shifts"
ON public.nurse_shifts
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add updated_at trigger
CREATE TRIGGER update_nurse_shifts_updated_at
BEFORE UPDATE ON public.nurse_shifts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Allow users to insert their own role during signup
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;

CREATE POLICY "Users can insert their own role on signup"
ON public.user_roles
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles"
ON public.user_roles
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));