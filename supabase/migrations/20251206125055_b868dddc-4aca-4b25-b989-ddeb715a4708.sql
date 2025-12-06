-- Create receptionist_shifts table
CREATE TABLE public.receptionist_shifts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  receptionist_id UUID NOT NULL,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.receptionist_shifts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Receptionists can view their own shifts"
ON public.receptionist_shifts
FOR SELECT
USING (auth.uid() = receptionist_id);

CREATE POLICY "Receptionists can create their own shifts"
ON public.receptionist_shifts
FOR INSERT
WITH CHECK (auth.uid() = receptionist_id);

CREATE POLICY "Receptionists can update their own shifts"
ON public.receptionist_shifts
FOR UPDATE
USING (auth.uid() = receptionist_id);

CREATE POLICY "Admins can view all receptionist shifts"
ON public.receptionist_shifts
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));