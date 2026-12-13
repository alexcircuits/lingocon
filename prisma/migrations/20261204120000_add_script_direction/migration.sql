-- Writing direction for a language's custom script font. Additive: one column with a
-- default, so every existing language keeps rendering left to right.
ALTER TABLE "languages" ADD COLUMN     "scriptDirection" TEXT NOT NULL DEFAULT 'ltr';
