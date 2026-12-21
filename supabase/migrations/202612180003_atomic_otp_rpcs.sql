-- ============================================================================
-- CALVIN Phase 2.2: Atomic OTP Reservation & Consumption RPCs
-- Review Only — Do Not Apply to Production Without Approval
-- ============================================================================

-- 1. Atomic OTP challenge reservation (serializes per-phone & enforces IP limits)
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
BEGIN
  -- Serialize concurrent requests for the same phone number
  PERFORM pg_advisory_xact_lock(hashtext(p_phone_e164));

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
    id,
    phone_e164,
    user_id,
    purpose,
    status,
    provider,
    otp_hmac,
    attempts,
    max_attempts,
    ip_hash,
    expires_at,
    created_at
  ) VALUES (
    p_challenge_id,
    p_phone_e164,
    p_user_id,
    p_purpose,
    'pending',
    p_provider,
    p_otp_hmac,
    0,
    5,
    p_ip_hash,
    p_expires_at,
    v_now
  );

  RETURN jsonb_build_object('ok', true, 'challenge_id', p_challenge_id);
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_otp_challenge(uuid, text, uuid, text, text, text, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_otp_challenge(uuid, text, uuid, text, text, text, text, timestamptz) TO service_role;

-- 2. Atomic OTP challenge consumption (prevents concurrent verification & attempt bypass)
CREATE OR REPLACE FUNCTION public.consume_otp_challenge(
  p_challenge_id uuid,
  p_is_valid boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row public.phone_otp_challenges%ROWTYPE;
  v_now timestamptz := now();
  v_next_attempts integer;
BEGIN
  SELECT * INTO v_row
  FROM public.phone_otp_challenges
  WHERE id = p_challenge_id
    AND purpose = 'welcome_reward'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'error', 'Verification session not found.');
  END IF;

  IF v_row.status <> 'pending' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NOT_PENDING', 'error', 'This verification session is no longer active.');
  END IF;

  IF v_row.expires_at < v_now THEN
    UPDATE public.phone_otp_challenges
    SET status = 'expired'
    WHERE id = v_row.id;
    RETURN jsonb_build_object('ok', false, 'code', 'EXPIRED', 'error', 'OTP has expired. Please request a new code.');
  END IF;

  IF v_row.attempts >= v_row.max_attempts THEN
    UPDATE public.phone_otp_challenges
    SET status = 'failed'
    WHERE id = v_row.id;
    RETURN jsonb_build_object('ok', false, 'code', 'MAX_ATTEMPTS', 'error', 'Maximum verification attempts exceeded.');
  END IF;

  IF p_is_valid THEN
    UPDATE public.phone_otp_challenges
    SET
      status = 'verified',
      verified_at = v_now,
      otp_hmac = NULL
    WHERE id = v_row.id;

    RETURN jsonb_build_object(
      'ok', true,
      'code', 'VERIFIED',
      'phone_e164', v_row.phone_e164,
      'user_id', v_row.user_id
    );
  ELSE
    v_next_attempts := v_row.attempts + 1;
    UPDATE public.phone_otp_challenges
    SET
      attempts = v_next_attempts,
      status = CASE WHEN v_next_attempts >= v_row.max_attempts THEN 'failed' ELSE 'pending' END
    WHERE id = v_row.id;

    IF v_next_attempts >= v_row.max_attempts THEN
      RETURN jsonb_build_object('ok', false, 'code', 'MAX_ATTEMPTS', 'error', 'Maximum verification attempts exceeded.');
    END IF;

    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_OTP', 'error', 'Invalid OTP. Please check the code and try again.');
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_otp_challenge(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_otp_challenge(uuid, boolean) TO service_role;

-- ============================================================================
-- ROLLBACK PROCEDURE:
--   DROP FUNCTION IF EXISTS public.consume_otp_challenge(uuid, boolean);
--   DROP FUNCTION IF EXISTS public.reserve_otp_challenge(uuid, text, uuid, text, text, text, text, timestamptz);
-- ============================================================================
