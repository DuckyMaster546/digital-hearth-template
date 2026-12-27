-- ======================================================================
-- Digital Hearth - 01_schema.sql
-- Creates every table, helper function, trigger and access rule.
-- Run this first in the Supabase SQL editor, then setup/02_storage.sql.
--
-- The two people are stored as 'partner_a' (admin) and 'partner_b'.
-- Their display names come from src/config/hearth.ts, not the database.
--
-- Access is limited to accounts listed in public.user_roles. The signup
-- trigger only ever creates two profiles, so you never paste user IDs
-- anywhere. Still turn OFF public sign-ups (see README) before sharing.
-- ======================================================================

-- ============ profiles & roles ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY,
  person TEXT NOT NULL UNIQUE CHECK (person IN ('partner_a','partner_b')),
  display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles readable by members" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());

CREATE TYPE public.app_role AS ENUM ('admin','member');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "roles readable by members" ON public.user_roles FOR SELECT TO authenticated USING (true);

-- True when the signed-in user is one of the two hearth accounts.
CREATE OR REPLACE FUNCTION public.is_hearth_member()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = (SELECT auth.uid()))
$$;
REVOKE ALL ON FUNCTION public.is_hearth_member() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_hearth_member() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.person_of(_user_id UUID)
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT person FROM public.profiles WHERE id = _user_id
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  claimed TEXT := lower(coalesce(NEW.raw_user_meta_data->>'person',''));
BEGIN
  -- Honour an explicit person in the user metadata when that slot is free,
  -- otherwise take the first free slot. A third account is refused.
  IF claimed NOT IN ('partner_a','partner_b')
     OR EXISTS (SELECT 1 FROM public.profiles WHERE person = claimed) THEN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE person = 'partner_a') THEN
      claimed := 'partner_a';
    ELSIF NOT EXISTS (SELECT 1 FROM public.profiles WHERE person = 'partner_b') THEN
      claimed := 'partner_b';
    ELSE
      RAISE EXCEPTION 'This hearth already has its two accounts.';
    END IF;
  END IF;
  INSERT INTO public.profiles (id, person, display_name)
  VALUES (
    NEW.id,
    claimed,
    coalesce(nullif(NEW.raw_user_meta_data->>'display_name',''),
             CASE WHEN claimed = 'partner_a' THEN 'Partner A' ELSE 'Partner B' END)
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN claimed = 'partner_a' THEN 'admin'::public.app_role ELSE 'member'::public.app_role END);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

-- ============ shared content ============
CREATE TABLE public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  memory_date DATE,
  location TEXT,
  photos TEXT[] NOT NULL DEFAULT '{}',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  place_id UUID,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.timeline_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  location TEXT,
  photos TEXT[] NOT NULL DEFAULT '{}',
  is_milestone BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  place_id UUID,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location_label TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  kind TEXT NOT NULL DEFAULT 'visited' CHECK (kind IN ('visited','future')),
  visited_date DATE,
  potential_date TEXT,
  status TEXT,
  description TEXT,
  notes TEXT,
  photos TEXT[] NOT NULL DEFAULT '{}',
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  prompt TEXT,
  body TEXT NOT NULL,
  recipient TEXT NOT NULL CHECK (recipient IN ('partner_a','partner_b')),
  photos TEXT[] NOT NULL DEFAULT '{}',
  unlock_date TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  memory_id UUID,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  event_time TEXT,
  location TEXT,
  place_id UUID,
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.strips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL DEFAULT 'photobooth' CHECK (source IN ('photobooth','stripmaker')),
  images TEXT[] NOT NULL DEFAULT '{}',
  layout TEXT,
  style TEXT,
  caption TEXT,
  names TEXT,
  strip_date TEXT,
  made_together BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.game_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game TEXT NOT NULL,
  difficulty TEXT,
  duration_ms INTEGER,
  moves INTEGER,
  photos TEXT[] NOT NULL DEFAULT '{}',
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.archive_sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  occasion TEXT,
  url TEXT,
  thumbnail TEXT,
  made_on DATE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID
);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['memories','timeline_events','places','events','strips','game_results','archive_sites']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "members read %1$s" ON public.%1$I FOR SELECT TO authenticated USING (true)', t);
    EXECUTE format('CREATE POLICY "members insert %1$s" ON public.%1$I FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid())', t);
    EXECUTE format('CREATE POLICY "members update %1$s" ON public.%1$I FOR UPDATE TO authenticated USING (true)', t);
    EXECUTE format('CREATE POLICY "members delete %1$s" ON public.%1$I FOR DELETE TO authenticated USING (true)', t);
  END LOOP;
