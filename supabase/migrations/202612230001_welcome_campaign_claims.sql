-- Per-customer Welcome Gift claims supporting phone and/or email with shared admin coupon code
CREATE TABLE IF NOT EXISTS public.welcome_campaign_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_key text NOT NULL DEFAULT 'welcome_gift',
  coupon_code text NOT NULL,
  customer_name text NOT NULL,
  phone_e164 text,
  email text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  redeemed_at timestamptz,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_welcome_claims_campaign_phone
  ON public.welcome_campaign_claims (campaign_key, phone_e164)
  WHERE phone_e164 IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_welcome_claims_campaign_email
  ON public.welcome_campaign_claims (campaign_key, lower(email))
  WHERE email IS NOT NULL;

ALTER TABLE public.welcome_campaign_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read welcome claims" ON public.welcome_campaign_claims;
CREATE POLICY "Admins can read welcome claims"
  ON public.welcome_campaign_claims
  FOR SELECT
  TO authenticated
  USING (public.is_admin());
