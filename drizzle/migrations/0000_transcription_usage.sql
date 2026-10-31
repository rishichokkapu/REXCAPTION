CREATE TABLE public.transcription_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'success',
  error_code text,
  file_name text,
  file_bytes bigint NOT NULL DEFAULT 0,
  audio_seconds numeric NOT NULL DEFAULT 0,
  language text
);

GRANT SELECT, INSERT ON public.transcription_usage TO authenticated;
GRANT ALL ON public.transcription_usage TO service_role;

ALTER TABLE public.transcription_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own transcription usage"
ON public.transcription_usage FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can record their own transcription usage"
ON public.transcription_usage FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE INDEX transcription_usage_user_created_idx ON public.transcription_usage (user_id, created_at DESC);