-- ============================================================================
-- CALVIN Phase 2.3: Deterministic Dual Advisory Lock (Phone + IP) &
-- Retry-Safe Welcome Coupon Issuance RPC
-- Review Only — Do Not Apply to Production Without Approval
-- ============================================================================

-- 1. Update reserve_otp_challenge to serialize BOTH phone and IP in deterministic order
CREATE OR REPLACE FUNCTION public.reserve_otp_challenge(
  p_challenge_id uuid,
  p_phone_e164 text,
  p_user_id uuid,
  p_purpose text,
  p_provider text,
  p_otp_hmac text,
  p_ip_hash text,
  p_expires_at timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now timestamptz := now();
  v_recent_phone_count integer := 0;
  v_recent_ip_count integer := 0;
  v_lock_phone integer := hashtext('phone:' || p_phone_e164);
  v_lock_ip integer := CASE WHEN p_ip_hash IS NOT NULL AND p_ip_hash <> '' THEN hashtext('ip:' || p_ip_hash) ELSE NULL END;
BEGIN
  -- Acquire advisory locks in deterministic order to prevent deadlocks
  IF v_lock_ip IS NOT NULL THEN
    IF v_lock_phone < v_lock_ip THEN
      PERFORM pg_advisory_xact_lock(v_lock_phone);
      PERFORM pg_advisory_xact_lock(v_lock_ip);
    ELSIF v_lock_ip < v_lock_phone THEN
      PERFORM pg_advisory_xact_lock(v_lock_ip);
      PERFORM pg_advisory_xact_lock(v_lock_phone);
    ELSE
      PERFORM pg_advisory_xact_lock(v_lock_phone);
    END IF;
  ELSE
    PERFORM pg_advisory_xact_lock(v_lock_phone);
  END IF;

  -- 60-second per-number cooldown
  SELECT count(*) INTO v_recent_phone_count
  FROM public.phone_otp_challenges
  WHERE phone_e164 = p_phone_e164
    AND created_at >= (v_now - interval '60 seconds');

  IF v_recent_phone_count > 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'PHONE_COOLDOWN',
      'error', 'Please wait 60 seconds before requesting another OTP.'
    );
  END IF;

  -- 5 requests per IP per 15 minutes
  IF p_ip_hash IS NOT NULL AND p_ip_hash <> '' THEN
    SELECT count(*) INTO v_recent_ip_count
    FROM public.phone_otp_challenges
    WHERE ip_hash = p_ip_hash
      AND created_at >= (v_now - interval '15 minutes');

    IF v_recent_ip_count >= 5 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'code', 'IP_RATE_LIMIT',
        'error', 'Too many OTP requests. Please try again later.'
      );
    END IF;
  END IF;

  INSERT INTO public.phone_otp_challenges (
    id, phone_e164, user_id, purpose, status, provider,
    otp_hmac, attempts, max_attempts, ip_hash, expires_at, created_at
  ) VALUES (
    p_challenge_id, p_phone_e164, p_user_id, p_purpose, 'pending', p_provider,
    p_otp_hmac, 0, 5, p_ip_hash, p_expires_at, v_now
  );

  RETURN jsonb_build_object('ok', true, 'challenge_id', p_challenge_id);
END;
$$;

