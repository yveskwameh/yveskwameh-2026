/*
 * "Built by Yves" badge. Served as /badge.js and embedded on sites Yves builds:
 *
 *   <script src="https://yveskwameh.com/badge.js" defer></script>
 *
 * Options, all optional, as attributes on that script tag:
 *   data-position  bottom-right (default) | bottom-left | top-right | top-left | bottom-center
 *   data-theme     auto (default: the opposite of the page behind it) | dark | light
 *   data-offset    distance from the edge in px, default 20
 *   data-nudge     "off" stops the chat bubbles (greeting, project showcase, exit and scroll)
 *
 * Wrapped at build time by src/pages/badge.js.ts, which defines `D` (Yves's details, the
 * case studies, the form endpoint and key) from the same sources as the site.
 *
 * THE MOTION RULE. Nothing appears from nowhere. Every change grows out of the element the
 * visitor touched: the tag grows into the card and shrinks back into it, a tab swipes its
 * screen in from its own side, a prompt or a project card stretches into what it opens,
 * the Send button turns into the check mark. If a new piece of UI cannot say which element
 * it came from, it does not ship. docs/BADGE.md has the longer version.
 *
 * THE FORM follows src/components/apps/MailApp.astro and src/scripts/mail.ts: From,
 * Subject, Message with visible labels, the same maxlengths and email pattern, the browser
 * does the validation (no novalidate), :user-invalid marks a field only once it has been
 * touched, a checkbox honeypot, and sending / sent / failed states where a failure never
 * loses the message and shows the address instead.
 *
 * Closed shadow root, so the host site's CSS cannot reach in and ours cannot leak out.
 */
