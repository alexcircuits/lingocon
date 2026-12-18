// Privacy Policy, English version, same format as terms.en.ts. Keep privacy.uk.ts in step.
const PRIVACY_POLICY = `# Privacy Policy

This policy explains what personal data LingoCon keeps, why, who else handles it and what you can do about it. LingoCon has no ads and uses no third-party analytics.

## Who is responsible {#controller}

{{operatorName}}, a private individual based in Ukraine who runs LingoCon as a non-profit project, is responsible for your personal data on LingoCon ("we", "us"). For anything about your data, write to [{{email}}](mailto:{{email}}).

## What we keep {#data}

- **Your account:** name, email address, profile picture and password. The password is stored only as a secure hash, never in readable form. If you sign in with Google or GitHub, we receive your name, email address, profile picture and an account ID from them.
- **What you create:** languages, dictionaries, grammar pages, articles, texts, courses, comments, modules, uploads and their edit history.
- **How you use LingoCon:** learning progress (lessons, reviews, XP, streaks, leagues), favorites, follows, notifications and badges.
- **Security records:** sign-in sessions, links for confirming your email and resetting your password, and access tokens you create.
- **Visit statistics:** counted without cookies and without storing your IP address. [Cookies & statistics](/cookies) explains how.
- **Server logs:** like most websites, our server keeps technical logs, including IP addresses, for security and troubleshooting.
- **Survey answers:** if you answer a community survey, your answers are stored without your name or account.

## Why we use it {#purposes}

- **To run your account and LingoCon:** to show your work, save your progress and send account emails (confirming your address, resetting your password, warning about email changes). Legal basis: our agreement with you, the [Terms of Use](/terms).
- **To keep LingoCon safe and working:** to stop abuse and spam, fix errors and count visits. Legal basis: our legitimate interest in a safe, working service.
- **To improve LingoCon's tools, such as the word generator:** with the content of public languages, as the [Terms of Use](/terms#word-generator) explain. Legal basis: our legitimate interest in better tools for creators. You can switch this off at any time.
- **To meet legal duties:** for example, to answer a valid court order. Legal basis: legal obligation.

We send no marketing emails.

## Who else handles it {#processors}

We use a few services to run LingoCon. They handle data only on our behalf:

- **Hostinger:** the server LingoCon runs on, in Lithuania (EU).
- **Cloudflare:** delivers the site and protects it from attacks. It sees your IP address and the pages you open.
- **Oracle Cloud:** keeps our encrypted backups, in Sweden (EU).
- **Resend:** sends account emails (USA).
- **Amazon Web Services (Polly):** turns pronunciations into audio. It receives only the pronunciation, not who you are.
- **Google and GitHub:** only if you choose to sign in with them.
- **Open Collective:** only if you donate. Your donation is handled on their site, under their privacy policy.

Some of these companies are based outside Ukraine and the EU, mainly in the USA. When data goes there, it is protected by safeguards such as the European Commission's standard contractual clauses.

## What other people can see {#public}

- Your public profile: name, profile picture, the date you joined, your public languages, badges, followers and public activity.
- Public and unlisted languages, and the comments you post.
- Your email address is never shown to other users.

## How long we keep it {#retention}

- **Account and content:** while your account exists. When you delete your account, it is removed from LingoCon right away.
- **Backups:** encrypted and replaced over time. Deleted data can stay in them for up to six months.
- **Visit statistics:** detailed records for 90 days, then only daily totals.
- **Email links:** confirmation links expire after 24 hours, password reset links after 1 hour.
- **Server logs:** only as long as needed for security and troubleshooting.

## Your rights {#rights}

You can:

- see and correct your data in [Settings](/settings);
- download your languages at any time from each language's settings;
- delete your account in [Settings](/settings);
- ask us for a copy of all your data, or ask us to correct it, delete it or limit how we use it;
- object to how we use your data, including switching off [learning from your languages](/terms#word-generator);
- complain to a data protection authority. In Ukraine this is the Ukrainian Parliament Commissioner for Human Rights; in the EU, the authority in your country.

Write to [{{email}}](mailto:{{email}}). We answer within one month.

## Security {#security}

LingoCon uses encrypted connections (HTTPS). Passwords are stored as secure hashes. Backups are encrypted, and only we can read them. No system is perfectly safe: if a breach puts your data at risk, we will tell you and the authorities as the law requires.

## Children {#children}

You must be at least 13 to use LingoCon. If you are under 16, a parent or guardian must agree. If you think a child under 13 has an account, write to us and we will delete it.

## Cookies {#cookies}

LingoCon uses only the cookies it needs to work: to keep you signed in, for security and to remember your language. [Cookies & statistics](/cookies) has the full list.

## Changes {#changes}

If we change this policy in a way that matters, we will tell you on the site before the change applies. The date at the top shows which version this is.

This policy is available in English and Ukrainian. If the two versions differ, the Ukrainian version applies to users in Ukraine, and the English version to everyone else.
`

export default PRIVACY_POLICY
