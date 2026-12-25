-- Atomic reservation, redemption, and release for welcome_campaign_claims
ALTER TABLE public.welcome_campaign_claims
  ADD COLUMN IF NOT EXISTS reserved_at timestamptz,
  ADD COLUMN IF NOT EXISTS reserved_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_welcome_claims_reserved_order
  ON public.welcome_campaign_claims (reserved_order_id)
  WHERE reserved_order_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.reserve_welcome_claim(p_claim_id uuid, p_order_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count integer;
BEGIN
  UPDATE public.welcome_campaign_claims
  SET reserved_at = now(),
      reserved_order_id = p_order_id
  WHERE id = p_claim_id
    AND redeemed_at IS NULL
    AND expires_at > now()
    AND (reserved_order_id IS NULL OR reserved_order_id = p_order_id);

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

CREATE OR REPLACE FUNCTION public.redeem_welcome_claim(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.welcome_campaign_claims
  SET redeemed_at = COALESCE(redeemed_at, now()),
      order_id = p_order_id
  WHERE reserved_order_id = p_order_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_welcome_claim(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.welcome_campaign_claims
  SET reserved_at = NULL,
      reserved_order_id = NULL
  WHERE reserved_order_id = p_order_id
    AND redeemed_at IS NULL;
END;
$$;