if (!window.__yvesBadge) {
  window.__yvesBadge = true;

  const me = document.currentScript || document.querySelector('script[src*="badge.js"]');
  const opt = (k, d) => (me && me.getAttribute('data-' + k)) || d;
  const position = opt('position', 'bottom-right');
  const themeOpt = opt('theme', 'auto');
  const offset = parseInt(opt('offset', '20'), 10) || 20;
  const nudgeOn = opt('nudge', 'on') !== 'off';
  const host = location.hostname.replace(/^www\./, '') || 'this site';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = position.startsWith('top');
  const left = position.endsWith('left');
  const center = position.endsWith('center');
  const side = center ? 'center' : left ? 'left' : 'right';

  // Every link is nofollow, as Google asks of credit links, so the badge never costs the
  // client anything in search. Each carries ?ref= so analytics shows which site sent who.
  const link = (path) => D.site + path + (path.includes('?') ? '&' : '?') + 'ref=' + encodeURIComponent(host);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
               set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };

  /* Motion vocabulary. OUT is a long settle for things growing open, SPRING overshoots a
     touch for things that move from one place to another, IN is for things going away. */
  const OUT = 'cubic-bezier(.16,1,.3,1)';
  const SPRING = 'cubic-bezier(.34,1.4,.5,1)';
  const IN = 'cubic-bezier(.5,0,.75,0)';
  const done = { finished: Promise.resolve(), cancel() {} };
  // The transform that puts a box where another box is: the start of a move from A to B.
  const flipFrom = (from, to) => `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width})`;
  const anim = (node, kf, o) => (reduce || !node.animate ? done : node.animate(kf, { duration: 420, easing: OUT, ...o }));

  /* Icons are Hugeicons (MIT), baked in by badge.js.ts so only these few ship. */
  const ic = (n, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" aria-hidden="true">${D.icons[n]}</svg>`;
  const I = {
    arrow: ic('arrow'), close: ic('close', 18), prev: ic('prev'), next: ic('next'),
    user: ic('user'), grid: ic('grid'), mail: ic('mail'), send: ic('send'), check: ic('check', 30),
  };

  const el = document.createElement('yves-badge');
  const root = el.attachShadow({ mode: 'closed' });
  const N = D.projects.length;

  const cards = D.projects.map((p) => `
    <a class="card" href="${esc(link('/work/' + p.id + '/'))}" target="_blank" rel="nofollow noopener">
      <span class="shot"><img src="${esc(D.site + p.image)}" alt="" loading="lazy" decoding="async" width="240" height="135"><span class="view-cs">View case study <span class="tp">${I.arrow}</span></span></span>
      <span class="meta"><b>${esc(p.title)}</b><small>${esc(p.role)} · ${esc(p.year)}</small></span>
      <span class="sum">${esc(p.summary)}</span>
    </a>`).join('');

  root.innerHTML = `<style>
:host{all:initial;position:fixed;z-index:2147483000;${top ? 'top' : 'bottom'}:${offset}px;${center ? 'left:50%;transform:translateX(-50%)' : side + ':' + offset + 'px'};
  font:14px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;
  --bg:#141417;--bg2:#202024;--ink:#f5f5f3;--mute:#a1a1a6;--line:rgba(255,255,255,.12);--field:rgba(255,255,255,.07);
  --acc:#0e9c8d;--on-acc:#fff;--ok:#28c840;--bad:#ff5f57;--shadow:rgba(0,0,0,.45);color:var(--ink)}
:host([data-t=light]){--bg:#fff;--bg2:#f4f4f2;--ink:#16161a;--mute:#6b6b70;--line:rgba(22,22,26,.12);--field:rgba(22,22,26,.045);--acc:#077167;--shadow:rgba(20,20,30,.22)}
*{box-sizing:border-box;margin:0}
button,input,textarea{font:inherit;color:inherit}
a{color:inherit;text-decoration:none}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.wrap{position:relative}

/* ---------- the tag ---------- */
.pill{position:relative;display:flex;align-items:center;gap:10px;height:48px;padding:0 8px 0 6px;border:1px solid var(--line);border-radius:999px;background:var(--bg);color:var(--ink);cursor:pointer;
  box-shadow:0 12px 32px -12px var(--shadow),0 2px 6px rgba(0,0,0,.12);transition:background .4s,border-color .4s,opacity .2s,box-shadow .3s}
.pill::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:radial-gradient(circle at var(--ix,50%) var(--iy,50%),color-mix(in srgb,var(--acc) 30%,transparent),color-mix(in srgb,var(--acc) 12%,transparent) 70%);
  clip-path:circle(0 at var(--ix,50%) var(--iy,50%));transition:clip-path .6s ${OUT}}
.pill.ink::after{clip-path:circle(150% at var(--ix,50%) var(--iy,50%))}
.pill>*{position:relative;z-index:1}
.av{position:relative;flex:none;width:36px;height:36px;border-radius:50%}
.av img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.pill .av::before{content:"";position:absolute;inset:-3px;border-radius:50%;border:2px solid var(--acc);opacity:0}
.ring .av::before{animation:ring 1.4s ease-out 2}
@keyframes ring{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.5)}}
.dot{position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:var(--ok);border:2px solid var(--bg)}
.ticker{position:relative;height:20px;overflow:hidden;min-width:118px;font-weight:600;letter-spacing:-.01em}
.ticker span{position:absolute;left:0;top:0;white-space:nowrap}
.go{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--acc);color:var(--on-acc);transition:transform .45s ${SPRING}}


/* Chat bubbles: Yves "typing" to the visitor. They grow out of the tag and tuck back in. */
.chat{position:absolute;${top ? 'top' : 'bottom'}:58px;${center ? 'left:50%;transform:translateX(-50%)' : side + ':0'};width:270px;display:flex;flex-direction:column;align-items:${center ? 'center' : left ? 'flex-start' : 'flex-end'};gap:6px}
.chat:empty{display:none}
.who-l{font-size:11px;color:var(--mute);padding:0 6px;background:var(--bg);border-radius:999px;border:1px solid var(--line)}
.msg{position:relative;max-width:270px;padding:9px 13px;border-radius:18px;border-${top ? 'top' : 'bottom'}-${left ? 'left' : 'right'}-radius:6px;background:var(--bg);color:var(--ink);border:1px solid var(--line);
  box-shadow:0 14px 34px -14px var(--shadow);font-size:13.5px;line-height:1.4;overflow:hidden;transform-origin:${top ? 'top' : 'bottom'} ${side}}
.msg.link{cursor:pointer}
.msg .in{display:block}
.dots{display:flex;gap:4px;padding:3px 2px}
.dots i{width:7px;height:7px;border-radius:50%;background:var(--mute);animation:dot 1s infinite ease-in-out}
.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}
@keyframes dot{0%,60%,100%{transform:none;opacity:.45}30%{transform:translateY(-4px);opacity:1}}
.pj{display:flex;gap:10px;align-items:center}
.pj img{flex:none;width:68px;height:44px;border-radius:9px;object-fit:cover;object-position:top;border:1px solid var(--line)}
.pj small{display:block;color:var(--mute);font-size:12px}
.qr{display:flex;gap:6px;flex-wrap:wrap;justify-content:${center ? 'center' : left ? 'flex-start' : 'flex-end'}}
.qr button{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid var(--acc);color:var(--acc);font-size:12.5px;font-weight:600;cursor:pointer;
  background:linear-gradient(var(--acc),var(--acc)) no-repeat left/0% 100%,var(--bg);transition:background-size .45s ${OUT},color .3s}
.qr button:hover{background-size:100% 100%,auto;color:var(--on-acc)}
.cx{position:absolute;${top ? 'bottom' : 'top'}:-12px;${left ? 'right' : 'left'}:-12px;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;border:1px solid var(--line);background:var(--bg);color:var(--mute);cursor:pointer;
  opacity:0;transition:opacity .25s,transform .45s ${SPRING};z-index:2}
.chat:hover .cx,.cx:focus-visible{opacity:1}.cx:hover{transform:rotate(90deg);color:var(--ink)}
.cx svg{width:14px;height:14px}
/* Unread: a red "1" on the tag after the bubbles tuck away unanswered. */
.badge{position:absolute;top:-4px;${left ? 'right' : 'left'}:-4px;z-index:2;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#ff3b30;color:#fff;font-size:11px;font-weight:700;line-height:18px;text-align:center;
  border:2px solid var(--bg);transform:scale(0);transition:transform .45s ${SPRING}}
.unread .badge{transform:none}

/* ---------- the card ---------- */
.panel{position:absolute;${top ? 'top' : 'bottom'}:58px;${center ? 'left:50%;margin-left:-195px' : side + ':0'};width:390px;max-height:min(640px,calc(100vh - ${offset * 2 + 58}px));display:flex;flex-direction:column;
  background:var(--bg);border:1px solid var(--line);border-radius:24px;overflow:hidden;box-shadow:0 34px 90px -24px var(--shadow),0 4px 14px rgba(0,0,0,.14);visibility:hidden;pointer-events:none}
.open .panel{visibility:visible;pointer-events:auto}
.open .panel.arming{pointer-events:none}
.go{position:relative}
.tp{display:inline-grid;place-items:center;overflow:hidden}
.tp svg{display:block}
@keyframes tp{0%{transform:none}44%{transform:translate(130%,-130%)}45%{transform:translate(-130%,130%)}100%{transform:none}}
@keyframes tpx{0%{transform:none}44%{transform:translateX(140%)}45%{transform:translateX(-140%)}100%{transform:none}}
@keyframes tpl{0%{transform:none}44%{transform:translateX(-140%)}45%{transform:translateX(140%)}100%{transform:none}}
.chips button:hover .tp svg,.visit:hover .tp svg,.nav a:hover .tp svg{animation:tp .5s ${OUT}}
.nav [data-s="1"]:hover svg{animation:tpx .5s ${OUT}}.nav [data-s="-1"]:hover svg{animation:tpl .5s ${OUT}}
/* Text roll: the label slides up and an identical copy rolls in under it. */
.roll{display:inline-block;overflow:hidden;height:1.35em;line-height:1.35em;vertical-align:top}
.roll>span{display:block;transition:transform .5s ${OUT};text-shadow:0 1.35em currentColor}
:is(.visit,.send,.again,.nav a):hover .roll>span{transform:translateY(-1.35em)}.go i{position:absolute;inset:0;display:grid;place-items:center;transition:transform .45s ${SPRING},opacity .25s}
.gx{opacity:0;transform:rotate(-90deg) scale(.4)}
.open .ga{opacity:0;transform:rotate(90deg) scale(.4)}.open .gx{opacity:1;transform:none}
.head{display:flex;gap:12px;align-items:center;padding:18px 18px 12px}
.head .av{width:52px;height:52px}
.who b{display:block;font-size:16px;letter-spacing:-.01em}.who small{color:var(--mute);font-size:12.5px}
.x{margin-left:auto;align-self:flex-start;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:0;background:var(--field);cursor:pointer;transition:transform .45s ${SPRING},background .2s}
.x:hover{transform:rotate(90deg);background:var(--line)}
.trust{display:flex;gap:6px;flex-wrap:wrap;padding:0 18px 14px}
.trust span{white-space:nowrap;font-size:11px;padding:3px 8px;border-radius:999px;background:var(--field);border:1px solid var(--line);color:var(--mute)}
.trust span b{color:var(--ink);font-weight:600}
.trust .live{display:inline-flex;align-items:center;gap:6px;color:var(--ink)}
.live i{width:7px;height:7px;border-radius:50%;background:var(--ok);animation:blink 2s infinite}
@keyframes blink{0%{box-shadow:0 0 0 0 rgba(40,200,64,.6)}80%,100%{box-shadow:0 0 0 6px rgba(40,200,64,0)}}

/* Tabs. The selected one is a solid inverse pill, so it reads first on either theme. */
.tabs{position:relative;display:grid;grid-template-columns:repeat(3,1fr);margin:0 18px;padding:4px;border-radius:14px;background:var(--field);border:1px solid var(--line)}
.tabs button{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:6px;border:0;background:none;height:34px;border-radius:10px;font-size:13px;font-weight:600;color:var(--mute);cursor:pointer;transition:color .3s,transform .35s ${SPRING}}
.tabs button:hover{color:var(--ink)}
.tabs button[aria-selected=true]{color:var(--bg)}
.tabs button[aria-selected=true]:hover{color:var(--bg)}
.n{font-size:10.5px;min-width:18px;padding:1px 5px;border-radius:999px;background:var(--line);color:inherit}
.tabs button[aria-selected=true] .n{background:color-mix(in srgb,var(--bg) 22%,transparent)}
.ind{position:absolute;top:4px;bottom:4px;left:0;border-radius:10px;background:var(--ink);box-shadow:0 4px 12px -4px var(--shadow);transition:transform .45s ${SPRING},width .45s ${SPRING}}

.body{position:relative;flex:1 1 auto;overflow:hidden}
.view{padding:16px 18px 18px}
.view[hidden]{display:none}
.view.moving{position:absolute;top:0;left:0;right:0}
.body.scroll{overflow-y:auto}
.ghost{position:absolute;z-index:3;pointer-events:none;border-radius:14px;background:var(--field);border:1px solid var(--acc);background-size:cover;background-position:top}

.lead{font-size:14.5px}
.muted{color:var(--mute);font-size:13px;margin-top:6px}
.ask{margin-top:16px;font-size:11.5px;color:var(--mute);text-transform:uppercase;letter-spacing:.07em}
.chips{display:flex;flex-direction:column;gap:7px;margin-top:8px}
.chips button{display:flex;align-items:center;justify-content:space-between;text-align:left;padding:11px 12px;border-radius:12px;border:1px solid var(--line);cursor:pointer;font-size:13.5px;
  background:linear-gradient(90deg,color-mix(in srgb,var(--acc) 16%,transparent),color-mix(in srgb,var(--acc) 6%,transparent)) no-repeat left/0% 100%,var(--field);
  transition:background-size .55s ${OUT},border-color .3s,padding .45s ${OUT}}
.chips button:hover{background-size:100% 100%,auto;border-color:var(--acc);padding-left:16px}

.rail{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 18px;margin:0 -18px -18px;padding:4px 18px 26px;scrollbar-width:none}
.rail::-webkit-scrollbar{display:none}
/* Focus pull: the card under the cursor stays sharp and the others step back, and a
   "View case study" strip rises out of the bottom of its screenshot. Nothing scales. */
.card{position:relative;flex:none;width:240px;scroll-snap-align:start;border-radius:14px;border:1px solid var(--line);background:var(--field);overflow:hidden;
  transition:opacity .4s ${OUT},filter .4s ${OUT},border-color .3s,box-shadow .3s}
.rail:has(.card:hover) .card:not(:hover){opacity:.45;filter:saturate(.3)}
.card:hover{border-color:var(--acc);box-shadow:0 12px 24px -14px var(--shadow)}
.shot{position:relative}
.view-cs{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;padding:8px 10px;font-size:12px;font-weight:600;
  background:var(--acc);color:var(--on-acc);transform:translateY(101%);transition:transform .45s ${OUT}}
.card:hover .view-cs,.card:focus-visible .view-cs{transform:none}
.card:hover .view-cs svg{animation:tp .5s ${OUT}}
.shot{display:block;aspect-ratio:16/9;overflow:hidden;background:var(--bg2)}
.shot img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.meta{display:flex;flex-direction:column;padding:10px 12px 0}.meta small{color:var(--mute);font-size:11.5px}
.sum{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:6px 12px 12px;line-height:1.45;max-height:calc(3em * 1.45);font-size:12.5px;color:var(--mute)}
.nav{display:flex;align-items:center;justify-content:space-between;margin-top:8px}
.nav div{display:flex;gap:6px}
.nav button{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:1px solid var(--line);background:var(--field);cursor:pointer;overflow:hidden;transition:border-color .3s}
.nav button:hover{border-color:var(--acc)}
.nav a{display:inline-flex;gap:4px;align-items:center;font-size:13px;font-weight:600;color:var(--acc)}

/* The form, after MailApp: a label column, a field column, hairlines between rows. */
.compose{border:1px solid var(--line);border-radius:14px;background:var(--field);overflow:hidden}
.row{display:grid;grid-template-columns:68px 1fr;align-items:center;border-bottom:1px solid var(--line)}
.row span{padding-left:12px;font-size:12px;font-weight:700}
.row input{border:0;background:none;outline:0;padding:11px 12px 11px 0;min-width:0}
.compose textarea{display:block;width:100%;min-height:110px;resize:vertical;border:0;background:none;outline:0;padding:11px 12px}
.row:focus-within,.compose textarea:focus{background:color-mix(in srgb,var(--acc) 8%,transparent)}
.row input:user-invalid,.compose textarea:user-invalid{box-shadow:inset 3px 0 0 var(--bad)}
.row:has(input:user-invalid){box-shadow:inset 3px 0 0 var(--bad)}
::placeholder{color:var(--mute)}
.trap{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px}
.status{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--mute)}
.status i{width:7px;height:7px;border-radius:50%;background:var(--ok)}
.send{position:relative;flex:none;display:flex;align-items:center;justify-content:center;gap:8px;width:132px;height:42px;border:0;border-radius:21px;background:var(--acc);color:var(--on-acc);font-weight:600;cursor:pointer;overflow:hidden;transition:transform .45s ${SPRING}}
.send:hover{filter:brightness(1.08)}
.send .lbl{display:inline-flex;align-items:center;gap:6px}
.send .spin{position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;opacity:0;animation:spin .7s linear infinite}
[data-state=sending] .send .lbl{opacity:0}[data-state=sending] .send .spin{opacity:1}
@keyframes spin{to{transform:rotate(1turn)}}
.fail{display:none;margin-top:10px;font-size:12.5px;color:var(--bad)}
.fail a{text-decoration:underline}
[data-state=failed] .fail{display:block}
.sent{text-align:center;padding:26px 4px 8px}
.sent[hidden]{display:none}
.tick{width:64px;height:64px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:var(--acc);color:var(--on-acc)}
.again{margin-top:14px;padding:9px 14px;border-radius:999px;border:1px solid var(--line);background:var(--field);cursor:pointer;font-weight:600;font-size:13px;transition:border-color .3s}
.again:hover{border-color:var(--acc)}

.foot{padding:12px 18px 16px;border-top:1px solid var(--line)}
.visit{display:flex;align-items:center;justify-content:center;gap:8px;height:44px;border-radius:14px;background:var(--ink);color:var(--bg);font-weight:600;transition:transform .45s ${SPRING}}

.fine{display:block;text-align:center;margin-top:8px;font-size:11px;color:var(--mute)}

@media (max-width:520px){
  :host{${center ? '' : side + ':12px;'}${top ? 'top' : 'bottom'}:12px}
  .ticker{min-width:104px}
  .panel{position:fixed;left:8px;right:8px;width:auto;margin:0;${top ? 'top' : 'bottom'}:68px;max-height:calc(100vh - 80px)}
}
</style>
<div class="wrap">
  <div class="chat" aria-live="polite"></div>
  <button class="pill" aria-haspopup="dialog" aria-expanded="false" aria-label="Built by ${esc(D.first)}. Open to see more">
    <span class="av"><img src="${esc(D.site + D.avatar)}" alt="" width="36" height="36"><span class="dot"></span></span>
    <span class="ticker" aria-hidden="true"><span>Built by ${esc(D.first)}</span></span>
    <span class="badge" aria-hidden="true">1</span>
    <span class="go"><i class="ga">${I.arrow}</i><i class="gx">${I.close}</i></span>
  </button>
  <div class="panel" role="dialog" aria-label="About ${esc(D.name)}">
    <div class="head">
      <span class="av"><img src="${esc(D.site + D.avatar)}" alt="${esc(D.name)}" width="52" height="52"><span class="dot"></span></span>
      <span class="who rise"><b>${esc(D.name)}</b><small>${esc(D.role)}</small></span>
      <button class="x rise" aria-label="Close">${I.close}</button>
    </div>
    <div class="trust rise"><span class="live"><i></i>Available</span>${D.trust.map((t) => `<span>${t}</span>`).join('')}</div>
    <div class="tabs rise" role="tablist">
      <span class="ind"></span>
      <button role="tab" aria-selected="true" data-v="about">${I.user}About</button>
      <button role="tab" aria-selected="false" data-v="work">${I.grid}Work <span class="n">${N}</span></button>
      <button role="tab" aria-selected="false" data-v="msg">${I.mail}Message</button>
    </div>
    <div class="body rise">
      <div class="view" data-v="about">
        <p class="lead">I designed and built this website.</p>
        <p class="muted">${esc(D.about)}</p>
        <p class="ask">Ask me about</p>
        <div class="chips">
          <button data-go="work">See the other sites I built <span class="tp">${I.arrow}</span></button>
          <button data-go="msg" data-subject="A website like ${esc(host)}" data-pre="Hi Yves, I saw your work on ${esc(host)} and I need a website for ">I need a website like this <span class="tp">${I.arrow}</span></button>
          <button data-go="msg" data-subject="Design engineer role" data-pre="Hi Yves, I would like to talk to you about a design engineer role at ">Hiring a design engineer <span class="tp">${I.arrow}</span></button>
        </div>
      </div>
      <div class="view" data-v="work" hidden>
        <div class="rail">${cards}</div>
        <div class="nav"><div><button data-s="-1" aria-label="Previous project">${I.prev}</button><button data-s="1" aria-label="Next project">${I.next}</button></div>
          <a href="${esc(link('/'))}" target="_blank" rel="nofollow noopener"><span class="roll"><span>All projects</span></span> <span class="tp">${I.arrow}</span></a></div>
      </div>
      <div class="view" data-v="msg" hidden>
        <form class="mail" method="post" action="${esc(D.endpoint)}">
          <input type="hidden" name="access_key" value="${esc(D.key)}">
          <div class="compose">
            <label class="row"><span>From</span><input type="email" name="email" required pattern="[^@]+@[^@]+\\.[A-Za-z]{2,}" autocomplete="email" maxlength="120" placeholder="your email address"></label>
            <label class="row"><span>Subject</span><input type="text" name="subject" required maxlength="120" placeholder="What is this about?"></label>
            <textarea name="message" required maxlength="4000" aria-label="Message" placeholder="Just write anything. It does not have to be about work."></textarea>
          </div>
          <div class="trap" aria-hidden="true"><label>Do not fill this in<input type="checkbox" name="botcheck" tabindex="-1"></label></div>
          <div class="bar">
            <p class="status"><i></i>${esc(D.status)}</p>
            <button class="send" type="submit"><span class="lbl"><span class="roll"><span>Send</span></span> ${I.send}</span><span class="spin"></span></button>
          </div>
          <p class="fail" role="alert">That did not go through, and your message is still here. Try again, or write to <a href="mailto:${esc(D.email)}">${esc(D.email)}</a>.</p>
        </form>
        <div class="sent" hidden>
          <div class="tick">${I.check}</div>
          <p class="lead"><b>Message sent.</b></p>
          <p class="muted sent-to"></p>
          <button class="again" type="button"><span class="roll"><span>Write another</span></span></button>
        </div>
      </div>
    </div>
    <div class="foot rise">
      <a class="visit" href="${esc(link('/'))}" target="_blank" rel="nofollow noopener"><span class="roll"><span>See more at ${esc(D.domain)}</span></span> <span class="tp">${I.arrow}</span></a>
      <a class="fine" href="${esc(link('/'))}" target="_blank" rel="nofollow noopener">Built by ${esc(D.name)}</a>
    </div>
  </div>
</div>`;

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const wrap = $('.wrap'), pill = $('.pill'), panel = $('.panel'), body = $('.body'), chat = $('.chat'), ind = $('.ind');
  const isOpen = () => wrap.classList.contains('open');

  /* ---------- theme: the opposite of whatever the page is behind the badge ---------- */
  const pageIsLight = () => {
    const x = center ? innerWidth / 2 : left ? offset + 24 : innerWidth - offset - 24;
    const y = top ? offset + 24 : innerHeight - offset - 24;
    const prev = el.style.visibility;
    el.style.visibility = 'hidden';
    let n = document.elementFromPoint(x, y), rgb = null;
    el.style.visibility = prev;
    for (; n && n.nodeType === 1 && !rgb; n = n.parentElement) {
      const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
      if (m && (m[3] === undefined || +m[3] > 0.4)) rgb = m.slice(0, 3).map(Number);
    }
    if (!rgb) return true;
    const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]) > 0.18;
  };
  const setTheme = () => {
    const t = themeOpt === 'dark' || themeOpt === 'light' ? themeOpt : pageIsLight() ? 'dark' : 'light';
    if (t === 'light') el.setAttribute('data-t', 'light'); else el.removeAttribute('data-t');
  };
  // Re-read after scrolling stops, so a badge over a dark section turns light, but never
  // while the card is open: the card should not change colour under someone's hand.
  let st;
  if (themeOpt === 'auto') addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => !isOpen() && setTheme(), 250); }, { passive: true });

  /* ---------- the ticker on the tag ---------- */
  const lines = ['Built by ' + D.first, 'Like this site?', "Let's build yours"];
  const ticker = $('.ticker');
  let line = 0;
  const flip = () => {
    if (reduce || isOpen()) return;
    while (ticker.children.length > 1) ticker.firstElementChild.remove();
    const old = ticker.firstElementChild, next = document.createElement('span');
    line = (line + 1) % lines.length;
    next.textContent = lines[line];
    ticker.append(next);
    anim(old, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-110%)', opacity: 0 }], { duration: 450, easing: IN, fill: 'forwards' }).finished.then(() => old.remove());
    anim(next, [{ transform: 'translateY(110%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650, easing: SPRING, delay: 120, fill: 'backwards' });
  };

  /* The tag does not move under the cursor. Instead a teal ink spreads from the exact
     point the cursor came in, and drains back toward where it left. */
  const inkAt = (e) => {
    const r = pill.getBoundingClientRect();
    pill.style.setProperty('--ix', ((e.clientX - r.left) / r.width) * 100 + '%');
    pill.style.setProperty('--iy', ((e.clientY - r.top) / r.height) * 100 + '%');
  };
  pill.addEventListener('pointerenter', (e) => { inkAt(e); requestAnimationFrame(() => pill.classList.add('ink')); });
  pill.addEventListener('pointerleave', (e) => { inkAt(e); pill.classList.remove('ink'); });

  /* ---------- open and close: the card grows up out of the tag and back into it ----------
     The tag never moves and nothing ever sits on top of it: the card opens above it (below
     it for top positions), and the tag becomes the close button. So a fast second click
     on the tag only ever closes the card, it can never land on a link. */
  let running = [];
  const stop = () => { running.forEach((a) => a.cancel()); running = []; };
  let pinned = false, lastFocus = null, armT, openedAt = 0, quietUntil = 0, overPill = false;
  // The card's own box, clipped down to a tag-sized shape at the corner nearest the tag
  // and slid onto the tag. That is the first frame; the last frame is the whole card.
  const seed = () => {
    const cw = panel.offsetWidth, ch = panel.offsetHeight, pw = pill.offsetWidth, ph = pill.offsetHeight;
    const ins = top ? `0 ${center ? (cw - pw) / 2 : left ? cw - pw : 0}px ${ch - ph}px ${center ? (cw - pw) / 2 : left ? 0 : cw - pw}px`
                    : `${ch - ph}px ${center ? (cw - pw) / 2 : left ? cw - pw : 0}px 0 ${center ? (cw - pw) / 2 : left ? 0 : cw - pw}px`;
    return { clip: `inset(${ins} round 24px)` };
  };
  const label = (text) => {
    // Whatever is still moving from an earlier change finishes now, so two labels never stack.
    [...ticker.children].forEach((c) => c.getAnimations?.().forEach((a) => a.finish()));
    while (ticker.children.length > 1) ticker.firstElementChild.remove();
    const cur = ticker.lastElementChild;
    if (cur && cur.textContent === text) return;
    if (reduce) { ticker.innerHTML = ''; const x = document.createElement('span'); x.textContent = text; ticker.append(x); return; }
    const next = document.createElement('span');
    next.textContent = text;
    ticker.append(next);
    if (cur) anim(cur, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-110%)', opacity: 0 }], { duration: 300, easing: IN, fill: 'forwards' }).finished.then(() => cur.remove());
    anim(next, [{ transform: 'translateY(110%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: OUT, delay: 60, fill: 'backwards' });
  };

  const open = (view, how) => {
    if (isOpen()) { pinned = pinned || how !== 'hover'; if (view) show(view); return; }
    stop();
    hideChat(true);
    unread(false);
    lastFocus = document.activeElement;
    pinned = how !== 'hover';
    if (view) show(view, null, true);
    wrap.classList.add('open');
    openedAt = performance.now();
    pill.setAttribute('aria-expanded', 'true');
    pill.setAttribute('aria-label', 'Close');
    label('Close');
    placeIndicator();
    // For the first moments the card ignores clicks, so a double click on the tag cannot
    // fall through onto something inside the card while it is still growing.
    panel.classList.add('arming');
    clearTimeout(armT);
    armT = setTimeout(() => panel.classList.remove('arming'), reduce ? 0 : 280);
    const f = seed();
    running.push(
      anim(panel, [{ clipPath: f.clip }, { clipPath: 'inset(0 0 0 0 round 24px)' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' }),
      anim($('.head .av'), [{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: 80, fill: 'backwards' }),
      ...$$('.rise').map((r, i) => anim(r, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 50 + i * 30, fill: 'backwards' })),
    );
    if (pinned) setTimeout(() => $('.x').focus({ preventScroll: true }), 60);
    attnStop = true;
  };

  const close = () => {
    if (!isOpen()) return;
    // When the card goes, the browser re-reads what is under a still cursor and reports it
    // as entering the tag. Without this pause that would hover-open the card again.
    if (overPill) quietUntil = performance.now() + 800;
    stop();
    clearTimeout(leaveT);
    const f = seed();
    running.push(...$$('.rise, .head .av').map((r) => anim(r, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: IN, fill: 'forwards' })));
    const shrink = anim(panel, [{ clipPath: 'inset(0 0 0 0 round 24px)' }, { clipPath: f.clip }], { duration: 340, delay: 60, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' });
    running.push(shrink);
    label('Built by ' + D.first);
    pill.setAttribute('aria-expanded', 'false');
    pill.setAttribute('aria-label', `Built by ${D.first}. Open to see more`);
    shrink.finished.then(() => {
      wrap.classList.remove('open');
      stop();
      if (pinned && root.activeElement) pill.focus({ preventScroll: true });
      pinned = false;
    }).catch(() => {});
  };

  /* Hover opens it after a short pause, so a cursor passing over does not. A press on the
     tag acts on pointerdown, not on release, so it answers the instant the button goes
     down, and it toggles. Leaving the tag and the card closes a hover-opened card after a
     moment, unless the visitor clicked inside or started typing. Touch has no hover. */
  let hoverT, leaveT;
  const leave = (e) => { if (e.pointerType === 'mouse' && isOpen() && !pinned) leaveT = setTimeout(close, 450); };
  pill.addEventListener('pointerenter', (e) => {
    overPill = true;
    clearTimeout(leaveT);
    if (e.pointerType === 'mouse' && !isOpen() && performance.now() > quietUntil) hoverT = setTimeout(() => open(null, 'hover'), 180);
  });
  pill.addEventListener('pointerleave', (e) => { overPill = false; clearTimeout(hoverT); leave(e); });
  pill.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    clearTimeout(hoverT);
    // A double click is one intent, not open-then-close: a second press inside 400ms of
    // opening is ignored.
    if (isOpen() && performance.now() - openedAt < 400) { pinned = true; return; }
    if (isOpen() && pinned) close(); else open(null, 'click');
  });
  // Keyboard (Enter or Space) arrives as a click with no pointer behind it.
  pill.addEventListener('click', (e) => { if (e.detail === 0) isOpen() ? close() : open(null, 'key'); });
  panel.addEventListener('pointerenter', () => clearTimeout(leaveT));
  panel.addEventListener('pointerleave', leave);
  panel.addEventListener('pointerdown', () => { pinned = true; });
  panel.addEventListener('focusin', (e) => { if (e.target.matches('input,textarea')) pinned = true; });
  $('.x').addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { pinned = true; close(); } });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !e.composedPath().includes(el)) close(); });

  /* ---------- tabs: the indicator stretches to the tab, the screen swipes from its side ---------- */
  const tabs = $$('[role=tab]');
  const order = tabs.map((t) => t.dataset.v);
  let current = 'about';
  const tabBox = (v) => { const t = tabs[order.indexOf(v)]; return { x: t.offsetLeft, w: t.offsetWidth }; };
  const placeIndicator = () => { const b = tabBox(current); ind.style.transform = `translateX(${b.x}px)`; ind.style.width = b.w + 'px'; };

  const show = (v, origin, instant) => {
    if (v === current) return;
    const from = current, a = order.indexOf(from), b = order.indexOf(v), dir = b > a ? 1 : -1;
    const out = $(`.view[data-v="${from}"]`), inn = $(`.view[data-v="${v}"]`);
    current = v;
    tabs.forEach((t) => t.setAttribute('aria-selected', t.dataset.v === v));
    if (instant || reduce) { out.hidden = true; inn.hidden = false; placeIndicator(); return; }

    // Indicator: reach across to the new tab, then let go of the old one.
    const A = tabBox(from), B = tabBox(v), l = Math.min(A.x, B.x), r = Math.max(A.x + A.w, B.x + B.w);
    anim(ind, [
      { transform: `translateX(${A.x}px)`, width: A.w + 'px' },
      { transform: `translateX(${l}px)`, width: r - l + 'px', offset: 0.45 },
      { transform: `translateX(${B.x}px)`, width: B.w + 'px' },
    ], { duration: 560, easing: 'cubic-bezier(.5,0,.2,1)' });
    placeIndicator();

    // Screens: the old one leaves away from the clicked tab, the new one arrives from it.
    const h0 = body.offsetHeight;
    out.classList.add('moving');
    inn.hidden = false;
    const h1 = inn.offsetHeight;
    body.style.height = h0 + 'px';
    anim(body, [{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 520, easing: OUT }).finished.then(() => { body.style.height = ''; });
    anim(out, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * 35}%)`, opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })
      .finished.then(() => { out.hidden = true; out.classList.remove('moving'); out.getAnimations?.().forEach((x) => x.cancel()); });
    anim(inn, [{ transform: `translateX(${dir * 45}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: SPRING, delay: origin ? 160 : 40, fill: 'backwards' });
    if (origin) grow(origin);
  };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.v)));
  // Pointing at another tab makes the selected pill lean toward it, as if pulled.
  tabs.forEach((t) => {
    t.addEventListener('pointerenter', () => {
      if (t.dataset.v === current || reduce) return;
      const c = tabBox(current), lean = 10, right = order.indexOf(t.dataset.v) > order.indexOf(current);
      ind.style.transform = `translateX(${right ? c.x : c.x - lean}px)`;
      ind.style.width = c.w + lean + 'px';
    });
    t.addEventListener('pointerleave', placeIndicator);
  });

  /* A ghost of the clicked element stretches to fill the screen it opened, then fades into
     it, so the new screen reads as having come out of what was pressed. */
  const grow = (from, img) => {
    if (reduce) return;
    const br = body.getBoundingClientRect(), fr = from.getBoundingClientRect();
    const g = document.createElement('div');
    g.className = 'ghost';
    if (img) g.style.backgroundImage = `url("${img}")`;
    g.style.cssText += `left:0;top:0;width:${br.width}px;height:${br.height}px`;
    body.append(g);
    const sx = fr.width / br.width, sy = fr.height / br.height;
    anim(g, [
      { transform: `translate(${fr.left - br.left}px,${fr.top - br.top}px) scale(${sx},${sy})`, transformOrigin: '0 0', opacity: 1 },
      { transform: 'none', transformOrigin: '0 0', opacity: 0.9, offset: 0.7 },
      { transform: 'none', transformOrigin: '0 0', opacity: 0 },
    ], { duration: 560, easing: OUT }).finished.then(() => g.remove());
  };

  // Fill in a first line only over an empty form or another prompt's line, never over
  // something the visitor has typed themselves.
  const prefill = (subject, pre) => {
    const prompts = $$('[data-pre]').map((x) => x.dataset.pre);
    if (!pre || (form.message.value.trim() && !prompts.includes(form.message.value))) return;
    form.subject.value = subject;
    form.message.value = pre;
    setTimeout(() => { form.message.focus({ preventScroll: true }); form.message.setSelectionRange(1e4, 1e4); }, 650);
  };
  $$('[data-go]').forEach((btn) => btn.addEventListener('click', () => {
    prefill(btn.dataset.subject, btn.dataset.pre);
    show(btn.dataset.go, btn);
  }));
  $$('.card').forEach((c) => {
    c.addEventListener('click', () => grow(c, c.querySelector('img').currentSrc));
  });
  $$('[data-s]').forEach((b) => b.addEventListener('click', () => $('.rail').scrollBy({ left: b.dataset.s * 250, behavior: reduce ? 'auto' : 'smooth' })));

  /* ---------- the form ---------- */
  const form = $('.mail'), sent = $('.sent'), send = $('.send');
  const email = form.email;
  const check = () => {
    email.setCustomValidity('');
    if (email.value && !email.validity.typeMismatch && email.validity.patternMismatch) email.setCustomValidity('Add the ending, like gmail.com');
  };
  email.addEventListener('input', check);
  // A failure notice belongs to the attempt that failed. Editing starts a new one.
  form.addEventListener('input', () => { if (form.dataset.state === 'failed') delete form.dataset.state; });
  email.addEventListener('change', check);

  // Send shrinks into a spinning circle while it works.
  const pinch = (on) => anim(send, on
    ? [{ width: '132px', borderRadius: '21px' }, { width: '42px', borderRadius: '21px' }]
    : [{ width: '42px' }, { width: '132px' }], { duration: 420, easing: SPRING, fill: 'forwards' });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.dataset.state === 'sending') return;
    form.dataset.state = 'sending';
    pinch(true);
    const f = new FormData(form);
    f.set('subject', `[${host}] ${f.get('subject')}`);
    f.append('from_name', 'Built by Yves badge');
    f.append('site', location.href);
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: f });
      if (!res.ok) throw res;
      const sr = send.getBoundingClientRect();
      $('.sent-to').textContent = `I will reply to ${f.get('email')}.`;
      form.hidden = true;
      sent.hidden = false;
      // The circle the button became is the check mark: it travels up and grows into it.
      const tick = $('.tick'), tr = tick.getBoundingClientRect();
      anim(tick, [{ transform: flipFrom(sr, tr), transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 650, easing: SPRING });
      $$('.sent > :not(.tick)').forEach((x, i) => anim(x, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 250 + i * 70, fill: 'backwards' }));
      form.reset();
      delete form.dataset.state;
      send.getAnimations?.().forEach((x) => x.cancel());
    } catch {
      form.dataset.state = 'failed';
      pinch(false).finished.then(() => send.getAnimations?.().forEach((x) => x.cancel()));
    }
  });
  $('.again').addEventListener('click', (e) => {
    const br = e.currentTarget.getBoundingClientRect();
    sent.hidden = true;
    form.hidden = false;
    const fr = $('.compose').getBoundingClientRect();
    anim($('.compose'), [{ transform: `translate(${br.left - fr.left}px,${br.top - fr.top}px) scale(${br.width / fr.width},${br.height / fr.height})`, transformOrigin: '0 0', opacity: 0.4 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], { duration: 560, easing: OUT });
    email.focus({ preventScroll: true });
  });

  /* ---------- chat: Yves "types" to the visitor ----------
     Every bubble grows out of the tag and tucks back into it. A message starts as three
     typing dots and the same bubble turns into the words, so nothing appears from nowhere.
     Unanswered bubbles tuck away after 10s and leave a red "1" on the tag. Hovering the
     bubbles holds them. Opening the card ends all of it for the rest of the visit. */
  const mobile = matchMedia('(max-width:520px), (pointer:coarse)').matches;
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
               set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  const MAX = 4;                                   // conversations per visit, greeting included
  let attnStop = !nudgeOn, chatOn = false, chatT, token = 0, lastScroll = 0;
  const count = () => +(ss.get('yb-chats') || 0);
  addEventListener('scroll', () => { lastScroll = Date.now(); }, { passive: true });

  const unread = (on) => wrap.classList.toggle('unread', on);
  const tuck = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${top ? -14 : 14}px) scale(.6)` }];
  const pop = [{ opacity: 0, transform: `translateY(${top ? -16 : 16}px) scale(.6)` }, { opacity: 1, transform: 'none' }];

  const hideChat = (now, leaveDot) => {
    clearTimeout(chatT);
    token++;
    if (!chatOn) return;
    chatOn = false;
    const items = [...chat.children];
    if (now || reduce) { chat.innerHTML = ''; }
    else items.reverse().forEach((b, i) => anim(b, tuck, { duration: 280, delay: i * 55, easing: IN, fill: 'forwards' }).finished.then(() => b.remove()));
    if (leaveDot) { unread(true); bounce(); }
  };
  const holdOrHide = (ms) => { clearTimeout(chatT); chatT = setTimeout(() => hideChat(false, true), ms); };
  chat.addEventListener('pointerenter', () => clearTimeout(chatT));
  chat.addEventListener('pointerleave', () => { if (chatOn) holdOrHide(3500); });

  const add = (node) => { chat.append(node); anim(node, pop, { duration: 520, easing: SPRING }); return node; };
  const make = (cls, html) => { const n = document.createElement('div'); n.className = cls; n.innerHTML = html; return n; };

  // A reply or a tapped bubble folds the chat into the tag, and the card grows out of it.
  const go = (view, subject, pre) => {
    hideChat();
    setTimeout(() => { open(view, 'click'); if (pre) prefill(subject, pre); }, reduce ? 0 : 180);
  };

  /* steps: { text } | { html, view } | { replies: [[label, view, subject?, pre?], ...] } */
  const say = async (steps) => {
    if (attnStop || isOpen() || chatOn || document.hidden || count() >= MAX) return false;
    ss.set('yb-chats', count() + 1);
    const me = ++token;
    chatOn = true;
    unread(false);
    chat.innerHTML = '';
    const x = make('cx', I.close);
    x.setAttribute('role', 'button'); x.setAttribute('aria-label', 'Dismiss'); x.tabIndex = 0;
    x.addEventListener('click', () => hideChat());
    chat.append(x);
    for (const st of steps) {
      if (me !== token) return false;
      if (st.replies) {
        const row = make('qr', '');
        st.replies.forEach(([label, view, subject, pre]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.innerHTML = `${esc(label)} <span class="tp">${I.arrow}</span>`;
          b.addEventListener('click', () => go(view, subject, pre));
          row.append(b);
        });
        add(row);
        continue;
      }
      // Typing first, then the same bubble opens out into the message.
      const m = add(make('msg', '<span class="dots"><i></i><i></i><i></i></span>'));
      await wait(st.html ? 1000 : 850);
      if (me !== token) return false;
      const w0 = m.offsetWidth, h0 = m.offsetHeight;
      m.innerHTML = `<span class="in">${st.html || esc(st.text)}</span>`;
      if (st.view) { m.classList.add('link'); m.addEventListener('click', () => go(st.view)); }
      const w1 = m.offsetWidth, h1 = m.offsetHeight;
      anim(m, [{ width: w0 + 'px', height: h0 + 'px' }, { width: w1 + 'px', height: h1 + 'px' }], { duration: 420, easing: OUT });
      anim(m.firstElementChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 120, fill: 'backwards' });
      await wait(650);
    }
    if (me === token) holdOrHide(10000);
    return true;
  };

  const bounce = () => {
    pill.classList.add('ring');
    anim($('.pill .av'), [{ transform: 'none' }, { transform: 'translateY(-3px)', offset: 0.3 }, { transform: 'translateY(1px)', offset: 0.6 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
    setTimeout(() => pill.classList.remove('ring'), 3000);
  };

  const project = (p, lead) => `<span class="pj"><img src="${esc(D.site + p.image)}" alt=""><span><b>${esc(lead)}</b><small>${esc(lead.includes(p.title) ? p.role + ' · ' + p.year : p.title + ' · ' + p.role)}</small></span></span>`;
  const workReply = [['See my work', 'work']];
  const msgReply = (subject, pre) => [['Message me', 'msg', subject, pre]];

  // 1. Greeting, first visit to this site only.
  const greet = () => say([
    { text: `Hi, I'm ${D.first}. I designed and built this site.` },
    { text: 'Want one like it?' },
    { replies: [...workReply, ...msgReply(`A website like ${host}`, `Hi Yves, I saw your work on ${host} and I need a website for `)] },
  ]).then((ok) => ok && ls.set('yb-greeted', '1'));

  // 2. At intervals, one of the projects.
  let pick = 0;
  const showcase = () => {
    const p = D.projects[pick++ % N];
    if (!p) return;
    say([{ html: project(p, `I also built ${p.title}`), view: 'work' }, { replies: workReply }]);
  };
  const loop = () => {
    if (attnStop || count() >= MAX) return;
    // Never cut across someone who is scrolling or reading something else open.
    if (chatOn || isOpen() || document.hidden || Date.now() - lastScroll < 1500) return setTimeout(loop, 4000);
    showcase();
    setTimeout(loop, 45000 + Math.random() * 15000);
  };

  // 3. Leaving: the cursor heads for the tabs or the address bar.
  let exited = false;
  if (!mobile) document.addEventListener('mouseout', (e) => {
    if (exited || e.relatedTarget || e.clientY > 0) return;
    exited = true;
    const p = D.projects[pick % N];
    if (p) say([{ html: project(p, "Before you go, here's what else I've built"), view: 'work' }, { replies: workReply }]);
  });

  // 4. Reading: most of the page scrolled.
  let read = false;
  if (!mobile) addEventListener('scroll', () => {
    if (read || (scrollY + innerHeight) / Math.max(document.documentElement.scrollHeight, 1) < 0.6) return;
    read = true;
    setTimeout(() => say([{ text: 'Enjoying the site? Say hi.' }, { replies: msgReply('Hello', 'Hi Yves, ') }]), 900);
  }, { passive: true });

  const startChat = () => {
    if (attnStop) return;
    const first = !ls.get('yb-greeted');
    // On phones only the greeting, and only once the visitor has stopped scrolling.
    const tryGreet = () => (Date.now() - lastScroll < 1500 ? setTimeout(tryGreet, 1500) : greet());
    if (first) setTimeout(tryGreet, 8000);
    if (!mobile) setTimeout(loop, first ? 40000 : 20000);
  };

  // Arrival: the tag rises out of its corner, the ring pulses, the label turns over.
  const arrive = () => {
    setTheme();
    anim(pill, [{ opacity: 0, transform: `translateY(${top ? -28 : 28}px) scale(.7)` }, { opacity: 1, transform: 'none' }], { duration: 800, easing: SPRING, delay: 1000, fill: 'backwards' });
    setTimeout(bounce, 1700);
    setTimeout(flip, 3600);
    setTimeout(flip, 6000);
    setTimeout(flip, 8400);   // three turns, so it settles back on "Built by Yves"
    startChat();
  };

  const mount = () => { document.body.append(el); arrive(); };
  document.body ? mount() : addEventListener('DOMContentLoaded', mount);
}
