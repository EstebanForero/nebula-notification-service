-- Add web push columns to users table
-- Run this migration in your PostgreSQL database

ALTER TABLE users
ADD COLUMN IF NOT EXISTS webpush_endpoint TEXT,
ADD COLUMN IF NOT EXISTS webpush_p256dh TEXT,
ADD COLUMN IF NOT EXISTS webpush_auth TEXT;

-- Create indexes for better performance on web push queries
CREATE INDEX IF NOT EXISTS idx_users_webpush_endpoint ON users(webpush_endpoint) WHERE webpush_endpoint IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN users.webpush_endpoint IS 'Web Push API endpoint URL for push notifications';
COMMENT ON COLUMN users.webpush_p256dh IS 'Web Push P-256dh public key (base64 encoded)';
COMMENT ON COLUMN users.webpush_auth IS 'Web Push authentication secret (base64 encoded)';