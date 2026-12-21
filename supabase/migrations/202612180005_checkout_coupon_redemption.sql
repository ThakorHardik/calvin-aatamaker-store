-- ============================================================================
-- CALVIN Phase 3: Checkout Coupon Reservation, Redemption & Release
-- Review Only — Do Not Apply to Production Without Approval
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS coupon_id uuid REFERENCES public.coupons(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS coupon_code text DEFAULT NULL;

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  phone_e164 text DEFAULT NULL,
  discount_amount numeric(10, 2) NOT NULL CHECK (discount_amount >= 0),
  status text NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'redeemed', 'released')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (coupon_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_coupon_status
  ON public.coupon_redemptions (coupon_id, status);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_order
  ON public.coupon_redemptions (order_id);

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin manage coupon redemptions" ON public.coupon_redemptions;
CREATE POLICY "admin manage coupon redemptions"
  ON public.coupon_redemptions
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Atomic coupon reservation for a pending order (locks coupon FOR UPDATE)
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
  v_local10 text;
  v_discount numeric(10, 2) := 0;
  v_eligible boolean := true;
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

  -- Check phone/user ownership for assigned welcome coupons
  IF v_coupon.assigned_phone_e164 IS NOT NULL THEN
    IF p_phone_e164 IS NULL OR p_phone_e164 <> v_coupon.assigned_phone_e164 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'This welcome coupon can only be used with the verified mobile number it was issued to.'
      );
    END IF;
  END IF;

  -- Check applicable products/categories if restricted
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

  -- Check first-order eligibility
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

  -- Check capacity: permanent redemptions + active pending reservations
  SELECT count(*) INTO v_active_reserved
  FROM public.coupon_redemptions
  WHERE coupon_id = v_coupon.id
    AND status = 'reserved'
    AND order_id <> p_order_id;

  IF v_coupon.max_redemptions IS NOT NULL AND (v_coupon.redemption_count + v_active_reserved) >= v_coupon.max_redemptions THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This coupon has reached its redemption limit.');
  END IF;

  -- Compute discount server-side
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
    coupon_id, order_id, user_id, phone_e164, discount_amount, status
  ) VALUES (
    v_coupon.id, p_order_id, p_user_id, p_phone_e164, v_discount, 'reserved'
  )
  ON CONFLICT (coupon_id, order_id) DO UPDATE
    SET discount_amount = EXCLUDED.discount_amount,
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

-- Release reserved coupon when an unpaid order is cancelled/failed
CREATE OR REPLACE FUNCTION public.release_coupon_for_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.coupon_redemptions
  SET status = 'released', updated_at = now()
  WHERE order_id = p_order_id
    AND status = 'reserved';
END;
$$;

-- Finalize coupon redemption idempotently when payment succeeds
CREATE OR REPLACE FUNCTION public.finalize_coupon_for_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_redemption public.coupon_redemptions%ROWTYPE;
BEGIN
  SELECT * INTO v_redemption
  FROM public.coupon_redemptions
  WHERE order_id = p_order_id
    AND status = 'reserved'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  UPDATE public.coupon_redemptions
  SET status = 'redeemed', updated_at = now()
  WHERE id = v_redemption.id;

  UPDATE public.coupons
  SET redemption_count = redemption_count + 1
  WHERE id = v_redemption.coupon_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_coupon_for_order(text, uuid, uuid, text, numeric, uuid[], uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_coupon_for_order(text, uuid, uuid, text, numeric, uuid[], uuid[]) TO service_role;

REVOKE ALL ON FUNCTION public.release_coupon_for_order(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_coupon_for_order(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.finalize_coupon_for_order(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_coupon_for_order(uuid) TO service_role;

-- ============================================================================
-- ROLLBACK PROCEDURE:
--   DROP FUNCTION IF EXISTS public.finalize_coupon_for_order(uuid);
--   DROP FUNCTION IF EXISTS public.release_coupon_for_order(uuid);
--   DROP FUNCTION IF EXISTS public.reserve_coupon_for_order(text, uuid, uuid, text, numeric, uuid[], uuid[]);
--   DROP TABLE IF EXISTS public.coupon_redemptions;
--   ALTER TABLE public.orders DROP COLUMN IF EXISTS coupon_code, DROP COLUMN IF EXISTS coupon_id;
-- ============================================================================
