-- ============================================================================
-- CALVIN Phase 2: Welcome Campaign, Independent Phone OTP & Coupon Extensions
-- Review Only — Do Not Apply to Production Without Approval
-- ============================================================================

-- 1. Welcome Campaign Settings
CREATE TABLE IF NOT EXISTS public.welcome_campaign_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_key text NOT NULL UNIQUE DEFAULT 'welcome_gift',
  is_enabled boolean NOT NULL DEFAULT false,
  popup_delay_seconds integer NOT NULL DEFAULT 7 CHECK (popup_delay_seconds BETWEEN 5 AND 10),
  discount_type text NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric(10, 2) NOT NULL DEFAULT 10 CHECK (discount_value > 0),
  minimum_order_amount numeric(10, 2) NOT NULL DEFAULT 0 CHECK (minimum_order_amount >= 0),
  maximum_discount numeric(10, 2) CHECK (maximum_discount IS NULL OR maximum_discount >= 0),
  coupon_expiry_days integer NOT NULL DEFAULT 14 CHECK (coupon_expiry_days > 0),
  first_order_only boolean NOT NULL DEFAULT true,
  usage_limit integer NOT NULL DEFAULT 1 CHECK (usage_limit > 0),
  applicable_product_ids uuid[] DEFAULT NULL,
  applicable_category_ids uuid[] DEFAULT NULL,
  starts_at timestamptz DEFAULT NULL,
  ends_at timestamptz DEFAULT NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.welcome_campaign_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin manage welcome campaign" ON public.welcome_campaign_settings;
CREATE POLICY "admin manage welcome campaign"
  ON public.welcome_campaign_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. Independent Phone OTP Challenges (service_role only — no public/customer RLS)
CREATE TABLE IF NOT EXISTS public.phone_otp_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  purpose text NOT NULL DEFAULT 'welcome_reward' CHECK (purpose IN ('welcome_reward')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'expired', 'failed')),
  provider text NOT NULL DEFAULT 'none',
  provider_ref text DEFAULT NULL,
  otp_hmac text DEFAULT NULL,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 5 CHECK (max_attempts > 0),
  ip_hash text DEFAULT NULL,
  expires_at timestamptz NOT NULL,
  verified_at timestamptz DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_phone_otp_challenges_phone_created
  ON public.phone_otp_challenges (phone_e164, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_phone_otp_challenges_ip_created
  ON public.phone_otp_challenges (ip_hash, created_at DESC);

ALTER TABLE public.phone_otp_challenges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.phone_otp_challenges FROM PUBLIC, anon, authenticated;

-- 3. Extend existing public.coupons for Welcome Campaign tracking
ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS campaign_key text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS assigned_phone_e164 text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS assigned_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS maximum_discount numeric(10, 2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS first_order_only boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS applicable_product_ids uuid[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS applicable_category_ids uuid[] DEFAULT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_coupons_unique_welcome_phone
  ON public.coupons (campaign_key, assigned_phone_e164)
  WHERE campaign_key IS NOT NULL AND assigned_phone_e164 IS NOT NULL;
