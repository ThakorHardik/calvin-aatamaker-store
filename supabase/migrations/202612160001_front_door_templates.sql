-- Local migration: Admin-managed Front Door Templates for CALVIN Personalisation Studio
-- Note: Do not apply to production without explicit approval.

CREATE TABLE IF NOT EXISTS public.front_door_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Floral',
  thumbnail_url text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort_order integer NOT NULL DEFAULT 0,
  background_color text NOT NULL DEFAULT '#FFFFFF',
  layers jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.front_door_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published front door templates" ON public.front_door_templates;
CREATE POLICY "Public read published front door templates"
  ON public.front_door_templates
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage front door templates" ON public.front_door_templates;
CREATE POLICY "Admin manage front door templates"
  ON public.front_door_templates
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
