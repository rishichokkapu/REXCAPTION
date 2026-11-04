-- Usage rows are now written only by the server (service role), never by the browser.
ALTER TABLE public.transcription_usage ADD COLUMN source text NOT NULL DEFAULT 'audio';
ALTER TABLE public.transcription_usage ALTER COLUMN status SET DEFAULT 'pending';
DROP POLICY IF EXISTS "Users can record their own transcription usage" ON public.transcription_usage;
REVOKE INSERT, UPDATE, DELETE ON public.transcription_usage FROM authenticated;
REVOKE ALL ON public.transcription_usage FROM anon;
CREATE INDEX IF NOT EXISTS transcription_usage_user_source_idx ON public.transcription_usage (user_id, source, status);

-- Roles live in their own table (owner account = 'admin', unlimited videos).
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Reserves a usage row before calling the transcription service.
-- Video runs are limited to 15 successful runs per account (pending runs from the
-- last 15 minutes are held so parallel uploads can't exceed it). Admins are unlimited.
CREATE OR REPLACE FUNCTION public.begin_transcription(
  _user_id uuid,
  _source text,
  _file_name text,
  _file_bytes bigint,
  _language text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  video_limit constant integer := 15;
  used integer;
  unlimited boolean;
  new_id uuid;
BEGIN
  IF _source NOT IN ('audio', 'video') THEN
    RAISE EXCEPTION 'invalid source %', _source;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text, 0));

  unlimited := public.has_role(_user_id, 'admin');

  SELECT count(*) INTO used
  FROM public.transcription_usage
  WHERE user_id = _user_id
    AND source = 'video'
    AND (status = 'success' OR (status = 'pending' AND created_at > now() - interval '15 minutes'));

  IF _source = 'video' AND NOT unlimited AND used >= video_limit THEN
    RETURN jsonb_build_object('allowed', false, 'used', used, 'limit', video_limit, 'unlimited', false);
  END IF;

  INSERT INTO public.transcription_usage (user_id, source, status, file_name, file_bytes, language)
  VALUES (_user_id, _source, 'pending', left(_file_name, 255), greatest(_file_bytes, 0), _language)
  RETURNING id INTO new_id;

  RETURN jsonb_build_object('allowed', true, 'id', new_id, 'used', used, 'limit', video_limit, 'unlimited', unlimited);
END;
$$;

CREATE OR REPLACE FUNCTION public.finish_transcription(
  _id uuid,
  _status text,
  _error_code text,
  _audio_seconds numeric,
  _language text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _status NOT IN ('success', 'failed') THEN
    RAISE EXCEPTION 'invalid status %', _status;
  END IF;
  UPDATE public.transcription_usage
  SET status = _status,
      error_code = _error_code,
      audio_seconds = coalesce(_audio_seconds, audio_seconds),
      language = coalesce(_language, language)
  WHERE id = _id AND status = 'pending';
END;
$$;

REVOKE ALL ON FUNCTION public.begin_transcription(uuid, text, text, bigint, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finish_transcription(uuid, text, text, numeric, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.begin_transcription(uuid, text, text, bigint, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.finish_transcription(uuid, text, text, numeric, text) TO service_role;