END $$;

CREATE TRIGGER touch_memories BEFORE UPDATE ON public.memories FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_timeline_events BEFORE UPDATE ON public.timeline_events FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_places BEFORE UPDATE ON public.places FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_events BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_strips BEFORE UPDATE ON public.strips FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_archive_sites BEFORE UPDATE ON public.archive_sites FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.settings TO authenticated;
GRANT ALL ON public.settings TO service_role;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read settings" ON public.settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "members write settings" ON public.settings FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "members update settings" ON public.settings FOR UPDATE TO authenticated USING (true);

-- letters: column-level grants so a locked letter's body is never readable through the Data API
GRANT SELECT (id, title, prompt, recipient, photos, unlock_date, opened_at, memory_id, created_by, updated_by, created_at, updated_at)
  ON public.letters TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.letters TO authenticated;
GRANT ALL ON public.letters TO service_role;
ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read letters" ON public.letters FOR SELECT TO authenticated USING (true);
CREATE POLICY "members insert letters" ON public.letters FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "sender updates letters" ON public.letters FOR UPDATE TO authenticated
  USING (created_by = auth.uid() OR recipient = public.person_of(auth.uid()));
CREATE POLICY "sender deletes letters" ON public.letters FOR DELETE TO authenticated USING (created_by = auth.uid());
CREATE TRIGGER touch_letters BEFORE UPDATE ON public.letters FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ surprise events (admin-controlled, server-validated) ============
CREATE TABLE public.surprise_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  teaser TEXT NOT NULL DEFAULT 'Something''s waiting for you…',
  intro_message TEXT,
  final_message TEXT,
  final_photo TEXT,
  recipient TEXT NOT NULL DEFAULT 'partner_b' CHECK (recipient IN ('partner_a','partner_b')),
  available_from TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID
);
GRANT SELECT (id, title, teaser, recipient, available_from, is_active, created_by, created_at) ON public.surprise_events TO authenticated;
GRANT ALL ON public.surprise_events TO service_role;
ALTER TABLE public.surprise_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read surprise shell" ON public.surprise_events FOR SELECT TO authenticated USING (true);

CREATE TABLE public.surprise_gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.surprise_events(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  image_url TEXT,
  why_message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.surprise_gifts TO service_role;
ALTER TABLE public.surprise_gifts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.surprise_unlocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_id UUID NOT NULL REFERENCES public.surprise_gifts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (gift_id, user_id)
);
GRANT ALL ON public.surprise_unlocks TO service_role;
ALTER TABLE public.surprise_unlocks ENABLE ROW LEVEL SECURITY;

-- ============ storage policies ============
CREATE POLICY "photos member read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'photos' AND public.is_hearth_member());
CREATE POLICY "photos member upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'photos' AND public.is_hearth_member());
CREATE POLICY "photos member update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'photos' AND public.is_hearth_member());
CREATE POLICY "photos member delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'photos' AND public.is_hearth_member());


CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  notes TEXT,
  kind TEXT NOT NULL DEFAULT 'someday' CHECK (kind IN ('someday','planned')),
  target_date TEXT,
  done BOOLEAN NOT NULL DEFAULT false,
  done_at TIMESTAMPTZ,
  place_id UUID REFERENCES public.places(id) ON DELETE SET NULL,
  memory_id UUID REFERENCES public.memories(id) ON DELETE SET NULL,
  photos TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.plans TO authenticated;
