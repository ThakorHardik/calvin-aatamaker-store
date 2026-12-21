-- ============================================================================
-- CALVIN Phase 4: Razorpay Payment Attempts & Webhook Deduplication
-- Review Only — Do Not Apply to Production Without Approval
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.payment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  gateway text NOT NULL DEFAULT 'razorpay',
  razorpay_order_id text NOT NULL UNIQUE,
  razorpay_payment_id text UNIQUE DEFAULT NULL,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'authorized', 'captured', 'failed', 'refunded')),
  error_code text DEFAULT NULL,
  error_description text DEFAULT NULL,
  idempotency_key text UNIQUE DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_order
  ON public.payment_attempts (order_id, created_at DESC);

ALTER TABLE public.payment_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin read payment attempts" ON public.payment_attempts;
CREATE POLICY "admin read payment attempts"
  ON public.payment_attempts
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL UNIQUE,
  event_type text NOT NULL,
  razorpay_order_id text DEFAULT NULL,
  razorpay_payment_id text DEFAULT NULL,
  status text NOT NULL DEFAULT 'processed' CHECK (status IN ('processed', 'ignored')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.payment_webhook_events FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- ROLLBACK PROCEDURE:
--   DROP TABLE IF EXISTS public.payment_webhook_events;
--   DROP TABLE IF EXISTS public.payment_attempts;
-- ============================================================================
