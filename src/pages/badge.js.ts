/**
 * /badge.js, the "Built by Yves" badge for sites Yves builds. See docs/BADGE.md.
 *
 * Built here rather than kept as a file in public/ so it reads the same sources as the
 * site: the case studies, the avatar, the email and the Web3Forms key. Add or edit a case
 * study, deploy, and every site carrying the badge shows it, with nothing to touch on
 * those sites. The behaviour lives in src/badge/badge.js and this only feeds it.
 *
 * Nothing on yveskwameh.com loads this file, so it is outside the 10KB page budget.
 */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '../data/site';
import { contact } from '../data/contact';
import code from '../badge/badge.js?raw';
/* Hugeicons, MIT (https://hugeicons.com). Each export is a list of [tag, attributes]. Only
   the ones imported here end up in the badge. Add one: import it, then add it to `icons`. */
import {
  ArrowUpRight01Icon, Cancel01Icon, ArrowLeft01Icon, ArrowRight01Icon,
  UserIcon, DashboardSquare01Icon, Mail01Icon, SentIcon, Tick02Icon,
} from '@hugeicons/core-free-icons';

type Shape = [string, Record<string, string>][];
const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const toSvg = (shape: Shape) =>
  shape.map(([tag, attrs]) =>
    `<${tag} ${Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => `${kebab(k)}="${v}"`).join(' ')}/>`).join('');
const icons = {
  arrow: toSvg(ArrowUpRight01Icon as Shape), close: toSvg(Cancel01Icon as Shape),
  prev: toSvg(ArrowLeft01Icon as Shape), next: toSvg(ArrowRight01Icon as Shape),
  user: toSvg(UserIcon as Shape), grid: toSvg(DashboardSquare01Icon as Shape),
  mail: toSvg(Mail01Icon as Shape), send: toSvg(SentIcon as Shape), check: toSvg(Tick02Icon as Shape),
};

/* Proof that travels to a stranger's site. Kept short, and only claims that are true and
   checkable on Upwork. */
const trust = ['<b>Top Rated</b> on Upwork', '<b>100%</b> Job Success'];

/* One line under "I designed and built this website". Plain, no hype. */
const about = 'I design and build fast websites and product interfaces for startups, in Figma, Webflow and code.';

export const GET: APIRoute = async ({ site: origin }) => {
  const base = (origin?.href ?? 'https://yveskwameh.com/').replace(/\/$/, '');
  const projects = (await getCollection('projects'))
    .filter((p) => p.id !== 'yves-desktop')
    .sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || b.data.year - a.data.year)
    .map((p) => ({
      id: p.id,
      title: p.data.title,
      role: p.data.role,
      year: p.data.year,
      summary: p.data.summary,
      image: p.data.banner ?? p.data.cover,
    }));

  const data = {
    site: base,
    domain: new URL(base).hostname,
    name: site.name,
    first: site.name.split(' ')[0],
    role: 'Design engineer',
    avatar: site.avatar,
    email: site.email,
    status: site.status,
    about,
    trust,
    projects,
    icons,
    endpoint: contact.endpoint,
    key: contact.accessKey,
  };

  const body = `/*! Built by Yves badge · ${base}/badge.js */\n(()=>{const D=${JSON.stringify(data)};\n${code}\n})();\n`;
  /* ASCII only. Cloudflare serves static .js without a charset, and a client page that
     declares none either would read "·" as "Â·". Escaping every other character makes
     the file mean the same thing under any encoding. */
  const ascii = body.replace(/[^\x00-\x7f]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  return new Response(ascii, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
};