GRANT ALL ON public.plans TO service_role;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read plans" ON public.plans FOR SELECT TO authenticated USING (true);
CREATE POLICY "members insert plans" ON public.plans FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "members update plans" ON public.plans FOR UPDATE TO authenticated USING (true);
CREATE POLICY "members delete plans" ON public.plans FOR DELETE TO authenticated USING (true);
CREATE TRIGGER touch_plans BEFORE UPDATE ON public.plans FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.songs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT,
  artist TEXT,
  spotify_url TEXT,
  spotify_id TEXT,
  spotify_kind TEXT NOT NULL DEFAULT 'track' CHECK (spotify_kind IN ('track','album','playlist','episode')),
  note TEXT,
  is_our_song BOOLEAN NOT NULL DEFAULT false,
  memory_id UUID REFERENCES public.memories(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.songs TO authenticated;
GRANT ALL ON public.songs TO service_role;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read songs" ON public.songs FOR SELECT TO authenticated USING (true);
CREATE POLICY "members insert songs" ON public.songs FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "members update songs" ON public.songs FOR UPDATE TO authenticated USING (true);
CREATE POLICY "members delete songs" ON public.songs FOR DELETE TO authenticated USING (true);
CREATE TRIGGER touch_songs BEFORE UPDATE ON public.songs FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.countdowns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  note TEXT,
  target_at TIMESTAMPTZ NOT NULL,
  emoji TEXT,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.countdowns TO authenticated;
GRANT ALL ON public.countdowns TO service_role;

ALTER TABLE public.countdowns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members read countdowns" ON public.countdowns FOR SELECT TO authenticated USING (true);
CREATE POLICY "members insert countdowns" ON public.countdowns FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "members update countdowns" ON public.countdowns FOR UPDATE TO authenticated USING (true);
CREATE POLICY "members delete countdowns" ON public.countdowns FOR DELETE TO authenticated USING (true);

CREATE TRIGGER touch_countdowns BEFORE UPDATE ON public.countdowns
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.surprise_events
  ADD COLUMN IF NOT EXISTS answer_signed_at timestamptz,
  ADD COLUMN IF NOT EXISTS answer_name text,
  ADD COLUMN IF NOT EXISTS answer_signature text;

-- ============ couple-only access rules ============
-- Every policy on the shared tables is narrowed to accounts listed in
-- public.user_roles (the two hearth accounts).
DO $migration$
DECLARE
  p record;
  member_rule text := 'public.is_hearth_member()';
BEGIN
  FOR p IN SELECT tablename, policyname, cmd, qual, with_check FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = ANY(ARRAY['plans','strips','timeline_events','settings','archive_sites','profiles','songs','letters','surprise_events','events','game_results','memories','user_roles','places','countdowns'])
  LOOP
    IF p.cmd = 'INSERT' THEN
      IF p.with_check IS NULL OR p.with_check = 'true' THEN
        EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated WITH CHECK (%s)', p.policyname, p.tablename, member_rule);
      ELSE
        EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated WITH CHECK ((%s) AND %s)', p.policyname, p.tablename, p.with_check, member_rule);
      END IF;
    ELSIF p.cmd = 'UPDATE' THEN
      EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated USING ((%s) AND %s) WITH CHECK ((%s) AND %s)',
        p.policyname, p.tablename,
        coalesce(p.qual, 'true'), member_rule,
        coalesce(p.with_check, p.qual, 'true'), member_rule);
    ELSE
      IF p.qual IS NULL OR p.qual = 'true' THEN
        EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated USING (%s)', p.policyname, p.tablename, member_rule);
      ELSE
        EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated USING ((%s) AND %s)', p.policyname, p.tablename, p.qual, member_rule);
      END IF;
    END IF;
  END LOOP;
END
$migration$;
