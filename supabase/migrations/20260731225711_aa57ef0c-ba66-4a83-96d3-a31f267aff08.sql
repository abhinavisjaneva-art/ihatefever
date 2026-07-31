CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.experience_versions (
  label text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.experience_versions TO anon;
GRANT SELECT, INSERT, UPDATE ON public.experience_versions TO authenticated;
GRANT ALL ON public.experience_versions TO service_role;
ALTER TABLE public.experience_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads published" ON public.experience_versions FOR SELECT TO anon, authenticated USING (label = 'published');
CREATE POLICY "admins read all versions" ON public.experience_versions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins write versions" ON public.experience_versions FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins insert versions" ON public.experience_versions FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.experience_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  type text NOT NULL,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.experience_events TO anon, authenticated;
GRANT SELECT ON public.experience_events TO authenticated;
GRANT ALL ON public.experience_events TO service_role;
ALTER TABLE public.experience_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone records events" ON public.experience_events FOR INSERT TO anon, authenticated WITH CHECK (char_length(session_id) BETWEEN 8 AND 64 AND type IN ('visit','begin','complete','yes','no','scene'));
CREATE POLICY "admins read events" ON public.experience_events FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX experience_events_type_idx ON public.experience_events (type, created_at DESC);

INSERT INTO public.experience_versions (label, data) VALUES ('draft', '{}'::jsonb), ('published', '{}'::jsonb);