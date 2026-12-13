/**
 * Third-party tools LingoCon is planned, built and run with. Shown in the
 * footer and on /about, and listed in /llms.txt, so the three stay in step.
 *
 * Only list a tool here if LingoCon really uses it (confirmed by the owner on
 * 2026-12-11 for these three). Text lives in messages under `toolsWeUse.<id>`.
 *
 * Why the links are safe for search (Google spam policies):
 * - Each one is a tool we actually use, named by its brand, with a plain
 *   description of what we use it for: no keyword anchors, nothing hidden.
 * - In the site-wide footer they carry rel="nofollow": Google's link-spam
 *   policy names "widely distributed links in the footers or templates of
 *   various sites", so the footer does not pass ranking credit.
 * - On /about they are ordinary editorial links inside text that explains them,
 *   which is how Google expects sites to cite the tools they use.
 */
export const TOOLS_WE_USE = [
  { id: "flokzy", name: "Flokzy", url: "https://flokzy.com" },
  { id: "codesea", name: "CodeSea", url: "https://codesea.io" },
  { id: "noirid", name: "Noir ID", url: "https://id.noir.bzh" },
] as const

export type ToolWeUse = (typeof TOOLS_WE_USE)[number]
