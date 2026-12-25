-- Add admin-configurable campaign name, manual coupon code, and popup copy to welcome_campaign_settings
ALTER TABLE public.welcome_campaign_settings
  ADD COLUMN IF NOT EXISTS campaign_name text NOT NULL DEFAULT 'Welcome Gift',
  ADD COLUMN IF NOT EXISTS coupon_code text,
  ADD COLUMN IF NOT EXISTS popup_heading text NOT NULL DEFAULT 'Your First Order Deserves a Little Something Extra.',
  ADD COLUMN IF NOT EXISTS popup_description text NOT NULL DEFAULT 'Sign in with your name and mobile number to unlock your exclusive welcome discount.';

ALTER TABLE public.welcome_campaign_settings
  ALTER COLUMN popup_delay_seconds SET DEFAULT 5;
