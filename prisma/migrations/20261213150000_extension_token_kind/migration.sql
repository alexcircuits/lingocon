-- Separate the browser extension's read-only tokens from the mobile app's read-write ones,
-- and record which authorization code a mobile token came from so each code is single-use.
ALTER TABLE "extension_tokens" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'extension';
ALTER TABLE "extension_tokens" ADD COLUMN "codeNonce" TEXT;
CREATE UNIQUE INDEX "extension_tokens_codeNonce_key" ON "extension_tokens"("codeNonce");
