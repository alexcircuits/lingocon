-- Terms of Use / Privacy Policy acceptance and the word generator choice (both per user).
ALTER TABLE "users" ADD COLUMN "termsAcceptedVersion" TEXT;
ALTER TABLE "users" ADD COLUMN "termsAcceptedAt" TIMESTAMP(3);
ALTER TABLE "users" ADD COLUMN "wordGeneratorOptOut" BOOLEAN NOT NULL DEFAULT false;
