-- ============================================================================
-- CALVIN Phase 3.2: Session-Bound Phone Proof & Single-Transaction Checkout RPC
-- Review Only — Do Not Apply to Production Without Approval
-- ============================================================================

-- 1. Session-bound phone verification proof (SHA-256 of HttpOnly cookie token)
CREATE TABLE IF NOT EXISTS public.phone_verification_proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'consumed', 'expired')),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz DEFAULT NULL,
  consumed_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_phone_verification_proofs_token
  ON public.phone_verification_proofs (token_hash)
  WHERE status = 'active';

ALTER TABLE public.phone_verification_proofs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.phone_verification_proofs FROM PUBLIC, anon, authenticated;

-- 2. Canonical checkout payload hash for strict idempotency
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS checkout_payload_hash text DEFAULT NULL;

-- 3. Prevent expired reservations from being finalized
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
    AND expires_at > now()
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

-- 4. Single authoritative atomic checkout transaction RPC
CREATE OR REPLACE FUNCTION public.create_atomic_checkout_order(
  p_idempotency_key text,
  p_payload_hash text,
  p_customer_id uuid,
  p_customer_name text,
  p_email text,
  p_phone text,
  p_phone_e164 text,
  p_address_line1 text,
  p_address_line2 text,
  p_city text,
  p_state text,
  p_postal_code text,
  p_country text,
  p_notes text,
  p_coupon_code text,
  p_proof_token_hash text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_existing public.orders%ROWTYPE;
  v_now timestamptz := now();
  v_order_id uuid := gen_random_uuid();
  v_order_number text := 'CA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  v_subtotal_paise bigint := 0;
  v_discount_paise bigint := 0;
  v_total_paise bigint := 0;
  v_coupon public.coupons%ROWTYPE;
  v_proof public.phone_verification_proofs%ROWTYPE;
  v_active_reserved integer := 0;
  v_order_count integer := 0;
  v_local10 text;
  v_product_ids uuid[] := '{}';
  v_category_ids uuid[] := '{}';
  v_item jsonb;
  v_prod public.products%ROWTYPE;
  v_var public.product_variants%ROWTYPE;
  v_unit_paise bigint;
  v_qty integer;
  v_line_paise bigint;
BEGIN
  -- 1. Idempotency check
  SELECT * INTO v_existing
  FROM public.orders
  WHERE checkout_idempotency_key = p_idempotency_key
  FOR UPDATE;

  IF FOUND THEN
    IF v_existing.checkout_payload_hash IS NOT NULL
       AND p_payload_hash IS NOT NULL
       AND v_existing.checkout_payload_hash <> p_payload_hash THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 409,
        'error', 'Idempotency key reused with different checkout contents.'
      );
    END IF;

    RETURN jsonb_build_object(
      'ok', true,
      'is_duplicate', true,
      'order_id', v_existing.id,
      'order_number', v_existing.order_number,
      'total_amount', v_existing.total_amount,
      'discount_amount', v_existing.discount_amount
    );
  END IF;

  -- 2. Validate products/variants, compute subtotal in paise, decrement stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := GREATEST(1, (v_item->>'quantity')::integer);

    SELECT * INTO v_prod
    FROM public.products
    WHERE id = (v_item->>'product_id')::uuid AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'status', 400, 'error', 'One or more products are unavailable.');
    END IF;

    v_product_ids := array_append(v_product_ids, v_prod.id);
    IF v_prod.category_id IS NOT NULL THEN
      v_category_ids := array_append(v_category_ids, v_prod.category_id);
    END IF;

    IF (v_item->>'variant_id') IS NOT NULL AND (v_item->>'variant_id') <> '' THEN
      SELECT * INTO v_var
      FROM public.product_variants
      WHERE id = (v_item->>'variant_id')::uuid AND product_id = v_prod.id AND is_active = true
      FOR UPDATE;

      IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', false, 'status', 400, 'error', 'Selected product variant is unavailable.');
      END IF;
      IF v_var.stock_quantity < v_qty THEN
        RETURN jsonb_build_object('ok', false, 'status', 409, 'error', format('Insufficient stock for %s.', v_prod.name));
      END IF;

      UPDATE public.product_variants SET stock_quantity = stock_quantity - v_qty WHERE id = v_var.id;
      v_unit_paise := ROUND(COALESCE(v_var.price_override, v_prod.price) * 100)::bigint + COALESCE((v_item->>'custom_delta_paise')::bigint, 0);
    ELSE
      IF v_prod.stock_quantity < v_qty THEN
        RETURN jsonb_build_object('ok', false, 'status', 409, 'error', format('Insufficient stock for %s.', v_prod.name));
      END IF;

      UPDATE public.products SET stock_quantity = stock_quantity - v_qty WHERE id = v_prod.id;
      v_unit_paise := ROUND(v_prod.price * 100)::bigint + COALESCE((v_item->>'custom_delta_paise')::bigint, 0);
    END IF;

    v_line_paise := v_unit_paise * v_qty;
    v_subtotal_paise := v_subtotal_paise + v_line_paise;
  END LOOP;

  -- 3. Coupon validation & session-bound phone proof consumption
  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE upper(code) = upper(trim(p_coupon_code))
    FOR UPDATE;

    IF NOT FOUND OR NOT v_coupon.is_active THEN
      RAISE EXCEPTION 'Invalid or inactive coupon code.';
    END IF;
    IF v_coupon.starts_at IS NOT NULL AND v_coupon.starts_at > v_now THEN
      RAISE EXCEPTION 'This coupon is not active yet.';
    END IF;
    IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < v_now THEN
      RAISE EXCEPTION 'This coupon has expired.';
    END IF;
    IF v_subtotal_paise < ROUND(COALESCE(v_coupon.minimum_order_amount, 0) * 100)::bigint THEN
      RAISE EXCEPTION 'Minimum order amount of ₹% is required.', v_coupon.minimum_order_amount;
    END IF;

    IF v_coupon.assigned_phone_e164 IS NOT NULL THEN
      IF p_phone_e164 IS NULL OR p_phone_e164 <> v_coupon.assigned_phone_e164 THEN
        RAISE EXCEPTION 'This welcome coupon can only be used with the verified mobile number it was issued to.';
      END IF;

      IF p_customer_id IS NULL OR v_coupon.assigned_user_id IS DISTINCT FROM p_customer_id THEN
        IF p_proof_token_hash IS NULL OR p_proof_token_hash = '' THEN
          RAISE EXCEPTION 'Phone verification session is required to redeem this welcome coupon.';
        END IF;

        SELECT * INTO v_proof
        FROM public.phone_verification_proofs
        WHERE token_hash = p_proof_token_hash
          AND phone_e164 = v_coupon.assigned_phone_e164
          AND status = 'active'
          AND expires_at > v_now
        FOR UPDATE;

        IF NOT FOUND THEN
          RAISE EXCEPTION 'Phone verification session is invalid or expired. Please re-verify your mobile number.';
        END IF;
      END IF;
    END IF;

    IF v_coupon.applicable_product_ids IS NOT NULL AND array_length(v_coupon.applicable_product_ids, 1) > 0 THEN
      IF NOT (v_product_ids && v_coupon.applicable_product_ids) THEN
        RAISE EXCEPTION 'This coupon does not apply to the items in your cart.';
      END IF;
    END IF;

    IF v_coupon.applicable_category_ids IS NOT NULL AND array_length(v_coupon.applicable_category_ids, 1) > 0 THEN
      IF NOT (v_category_ids && v_coupon.applicable_category_ids) THEN
        RAISE EXCEPTION 'This coupon does not apply to the selected product categories.';
      END IF;
    END IF;

    IF v_coupon.first_order_only THEN
      IF p_phone_e164 IS NOT NULL THEN
        PERFORM pg_advisory_xact_lock(hashtext('first_order:' || p_phone_e164));
      END IF;
      v_local10 := CASE WHEN p_phone_e164 IS NOT NULL THEN regexp_replace(p_phone_e164, '^\+91', '') ELSE NULL END;
      SELECT count(*) INTO v_order_count
      FROM public.orders
      WHERE order_status <> 'cancelled'
        AND (
          (p_phone_e164 IS NOT NULL AND phone IN (p_phone_e164, v_local10))
          OR (p_customer_id IS NOT NULL AND customer_id = p_customer_id)
        );

      IF v_order_count > 0 THEN
        RAISE EXCEPTION 'This coupon is valid for first-time customers only.';
      END IF;
    END IF;

    SELECT count(*) INTO v_active_reserved
    FROM public.coupon_redemptions
    WHERE coupon_id = v_coupon.id
      AND status = 'reserved'
      AND expires_at > v_now;

    IF v_coupon.max_redemptions IS NOT NULL AND (v_coupon.redemption_count + v_active_reserved) >= v_coupon.max_redemptions THEN
      RAISE EXCEPTION 'This coupon has reached its redemption limit.';
    END IF;

    IF v_coupon.discount_type = 'fixed' THEN
      v_discount_paise := LEAST(v_subtotal_paise, ROUND(v_coupon.discount_value * 100)::bigint);
    ELSE
      v_discount_paise := ROUND((v_subtotal_paise * v_coupon.discount_value) / 100.0)::bigint;
      IF v_coupon.maximum_discount IS NOT NULL THEN
        v_discount_paise := LEAST(v_discount_paise, ROUND(v_coupon.maximum_discount * 100)::bigint);
      END IF;
      v_discount_paise := LEAST(v_subtotal_paise, v_discount_paise);
    END IF;
  END IF;

  v_total_paise := GREATEST(0, v_subtotal_paise - v_discount_paise);

  -- 4. Insert Order
  INSERT INTO public.orders (
    id, order_number, customer_id, customer_name, email, phone,
    shipping_address_line1, shipping_address_line2, city, state, postal_code, country,
    subtotal, shipping_amount, tax_amount, discount_amount, total_amount, currency,
    order_status, payment_status, customer_notes,
    checkout_idempotency_key, checkout_payload_hash, coupon_id, coupon_code
  ) VALUES (
    v_order_id, v_order_number, p_customer_id, p_customer_name, p_email, p_phone,
    p_address_line1, p_address_line2, p_city, p_state, p_postal_code, COALESCE(p_country, 'India'),
    v_subtotal_paise / 100.0, 0, 0, v_discount_paise / 100.0, v_total_paise / 100.0, 'INR',
    'pending', 'pending', p_notes,
    p_idempotency_key, p_payload_hash, v_coupon.id, v_coupon.code
  );

  -- 5. Insert Order Items preserving customisation_details
  INSERT INTO public.order_items (
    order_id, product_id, variant_id, product_name, sku, variant_name,
    unit_price, quantity, line_total, customisation_details
  )
  SELECT
    v_order_id,
    (it->>'product_id')::uuid,
    NULLIF(it->>'variant_id', '')::uuid,
    it->>'product_name',
    it->>'sku',
    NULLIF(it->>'variant_name', ''),
    (it->>'unit_price')::numeric,
    (it->>'quantity')::integer,
    (it->>'line_total')::numeric,
    it->'customisation_details'
  FROM jsonb_array_elements(p_items) AS it;

  -- 6. Create coupon reservation & consume phone proof atomically
  IF v_coupon.id IS NOT NULL THEN
    INSERT INTO public.coupon_redemptions (
      coupon_id, order_id, user_id, phone_e164, discount_amount, status, expires_at
    ) VALUES (
      v_coupon.id, v_order_id, p_customer_id, p_phone_e164, v_discount_paise / 100.0, 'reserved', v_now + interval '30 minutes'
    );

    IF v_proof.id IS NOT NULL THEN
      UPDATE public.phone_verification_proofs
      SET status = 'consumed', consumed_at = v_now, consumed_order_id = v_order_id
      WHERE id = v_proof.id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'is_duplicate', false,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total_paise / 100.0,
    'discount_amount', v_discount_paise / 100.0
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('ok', false, 'status', 400, 'error', SQLERRM);
END;
$$;

REVOKE ALL ON FUNCTION public.create_atomic_checkout_order(text, text, uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_atomic_checkout_order(text, text, uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb) TO service_role;

-- ============================================================================
-- ROLLBACK PROCEDURE:
--   DROP FUNCTION IF EXISTS public.create_atomic_checkout_order(text, text, uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb);
--   ALTER TABLE public.orders DROP COLUMN IF EXISTS checkout_payload_hash;
--   DROP TABLE IF EXISTS public.phone_verification_proofs;
-- ============================================================================
