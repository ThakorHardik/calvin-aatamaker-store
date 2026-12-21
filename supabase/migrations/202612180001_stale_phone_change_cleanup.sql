-- ============================================================================
-- CALVIN Phase 1.2: Stale phone_change Cleanup (Review Only — Do Not Auto-Apply)
-- Addresses Supabase Auth advisory on stale/abandoned auth.users.phone_change
-- ============================================================================

-- 1. Idempotent, service-role-only cleanup function
CREATE OR REPLACE FUNCTION public.cleanup_stale_phone_changes(
  grace_interval interval DEFAULT interval '24 hours'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  cleared_count integer := 0;
BEGIN
  UPDATE auth.users
  SET
    phone_change = '',
    phone_change_token = '',
    phone_change_sent_at = NULL
  WHERE
    phone_change IS NOT NULL
    AND phone_change <> ''
    AND phone_change_sent_at IS NOT NULL
    AND phone_change_sent_at < (now() - grace_interval);

  GET DIAGNOSTICS cleared_count = ROW_COUNT;
  RETURN cleared_count;
END;
$$;

-- Restrict execution strictly to service_role (never anon or authenticated)
REVOKE ALL ON FUNCTION public.cleanup_stale_phone_changes(interval) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_stale_phone_changes(interval) FROM anon;
REVOKE ALL ON FUNCTION public.cleanup_stale_phone_changes(interval) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_stale_phone_changes(interval) TO service_role;

-- 2. Schedule hourly cleanup via pg_cron if pg_cron is enabled
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid)
    FROM cron.job
    WHERE jobname = 'cleanup_stale_phone_changes_hourly';

    PERFORM cron.schedule(
      'cleanup_stale_phone_changes_hourly',
      '0 * * * *',
      $cron$SELECT public.cleanup_stale_phone_changes(interval '24 hours');$cron$
    );
  END IF;
END
$$;

-- ============================================================================
-- ROLLBACK PROCEDURE:
--   DO $$
--   BEGIN
--     IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
--       PERFORM cron.unschedule(jobid)
--       FROM cron.job
--       WHERE jobname = 'cleanup_stale_phone_changes_hourly';
--     END IF;
--   END $$;
--   DROP FUNCTION IF EXISTS public.cleanup_stale_phone_changes(interval);
-- ============================================================================
