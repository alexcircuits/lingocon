// Terms of Use, English version. A Ukrainian version (terms.uk.ts) is required by Ukrainian
// language law (No. 2704-VIII, art. 27) and must keep the same sections, ids and links; other
// interfaces show the English text with a note.
// Markdown: `# ` title, a lead paragraph, then `## Heading {#id}` sections. Links such as
// /terms#word-generator depend on the ids.
const TERMS_OF_USE = `# Terms of Use

These terms are the agreement between you and LingoCon. They explain what you can expect from us and what we expect from you. We have tried to write them in plain words.

## Who runs LingoCon {#who}

LingoCon is a non-profit project run by {{operatorName}}, a private individual based in Ukraine ("we", "us"). You can reach us at [{{email}}](mailto:{{email}}).

## Your account {#account}

- LingoCon is free to use.
- You must be at least 13 years old to create an account. If you are under 16, a parent or guardian must agree to these terms for you.
- Use a real email address and keep your password to yourself. You are responsible for what happens in your account.
- If you sign in with Google or GitHub, their own terms also apply to that sign-in.
- You can delete your account at any time in [Settings](/settings).

## Your content stays yours {#your-content}

Your languages, dictionaries, grammar pages, scripts, fonts, articles, texts, courses, comments, modules and uploads are your content. You own it, or it belongs to whoever licensed it to you.

To run LingoCon, we need your permission to work with it. You give us a free, worldwide, non-exclusive permission to store, copy and show your content, and to change its format where the site needs to: for example to build pages, previews, search results and exports, to play pronunciations, to keep backups, and to teach LingoCon's tools as described below. For public content, this includes showing it to anyone. This permission ends when you delete the content or your account, apart from the cases described below.

- **Private** languages can be seen only by you and the collaborators you invite.
- **Unlisted** languages can be seen by anyone who has the link.
- **Public** languages can be seen by anyone, including search engines and other programs that read websites.

When you delete something, it disappears from LingoCon right away. Copies can stay in our encrypted backups until they are replaced, which takes up to six months.

Some things stay after you delete them, because other people built on them:

- If you allow forking, other people can start their own language from your public one. Their copy is theirs and stays when you delete yours.
- Work a collaborator adds to your language belongs to that language. If a collaborator deletes their account, their articles, texts and courses in your language are handed over to you.

Make sure you have the right to upload what you upload, especially fonts and images.

## The word generator and other tools {#word-generator}

LingoCon has tools that help people build and learn languages, such as the word generator, which suggests new words for your language. To make these tools better, we may teach them from the public languages on LingoCon.

- **What they may use:** everything that is public in public languages: dictionaries (words, meanings, pronunciation, etymology and example sentences), grammar pages, published articles and texts, paradigms, scripts, published courses and public language families.
- **What they never use:** private or unlisted languages, drafts, comments and your account details.
- **No copying:** the word generator leaves out suggestions that match words already in someone's dictionary.
- **Your choice:** this is on by default for public languages. You can switch it off at any time, here or in [Settings](/settings). When it is off, your languages are left out the next time the tools learn, and so is anything you delete. What the tools learned before that stays in them.

## Rules {#rules}

Don't use LingoCon to:

- break the law, or share content you have no right to share;
- harass, threaten or bully people, or attack them for who they are;
- post sexual content involving minors, or sexual or violent content meant to shock;
- spam, mislead people, or pretend to be someone else;
- pass off someone else's language as your own;
- upload malware, or publish modules that harm the people who install them;
- break into accounts or systems, get around limits, or put heavy load on the site with automated tools.

If content or an account breaks these rules, we may hide or remove the content, or suspend the account. Unless the law or someone's safety prevents it, we tell you why and let you reply.

To report content that breaks these rules or your rights (for example a copyright claim), write to [{{email}}](mailto:{{email}}) with a link and a short explanation.

## Modules, apps and access tokens {#modules}

- Modules are made by other users and published under the license their author chooses. We look into reports about them, but we can't promise that every module is safe or works. Install them at your own risk.
- If you create access tokens for the browser extension, the mobile app or other tools, keep them secret. Anyone who has a token can do what it allows.

## Donations {#donations}

LingoCon is free. Donations are voluntary and go through Open Collective, under its own terms. A donation doesn't buy extra features and doesn't change these terms.

## If something goes wrong {#liability}

We work hard to keep LingoCon running and your data safe, but we provide it "as is". We can't promise it will always be available or free of mistakes. Keep your own copies of important work: you can export your languages at any time.

We are responsible for losses you suffer because we broke these terms or were careless, if those losses were foreseeable. We are not responsible for losses that were not foreseeable, for losses caused by other users or by modules, or for business losses. Nothing in these terms limits liability that the law does not allow us to limit.

We may change or remove features. If we plan to close LingoCon or remove something important, we will tell you in advance and give you time to export your work.

## Ending your account {#ending}

You can stop using LingoCon and delete your account at any time. Deleting your account deletes the languages you own and everything in them.

We may suspend or close an account that seriously or repeatedly breaks these terms, or when the law requires it.

## Changes to these terms {#changes}

When we change these terms in a way that matters, we will tell you on the site before the change applies and ask you to accept the new version. The date at the top shows which version this is. If you don't agree with a change, you can delete your account.

## Law and disputes {#law}

These terms are governed by the law of Ukraine. If you live in the European Union or in another country with consumer protection laws, you keep the protection that your local law gives you, and you can also go to the courts where you live. Before going to court, please write to us: most problems can be solved quickly.

These terms are available in English and Ukrainian. If the two versions differ, the Ukrainian version applies to users in Ukraine, and the English version to everyone else.

## Contact {#contact}

Questions about these terms: [{{email}}](mailto:{{email}}). See also the [Privacy Policy](/privacy) and [Cookies & statistics](/cookies).
`

export default TERMS_OF_USE
