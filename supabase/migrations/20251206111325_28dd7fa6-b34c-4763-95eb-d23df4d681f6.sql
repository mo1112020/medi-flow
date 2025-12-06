-- Add approval status to user_roles table
ALTER TABLE public.user_roles 
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'));

-- Add approved_at and approved_by columns
ALTER TABLE public.user_roles 
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS approved_by UUID;

-- Update existing roles to be approved
UPDATE public.user_roles SET status = 'approved' WHERE status = 'pending';

-- Create admin_credentials table for the separate admin login
CREATE TABLE IF NOT EXISTS public.admin_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_credentials ENABLE ROW LEVEL SECURITY;

-- No one can read admin credentials from client (security)
CREATE POLICY "No client access to admin credentials"
ON public.admin_credentials
FOR ALL
USING (false);

-- Insert default admin (password will be checked server-side)
-- Password: admin123 (stored as plain for edge function comparison, in production use proper hashing)
INSERT INTO public.admin_credentials (username, password_hash)
VALUES ('admin', 'admin123')
ON CONFLICT (username) DO NOTHING;

-- Update user_roles policies to allow viewing pending users for admin check
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

-- Allow viewing all roles (for admin dashboard via edge function)
CREATE POLICY "Allow viewing all user roles"
ON public.user_roles
FOR SELECT
USING (true);

-- Add online_status to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP WITH TIME ZONE;