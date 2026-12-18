/**
 * The current version of the Terms of Use and the Privacy Policy: the date, plus `.N` for a later
 * version on the same day. Stored in users.termsAcceptedVersion.
 *
 * Changing it asks every signed-in user to accept again (see `TermsPrompt`), so change it only
 * when the documents change in a way that matters, and say what changed in the prompt.
 *
 * History: 2026-12-18 first version (the word generator learns from public dictionaries' words);
 * 2026-12-18.2 LingoCon's tools may learn from everything public in public languages.
 */
export const LEGAL_VERSION = "2026-12-18.2"

/** Shown as "Last updated" on both documents. */
export const LEGAL_UPDATED = new Date("2026-12-18T00:00:00Z")

/**
 * Who runs LingoCon, as the documents name them. `{{operatorName}}` and `{{email}}` in the
 * document text are replaced with these, so every version stays in step. The name is spelled
 * per document language.
 */
export const LEGAL_OPERATOR = {
  name: { en: "Oleksandr Chepkov", uk: "Олександр Чепков" },
  email: "support@noirsystems.com",
} as const

/** Pages that explain the documents: the acceptance prompt never covers them. */
export const LEGAL_PATHS = ["/terms", "/privacy", "/cookies"] as const