-- 2. Retry-safe atomic coupon issuance from a verified challenge
CREATE OR REPLACE FUNCTION public.issue_welcome_coupon_from_challenge(
  p_challenge_id uuid,
  p_coupon_code text,
  p_user_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_challenge public.phone_otp_challenges%ROWTYPE;
  v_campaign public.welcome_campaign_settings%ROWTYPE;
  v_existing public.coupons%ROWTYPE;
  v_created public.coupons%ROWTYPE;
  v_local10 text;
  v_order_count integer := 0;
BEGIN
  SELECT * INTO v_challenge
  FROM public.phone_otp_challenges
  WHERE id = p_challenge_id
    AND purpose = 'welcome_reward'
  FOR UPDATE;

  IF NOT FOUND OR v_challenge.status <> 'verified' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NOT_VERIFIED', 'error', 'Challenge is not verified.');
  END IF;

  SELECT * INTO v_campaign
  FROM public.welcome_campaign_settings
  WHERE campaign_key = 'welcome_gift'
    AND is_enabled = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'CAMPAIGN_INACTIVE', 'error', 'Welcome campaign is not active.');
  END IF;

  -- Return existing coupon if already issued for this phone + campaign
  SELECT * INTO v_existing
  FROM public.coupons
  WHERE campaign_key = 'welcome_gift'
    AND assigned_phone_e164 = v_challenge.phone_e164
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'ok', true,
      'already_issued', true,
      'coupon', jsonb_build_object(
        'code', v_existing.code,
        'discount_type', v_existing.discount_type,
        'discount_value', v_existing.discount_value,
        'minimum_order_amount', v_existing.minimum_order_amount,
        'maximum_discount', v_existing.maximum_discount,
        'expires_at', v_existing.expires_at
      )
    );
  END IF;

  -- Check first-order eligibility
  IF v_campaign.first_order_only THEN
    v_local10 := regexp_replace(v_challenge.phone_e164, '^\+91', '');
    SELECT count(*) INTO v_order_count
    FROM public.orders
    WHERE order_status <> 'cancelled'
      AND (
        phone IN (v_challenge.phone_e164, v_local10)
        OR (p_user_id IS NOT NULL AND customer_id = p_user_id)
      );

    IF v_order_count > 0 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'NOT_FIRST_ORDER', 'error', 'Welcome reward is valid for first-time customers only.');
    END IF;
  END IF;

  INSERT INTO public.coupons (
    code, discount_type, discount_value, minimum_order_amount, maximum_discount,
    max_redemptions, redemption_count, starts_at, expires_at, is_active,
    campaign_key, assigned_phone_e164, assigned_user_id, first_order_only,
    applicable_product_ids, applicable_category_ids
  ) VALUES (
    p_coupon_code,
    v_campaign.discount_type,
    v_campaign.discount_value,
    COALESCE(v_campaign.minimum_order_amount, 0),
    v_campaign.maximum_discount,
    COALESCE(v_campaign.usage_limit, 1),
    0,
    now(),
    now() + make_interval(days => COALESCE(v_campaign.coupon_expiry_days, 14)),
    true,
    'welcome_gift',
    v_challenge.phone_e164,
    COALESCE(p_user_id, v_challenge.user_id),
    v_campaign.first_order_only,
    v_campaign.applicable_product_ids,
    v_campaign.applicable_category_ids
  )
  RETURNING * INTO v_created;

  RETURN jsonb_build_object(
    'ok', true,
    'already_issued', false,
    'coupon', jsonb_build_object(
      'code', v_created.code,
      'discount_type', v_created.discount_type,
      'discount_value', v_created.discount_value,
      'minimum_order_amount', v_created.minimum_order_amount,
      'maximum_discount', v_created.maximum_discount,
      'expires_at', v_created.expires_at
    )
  );
EXCEPTION WHEN unique_violation THEN
  SELECT * INTO v_existing
  FROM public.coupons
  WHERE campaign_key = 'welcome_gift'
    AND assigned_phone_e164 = v_challenge.phone_e164
  LIMIT 1;
  RETURN jsonb_build_object(
    'ok', true,
    'already_issued', true,
    'coupon', jsonb_build_object(
      'code', v_existing.code,
      'discount_type', v_existing.discount_type,
      'discount_value', v_existing.discount_value,
      'minimum_order_amount', v_existing.minimum_order_amount,
      'maximum_discount', v_existing.maximum_discount,
      'expires_at', v_existing.expires_at
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.issue_welcome_coupon_from_challenge(uuid, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_welcome_coupon_from_challenge(uuid, text, uuid) TO service_role;

-- ============================================================================
-- ROLLBACK PROCEDURE:
--   DROP FUNCTION IF EXISTS public.issue_welcome_coupon_from_challenge(uuid, text, uuid);
--   (Re-run 202612180003_atomic_otp_rpcs.sql to restore prior reserve_otp_challenge)
-- ============================================================================
