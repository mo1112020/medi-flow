-- Create nurse_profiles table
CREATE TABLE public.nurse_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  specialization TEXT,
  certifications TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.nurse_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for nurse_profiles
CREATE POLICY "Nurses can view their own profile"
ON public.nurse_profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Nurses can update their own profile"
ON public.nurse_profiles FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all nurse profiles"
ON public.nurse_profiles FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can view nurse profiles"
ON public.nurse_profiles FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Create receptionist_profiles table
CREATE TABLE public.receptionist_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  desk_location TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.receptionist_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for receptionist_profiles
CREATE POLICY "Receptionists can view their own profile"
ON public.receptionist_profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Receptionists can update their own profile"
ON public.receptionist_profiles FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all receptionist profiles"
ON public.receptionist_profiles FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can view receptionist profiles"
ON public.receptionist_profiles FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Add triggers for updated_at
CREATE TRIGGER update_nurse_profiles_updated_at
BEFORE UPDATE ON public.nurse_profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_receptionist_profiles_updated_at
BEFORE UPDATE ON public.receptionist_profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();