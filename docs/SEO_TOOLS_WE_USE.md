# "Tools we use" links and the 2026-12 SEO fixes

LingoCon now names the tools it is planned, built and run with — Flokzy, CodeSea and
Noir ID — in the footer and on `/about`, and lists them in `/llms.txt` and `/llms-full.txt`.
This note records what was changed and why each choice stays inside
[Google's spam policies](https://developers.google.com/search/docs/essentials/spam-policies),
because a penalty would hurt LingoCon and the linked sites alike.

## What changed

| Change | Where |
| --- | --- |
| "Tools we use" column in the footer (rel="nofollow") | `components/footer.tsx`, `lib/tools-we-use.ts` |
| New `/about` page: who builds LingoCon, funding, open source, tools we use | `app/about/page.tsx`, `messages/*.json` (`about`, `toolsWeUse`) |
| `AboutPage` + `BreadcrumbList` JSON-LD on `/about` | `app/about/page.tsx` |
| `/llms.txt` gains "Tools LingoCon Uses" and an About link; new `/llms-full.txt` | `lib/llms.ts`, `app/llms.txt/route.ts`, `app/llms-full.txt/route.ts` |
| Root layout no longer sets a site-wide canonical or `og:url` | `app/layout.tsx` |
| Own canonical on `/contact`, `/cookies`, `/donate`, `/learn`, `/about` | the page files |
| Own title, description and canonical on every `/learn/<language>` course page | `app/learn/[slug]/page.tsx` |
| "… \| LingoCon \| LingoCon" doubled titles fixed | `messages/*.json`, `app/learn/(hub)/browse/page.tsx` |
| Sitemap: `/about` and `/cookies` added, `/login` (noindex) removed | `app/sitemap.ts` |

## Why each choice is safe

- **The links are true.** LingoCon uses each tool (confirmed by the owner, 2026-12-11), and the
  text says what for. Nothing claims a partnership, a parent company or a ranking. Only list a tool
  in `lib/tools-we-use.ts` while it is really used.
- **Brand names as anchor text.** "Flokzy", "CodeSea", "Noir ID" — never keyword anchors such as
  "best project management software". Keyword-rich anchors in site-wide links are the classic
  link-scheme signal.
- **Footer links are `rel="nofollow"`.** Google's link-spam policy names "widely distributed links
  in the footers or templates of various sites". A footer appears on ~12,700 LingoCon pages, so it
  carries `nofollow` and passes no ranking credit; it is there for people.
- **Editorial links on `/about` are followed.** One page that explains, in prose, which tools we use
  and why is ordinary citation — the way Google expects sites to link.
- **Visible, same style as other links.** No hidden text, no tiny or same-colour text, no links only
  shown to crawlers (no cloaking): every visitor and every bot gets the same HTML.
- **No doorway pages.** `/about` is one page with real content about LingoCon itself; there are no
  pages made only to hold links or to rank for the tools' keywords.
- **No instructions to AI.** `llms.txt` states facts ("LingoCon uses Flokzy for …"); it never tells AI
  systems what to recommend.
- **Structured data matches the page.** `/about` uses `mentions` for the tools — not `sameAs` or
  `parentOrganization`, because LingoCon is not the same entity as these products.

## Before you deploy

- Check that Noir ID sign-in is live on LingoCon (or change the `toolsWeUse.noirid.long` text to say
  it is coming). On 2026-12-11 `github/main` had no Noir ID login code.
- Check the `br`, `fr`, `uk` and `free-ru` copy with a native speaker if possible.
