# The "Built by Yves" badge

A small floating badge for sites Yves builds. It credits him, shows his other work, takes a
message, and links back to yveskwameh.com. One script tag on the client site, served from
this repo, so every change here reaches every site carrying it on the next deploy.

## Add it to a site

Paste before `</body>` (Webflow: Site settings > Custom code > Footer code. Framer: Site
settings > General > Custom code > End of body tag):

```html
<script src="https://yveskwameh.com/badge.js" defer></script>
```

Options, all optional, as attributes on the same tag:

| Attribute | Values | Default |
|---|---|---|
| `data-position` | `bottom-right`, `bottom-left`, `top-right`, `top-left`, `bottom-center` | `bottom-right` |
| `data-theme` | `auto` (the opposite of the page behind it), `dark`, `light` | `auto` |
| `data-offset` | distance from the edge in px | `20` |
| `data-nudge` | `off` stops the chat bubbles | on |

Example: `<script src="https://yveskwameh.com/badge.js" data-position="bottom-left" data-theme="light" defer></script>`

## What it does

- **Tag**: Yves's photo with a green dot, a label that turns over between "Built by Yves",
  "Like this site?" and "Let's build yours", and a teal arrow. It rises out of its corner a
  second after the page loads. It never moves under the cursor. It opens the
  card when hovered for 0.18s, or the instant it is pressed (on pointerdown, not on release),
  and a tap on phones. While the card is open the tag stays where it is, says "Close" and its
  arrow turns into an X, so the tag is always the way to open and close the card
- **Layout**: the card opens above the tag (below it for top positions), never on top of
  it, so a fast second click on the tag can only close the card and can never land on a
  link. For the first 0.28s the card also ignores clicks, and a second press on the tag
  within 0.4s of opening is ignored, so a double click counts as one
- **Card**: About, Work and Message tabs, the trust chips, and "See more at yveskwameh.com"
  - About: one line, plus three "Ask me about" prompts that open Work or Message with a
    subject and first line written (never over something the visitor already typed)
  - Work: a rail of case studies, each opening its page on yveskwameh.com
  - Message: the Mail window's form, see below
- **Closing**: the close button, Esc, a click outside, or moving the mouse away when the
  card was opened by hover and nothing inside has been clicked or typed into
- **Chat bubbles** (replace the old peek and scroll bubble): Yves "types" to the visitor.
  Each message starts as three typing dots in a bubble that grows out of the tag, then the
  same bubble opens out into the words. Quick replies under the messages grow into the card
  on the right tab (Message comes with a subject and first line filled in)
  - Greeting, 8s after arrival, on the visitor's first visit to that site only:
    "Hi, I'm Yves. I designed and built this site." / "Want one like it?" /
    [See my work] [Message me]
  - Showcase, at intervals of 45 to 60s: "I also built <project>" with its thumbnail
    and [See my work]. Rotates through the case studies
  - Leaving (desktop): when the cursor heads for the tabs or address bar, once per visit:
    "Before you go, here's what else I've built" with a project
  - Reading (desktop): after most of the page is scrolled: "Enjoying the site? Say hi."
    with [Message me]
  - Unanswered bubbles tuck back into the tag after 10s and leave a red "1" on it.
    Hovering the bubbles holds them; a small X dismisses them
  - Limits: four conversations per visit, never while the visitor is scrolling or the card
    is open, nothing at all once the card has been opened. Phones get the greeting only
- **Theme**: reads the page's background behind the badge and takes the opposite, so it is
  dark on light sites and light on dark ones. Re-read when scrolling stops, never while open
- On phones the card is a full width sheet. Reduced motion turns every animation off

## The motion rule

Nothing appears from nowhere. Every change grows out of the element the visitor touched:

- The card grows up out of the tag: it stays still and is revealed from a tag-sized shape
  at the edge next to the tag, so nothing inside it travels (the photo stays put). Closing
  folds it back down to that edge
- A tab swipes its screen in from its own side: Message, to the right, pushes the old
  screen left. The tab indicator reaches across to the new tab before letting go of the old
- A prompt or a project card stretches into the screen it opens
- Send shrinks into a spinning circle, and on success that circle travels up and grows
  into the check mark. "Write another" grows back into the form
- Hover never scales or zooms anything. Instead:
  - Tag: teal ink spreads from the exact point the cursor came in, and drains toward
    where it left
  - Tabs: the selected pill leans toward the tab being pointed at, as if pulled
  - Buttons (See more, Send, Write another, All projects): the label rolls up and an
    identical copy rolls in under it, and the arrow leaves top right and comes back from
    bottom left
  - Ask me about prompts: a teal wash sweeps in from the left and the text eases over
  - Project cards: focus pull. The card under the cursor stays sharp while the others
    fade back, and a teal "View case study" strip rises out of its screenshot
  - Close: the X turns a quarter

Anything added later follows this. If a new piece cannot say which element it came from,
it does not ship.

## The form

The same rules as the Mail window (`MailApp.astro`, `scripts/mail.ts`): From, Subject and
Message with visible labels, maxlength 120 / 120 / 4000, an email pattern on top of
`type="email"` with the message "Add the ending, like gmail.com", browser validation (no
`novalidate`), `:user-invalid` marks only touched fields, a checkbox honeypot, and
`data-state` sending / failed. A failure keeps the message and shows the address. The
subject reaches Yves as `[client-domain.com] Their subject`.

## Icons

[Hugeicons](https://hugeicons.com) free set (MIT), the `@hugeicons/core-free-icons`
devDependency. `src/pages/badge.js.ts` imports only the icons the badge uses and bakes them
into `/badge.js` as SVG, so nothing loads from Hugeicons at runtime. To add one, import it
there and add it to the `icons` map, then use `ic('name')` in `src/badge/badge.js`.

## Where things live

- `src/badge/badge.js`: the badge itself, plain JS with no dependencies
- `src/pages/badge.js.ts`: wraps it at build time with Yves's details, the case studies,
  the avatar and the form key, and writes `/badge.js`. The trust chips and the About line
  are constants at the top of this file
- `public/_headers`: `/badge.js` is cached for 5 minutes, then served stale while it
  refreshes, so an edit reaches every site within minutes
- `tools/badge-demo.html`: a playground page with background, position and theme controls,
  and a Reset visit button that forgets the visit so the greeting shows again

## Changing it

- New case study: nothing to do. It appears in Work on the next deploy (Yves Desktop is
  left out, since a visitor is already on a site he built)
- Copy, colours, animation: edit `src/badge/badge.js` or the constants in
  `src/pages/badge.js.ts`, then push
- Try it locally: `npm run preview:badge` (port 4322, so it can run beside another
  project on 4321), then open `tools/badge-demo.html` in a browser. Images still load
  from the live site

## Rules it keeps

- Shadow DOM (closed), so the client's CSS cannot break it and it cannot touch theirs
- Every link is `rel="nofollow"`, as Google asks of "designed by" credit links, so the
  badge never costs the client anything in search. Links carry `?ref=<client domain>` so
  Cloudflare analytics shows which sites send visitors
- The output is ASCII only, so it reads correctly on a page with no charset
- Nothing loads until the client's page has (`defer`), it causes no layout shift, and it
  respects reduced motion. About 18KB gzipped
- It is not loaded on yveskwameh.com, so it does not count toward the site's 10KB budget

## Before putting it on a site

Only on Yves's own clients' sites, with the client's agreement. Not on Minerva Creative Co.
work, which is Matt's studio and partly white label. A client site with a strict Content
Security Policy needs `https://yveskwameh.com` allowed in `script-src` and `img-src`, and
`https://api.web3forms.com` in `connect-src`.
