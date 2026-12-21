-- ============================================================================
-- CALVIN Phase 3.1: Coupon Reservation Expiry & Phone Ownership Proof
-- Review Only — Do Not Apply to Production Without Approval
-- ============================================================================

ALTER TABLE public.coupon_redemptions
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 minutes');

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_expires
  ON public.coupon_redemptions (status, expires_at)
  WHERE status = 'reserved';

-- Idempotent cleanup for expired unpaid coupon reservations
CREATE OR REPLACE FUNCTION public.expire_stale_coupon_reservations()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_released integer := 0;
BEGIN
  UPDATE public.coupon_redemptions
  SET status = 'released', updated_at = now()
  WHERE status = 'reserved'
    AND expires_at < now();

  GET DIAGNOSTICS v_released = ROW_COUNT;
  RETURN v_released;
END;
$$;

REVOKE ALL ON FUNCTION public.expire_stale_coupon_reservations() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_coupon_reservations() TO service_role;

-- Update reserve_coupon_for_order to:
-- 1) Require verified phone_otp_challenges evidence or matching assigned_user_id
-- 2) Exclude expired reservations when checking capacity
-- 3) Set bounded 30-minute reservation expiry
CREATE OR REPLACE FUNCTION public.reserve_coupon_for_order(
  p_coupon_code text,
  p_order_id uuid,
  p_user_id uuid,
  p_phone_e164 text,
  p_subtotal_inr numeric,
  p_product_ids uuid[],
  p_category_ids uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
  v_now timestamptz := now();
  v_active_reserved integer := 0;
  v_order_count integer := 0;
  v_verified_proof integer := 0;
  v_local10 text;
  v_discount numeric(10, 2) := 0;
BEGIN
  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE upper(code) = upper(trim(p_coupon_code))
  FOR UPDATE;

  IF NOT FOUND OR NOT v_coupon.is_active THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid or inactive coupon code.');
  END IF;

  IF v_coupon.starts_at IS NOT NULL AND v_coupon.starts_at > v_now THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This coupon is not active yet.');
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < v_now THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This coupon has expired.');
  END IF;

  IF p_subtotal_inr < COALESCE(v_coupon.minimum_order_amount, 0) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', format('Minimum order amount of ₹%s is required for this coupon.', v_coupon.minimum_order_amount)
    );
  END IF;

  -- Verify phone ownership via authenticated user match OR recent verified OTP challenge
  IF v_coupon.assigned_phone_e164 IS NOT NULL THEN
    IF p_phone_e164 IS NULL OR p_phone_e164 <> v_coupon.assigned_phone_e164 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'This welcome coupon can only be used with the verified mobile number it was issued to.'
      );
    END IF;

    IF p_user_id IS NULL OR v_coupon.assigned_user_id IS DISTINCT FROM p_user_id THEN
      SELECT count(*) INTO v_verified_proof
      FROM public.phone_otp_challenges
      WHERE phone_e164 = v_coupon.assigned_phone_e164
        AND status = 'verified'
        AND verified_at >= (v_now - interval '24 hours');

      IF v_verified_proof = 0 THEN
        RETURN jsonb_build_object(
          'ok', false,
          'error', 'Phone verification evidence has expired. Please re-verify your mobile number.'
        );
      END IF;
    END IF;
  END IF;

  IF v_coupon.applicable_product_ids IS NOT NULL AND array_length(v_coupon.applicable_product_ids, 1) > 0 THEN
    IF NOT (p_product_ids && v_coupon.applicable_product_ids) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'This coupon does not apply to the items in your cart.');
    END IF;
  END IF;

  IF v_coupon.applicable_category_ids IS NOT NULL AND array_length(v_coupon.applicable_category_ids, 1) > 0 THEN
    IF NOT (p_category_ids && v_coupon.applicable_category_ids) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'This coupon does not apply to the selected product categories.');
    END IF;
  END IF;

  IF v_coupon.first_order_only THEN
    v_local10 := CASE WHEN p_phone_e164 IS NOT NULL THEN regexp_replace(p_phone_e164, '^\+91', '') ELSE NULL END;
    SELECT count(*) INTO v_order_count
    FROM public.orders
    WHERE id <> p_order_id
      AND order_status <> 'cancelled'
      AND (
        (p_phone_e164 IS NOT NULL AND phone IN (p_phone_e164, v_local10))
        OR (p_user_id IS NOT NULL AND customer_id = p_user_id)
      );

    IF v_order_count > 0 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'This coupon is valid for first-time customers only.');
    END IF;
  END IF;

  -- Count only non-expired active reservations
  SELECT count(*) INTO v_active_reserved
  FROM public.coupon_redemptions
  WHERE coupon_id = v_coupon.id
    AND status = 'reserved'
    AND expires_at > v_now
    AND order_id <> p_order_id;

  IF v_coupon.max_redemptions IS NOT NULL AND (v_coupon.redemption_count + v_active_reserved) >= v_coupon.max_redemptions THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This coupon has reached its redemption limit.');
  END IF;

  IF v_coupon.discount_type = 'fixed' THEN
    v_discount := LEAST(p_subtotal_inr, v_coupon.discount_value);
  ELSE
    v_discount := ROUND((p_subtotal_inr * v_coupon.discount_value) / 100.0, 2);
    IF v_coupon.maximum_discount IS NOT NULL THEN
      v_discount := LEAST(v_discount, v_coupon.maximum_discount);
    END IF;
    v_discount := LEAST(p_subtotal_inr, v_discount);
  END IF;

  INSERT INTO public.coupon_redemptions (
    coupon_id, order_id, user_id, phone_e164, discount_amount, status, expires_at
  ) VALUES (
    v_coupon.id, p_order_id, p_user_id, p_phone_e164, v_discount, 'reserved', v_now + interval '30 minutes'
  )
  ON CONFLICT (coupon_id, order_id) DO UPDATE
    SET discount_amount = EXCLUDED.discount_amount,
        expires_at = EXCLUDED.expires_at,
        updated_at = now();

  UPDATE public.orders
  SET
    coupon_id = v_coupon.id,
    coupon_code = v_coupon.code,
    discount_amount = v_discount,
    total_amount = GREATEST(0, subtotal + shipping_amount + tax_amount - v_discount)
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'ok', true,
    'coupon_id', v_coupon.id,
    'coupon_code', v_coupon.code,
    'discount_amount', v_discount
  );
END;
$$;

-- ============================================================================
-- ROLLBACK PROCEDURE:
--   DROP FUNCTION IF EXISTS public.expire_stale_coupon_reservations();
--   ALTER TABLE public.coupon_redemptions DROP COLUMN IF EXISTS expires_at;
-- ============================================================================
