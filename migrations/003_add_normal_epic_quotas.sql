-- Migration: Add Normal/Epic Quota System to PROMPTLIFY
-- Date: 2024
-- Description: Extends the user schema to support Normal and Epic prompt quotas with conversion ratios

-- Add new columns to users table for Normal/Epic quota system
ALTER TABLE users ADD COLUMN IF NOT EXISTS normal_quota INTEGER DEFAULT 50;
ALTER TABLE users ADD COLUMN IF NOT EXISTS epic_quota INTEGER DEFAULT 3;  
ALTER TABLE users ADD COLUMN IF NOT EXISTS normal_used INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS epic_used INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS conversion_ratio INTEGER DEFAULT 3; -- 3 for Basic, 2 for Pro/Power
ALTER TABLE users ADD COLUMN IF NOT EXISTS mix_preference JSONB DEFAULT '{"normal": 50, "epic": 3}'::jsonb;

-- Update existing users with default quotas based on their plan
UPDATE users SET 
  normal_quota = CASE 
    WHEN plan = 'basic' THEN 50
    WHEN plan = 'pro' THEN 85  
    WHEN plan = 'power' THEN 110
    ELSE 15  -- free plan
  END,
  epic_quota = CASE 
    WHEN plan = 'basic' THEN 3
    WHEN plan = 'pro' THEN 8
    WHEN plan = 'power' THEN 12  
    ELSE 0   -- free plan
  END,
  conversion_ratio = CASE
    WHEN plan = 'basic' THEN 3
    WHEN plan IN ('pro', 'power') THEN 2
    ELSE 3   -- default
  END,
  mix_preference = CASE
    WHEN plan = 'basic' THEN '{"normal": 50, "epic": 3}'::jsonb
    WHEN plan = 'pro' THEN '{"normal": 85, "epic": 8}'::jsonb  
    WHEN plan = 'power' THEN '{"normal": 110, "epic": 12}'::jsonb
    ELSE '{"normal": 15, "epic": 0}'::jsonb -- free plan
  END
WHERE normal_quota IS NULL;

-- Create function to update Normal/Epic quota
CREATE OR REPLACE FUNCTION update_user_normal_epic_quota(
  p_email text,
  p_prompts_used integer DEFAULT 1,
  p_mode text DEFAULT 'normal'
) 
RETURNS boolean 
LANGUAGE plpgsql 
SECURITY DEFINER 
AS $$
BEGIN
  IF p_mode = 'epic' THEN
    -- Update epic usage
    UPDATE users 
    SET epic_used = epic_used + p_prompts_used,
        updated_at = NOW()
    WHERE email = p_email
    AND epic_used + p_prompts_used <= epic_quota;
    
    IF NOT FOUND THEN
      RETURN FALSE;
    END IF;
  ELSE
    -- Update normal usage  
    UPDATE users 
    SET normal_used = normal_used + p_prompts_used,
        updated_at = NOW()
    WHERE email = p_email
    AND normal_used + p_prompts_used <= normal_quota;
    
    IF NOT FOUND THEN
      RETURN FALSE;
    END IF;
  END IF;
  
  RETURN TRUE;
END;
$$;

-- Create function to get user quota info including Normal/Epic
CREATE OR REPLACE FUNCTION get_user_normal_epic_quota(p_email text)
RETURNS TABLE(
  plan text,
  normal_quota integer,
  epic_quota integer,
  normal_used integer, 
  epic_used integer,
  normal_remaining integer,
  epic_remaining integer,
  conversion_ratio integer,
  can_convert_normal_to_epic boolean
) 
LANGUAGE plpgsql 
SECURITY DEFINER 
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.plan::text,
    u.normal_quota,
    u.epic_quota,
    u.normal_used,
    u.epic_used,
    (u.normal_quota - u.normal_used) as normal_remaining,
    (u.epic_quota - u.epic_used) as epic_remaining,
    u.conversion_ratio,
    ((u.normal_quota - u.normal_used) >= u.conversion_ratio) as can_convert_normal_to_epic
  FROM users u 
  WHERE u.email = p_email
  AND u.is_active = true;
END;
$$;

-- Create function to reset monthly quotas (for renewal process)
CREATE OR REPLACE FUNCTION reset_monthly_quotas(p_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE users 
  SET normal_used = 0,
      epic_used = 0,
      quota_reset_date = (DATE_TRUNC('month', NOW()) + INTERVAL '1 month')::date,
      updated_at = NOW()
  WHERE email = p_email;
  
  RETURN FOUND;
END;
$$;

-- Create function to update user's mix preference
CREATE OR REPLACE FUNCTION update_mix_preference(
  p_email text,
  p_normal_count integer,
  p_epic_count integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER  
AS $$
BEGIN
  UPDATE users
  SET mix_preference = jsonb_build_object('normal', p_normal_count, 'epic', p_epic_count),
      updated_at = NOW()
  WHERE email = p_email;
  
  RETURN FOUND;
END;
$$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_quota_fields ON users(normal_used, epic_used, normal_quota, epic_quota);
CREATE INDEX IF NOT EXISTS idx_users_plan_active ON users(plan, is_active) WHERE is_active = true;

-- Add comments for documentation
COMMENT ON COLUMN users.normal_quota IS 'Monthly quota for Normal prompts (≈1,600-1,700 tokens)';
COMMENT ON COLUMN users.epic_quota IS 'Monthly quota for Epic prompts (≈2,000 tokens)';
COMMENT ON COLUMN users.normal_used IS 'Normal prompts used this month';
COMMENT ON COLUMN users.epic_used IS 'Epic prompts used this month';
COMMENT ON COLUMN users.conversion_ratio IS 'How many Normal prompts = 1 Epic prompt (3 for Basic, 2 for Pro/Power)';
COMMENT ON COLUMN users.mix_preference IS 'User preferred Normal/Epic mix for next renewal';

-- Grant permissions
GRANT EXECUTE ON FUNCTION update_user_normal_epic_quota(text, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_normal_epic_quota(text) TO authenticated;  
GRANT EXECUTE ON FUNCTION reset_monthly_quotas(text) TO authenticated;
GRANT EXECUTE ON FUNCTION update_mix_preference(text, integer, integer) TO authenticated;