-- Optional expiry timestamp for subscription-based business access.
ALTER TABLE "Business"
ADD COLUMN "subscriptionExpiresAt" TIMESTAMP(3);
