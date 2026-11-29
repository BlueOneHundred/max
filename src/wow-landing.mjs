// Max build 28 (Tavin, 29 Nov 2026): version A's WOW page also shows "what your ad's page could look like, and why".
// 4 of the 7 first businesses send their ad's click to their home page (Team/research/ad-destinations-2026-11-28.md).
// Tavin, 08:31: the draft must follow the best practice of a high-converting page and wow as much as the ads. So it has,
// all from the business's own facts and reviews: the ad's words; the rating and one customer's words beside the button;
// a short form (3 boxes) and the phone number; rating, award and guarantee badges; 3 real reviews with names and dates;
// their own work photos; how it works (if they publish it); their guarantee; the button again at the end; no menu.
// Drawn by code and shown only as pictures marked "Draft idea, not live": never a live page in the business's name.
import {INTER_FACES, parseShow} from './wow-ads.mjs';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const plain = s => String(s ?? '').replace(/\*\*/g, '').replace(/\\n/g, '\n');
const stars = n => '★'.repeat(Math.max(0, Math.min(5, Math.round(Number(n) || 5))));

// The ad's own words for the draft, from ad 1 in choices.json (nothing typed twice).
export function landingFromAd(ad) {
  if (!ad) return null;
  const lines = plain(ad.headline || [ad.kicker, ad.headline].filter(Boolean).join('\n')).split('\n').map(l => l.trim()).filter(Boolean);
  const proof = plain(ad.proof || (ad.proofBig ? `${ad.proofBig} ${ad.proofText || ''}` : '')).trim();
  if (!lines.length) return null;
  // Tavin 08:50: the crew must not be hidden. The hero photo is placed from the centre of ad 1's "show" box.
  const b = parseShow(ad.show), focus = b ? `${Math.round((b.x1 + b.x2) / 2)}% ${Math.round((b.y1 + b.y2) / 2)}%` : '50% 35%';
  return {headline: lines, proof, button: plain(ad.button).trim(), photo: ad.photo || '', focus};
}

// The draft page itself (drawn, then photographed for the WOW page).
// d: {name, town?, brand: {panel, accent, soft, highlight}, headline: [lines], proof, action, phone, underButton?,
//     heroReview: {quote, who, stars?}, reviews: [{quote, who, stars?}], badges: [..], guarantee?: {title, text}, steps?: [3],
//     area?, photo? (data url), work?: [data urls]}
// Computer view: the photo is 115% of the hero's width, moved so the subject's centre (from ad 1's show box) lands near
// 56% across, in the clear space between the words and the form, and a little higher so heads are not cut.
// Build 29 (Tavin, 29 Nov 10:58): Page Builder may name the point that must show (heroFocus, e.g. the name on a van);
// that point is moved to the middle of the gap between the words and the form (54% across).
export function heroPos(focus, point) {
  const [x, y] = String(point || focus || '50% 35%').split(' ').map(v => parseFloat(v) / 100), S = 1.15, clamp = (v, lo = 0) => Math.max(lo, Math.min(100, Math.round(v * 100)));
  // Build 30: a named point may move the photo right as well as left (Ozzie: the sign on the ute's tray sat behind the
  // review card). Below 0% the photo's left edge moves right; the gap shows under the dark gradient on the left.
  return `${clamp((x * S - (point ? 0.54 : 0.56)) / (S - 1), point ? -150 : 0)}% ${clamp(y - 0.12)}%`;
}
// Build 30: how far the photo's left edge moved right (as a share of the hero's width), so the gradient covers that edge.
export function heroGap(focus, point) { const x = parseFloat(heroPos(focus, point)); return x < 0 ? `${Math.round(-x * 0.15 * 10) / 10}%` : '0%'; }
export function landingHtml(d) {
  const C = d.brand, [first, ...rest] = d.headline, hi = C.highlight || '#FFD84D';
  // Build 29 (Tavin, 10:33): numbered circles on the draft, the same numbers as the reasons listed under it.
  const M = d.marks || {}, mk = k => M[k] ? `<span class="mk mk-${k}">${M[k]}</span>` : '';
  // The ad's proof often carries its own star ("4.9 ★ from 120 reviews"): shown once, after the 5 stars.
  const proof = String(d.proof || '').replace(/\s*★\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const cta = (cls = '') => `<span class="cta ${cls}">${esc(d.action)}</span>`;
  const form = `<div class="form">${mk('cta')}<h3>${esc(d.action)}</h3><div class="f">Your name</div><div class="f">Phone</div><div class="f tall">What needs doing?</div>${cta('full')}<p class="or">Or call <b>${esc(d.phone)}</b></p>${d.underButton ? `<p class="ub">${esc(d.underButton)}</p>` : ''}</div>`;
  const review = r => `<figure class="rv"><div class="st">${stars(r.stars)}</div><blockquote>${esc(r.quote)}</blockquote><figcaption>${esc(r.who)}</figcaption></figure>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
${INTER_FACES()}
*{box-sizing:border-box;margin:0}
::-webkit-scrollbar{display:none}html{scrollbar-width:none}
body{font-family:Inter,system-ui,Arial,sans-serif;color:${C.panel};background:#fff;line-height:1.45}
.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 18px;background:#fff;border-bottom:1px solid #e3e7ea}
.bar b{font-size:18px;font-weight:800;white-space:nowrap}.bar small{display:block;font-size:12px;font-weight:600;color:#5b6770}
.bar .r{display:none;font-size:14px;font-weight:700;color:#5b6770}.bar .r i{font-style:normal;color:#F5A623}
.call{flex:none;background:${C.panel};color:#fff;font-weight:800;font-size:14px;padding:10px 14px;border-radius:9px;white-space:nowrap}
.hero{position:relative;background:${C.panel};color:#fff}
.hero .bg{height:240px;background:#334 center/cover no-repeat}
.hero .in{padding:24px 20px 28px}
h1{font-size:32px;line-height:1.08;font-weight:800;letter-spacing:-.5px}h1 span{display:block;color:${hi}}
.rate{display:flex;align-items:center;gap:8px;margin:14px 0 0;font-weight:700;font-size:16px}.rate i{font-style:normal;color:#F5A623;letter-spacing:1px}
.hero .rv{margin:16px 0 0;background:rgba(255,255,255,.1);border-left:4px solid ${hi};padding:12px 14px;border-radius:8px}
.hero .rv blockquote{font-size:15px}.hero .rv .st{font-size:13px}.hero .rv figcaption{color:rgba(255,255,255,.75)}
.cta{display:inline-block;text-align:center;background:${hi};color:${C.panel};font-weight:800;font-size:19px;padding:16px 22px;border-radius:12px}
.cta.full{display:block;width:100%}.hero .go{margin-top:20px;display:block}
.form{background:#fff;color:${C.panel};border-radius:16px;padding:20px;box-shadow:0 10px 30px rgba(0,0,0,.18)}
.form h3{font-size:20px;margin-bottom:12px}.f{border:1.5px solid #cfd6db;border-radius:9px;padding:12px;color:#7b868e;font-size:15px;margin-bottom:10px}.f.tall{height:70px}
.form .cta{margin-top:4px;font-size:17px;padding:15px 12px}.or{margin-top:12px;text-align:center;font-size:15px;color:#4b5a63}.ub{margin-top:6px;text-align:center;font-size:13px;color:#5b6770}
.mform{padding:22px 18px;background:${C.soft}}
.badges{display:flex;flex-wrap:wrap;gap:10px;padding:20px 18px;background:#fff;border-bottom:1px solid #e3e7ea}
.badge{display:flex;align-items:center;gap:8px;border:1.5px solid #dfe5e9;border-radius:999px;padding:8px 14px;font-weight:700;font-size:14px}.badge:before{content:"\\2713";color:${C.accent};font-weight:900}
section{padding:30px 18px}h2{font-size:25px;line-height:1.15;font-weight:800;margin-bottom:16px}
.rvs{display:grid;gap:14px}.rv{margin:0}.rv .st{color:#F5A623;letter-spacing:2px;font-size:16px}.rv blockquote{font-size:16px;font-weight:600;margin:6px 0}.rv figcaption{font-size:13px;color:#5b6770}
.rvs .rv{background:#f6f8f9;border-radius:14px;padding:18px}
.work{display:grid;grid-template-columns:1fr 1fr;gap:10px}.work div{aspect-ratio:1/1;border-radius:12px;background:#dde 50% 15%/cover no-repeat}.work div:first-child:nth-last-child(odd){grid-column:1/-1;aspect-ratio:16/10}
.steps{display:grid;gap:14px;counter-reset:s}.steps div{display:grid;grid-template-columns:38px 1fr;gap:12px;align-items:start;font-weight:600;font-size:16px}.steps div:before{counter-increment:s;content:counter(s);width:34px;height:34px;border-radius:50%;background:${C.accent};color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center}
.guar{display:flex;gap:16px;align-items:flex-start;background:${C.soft};border-radius:16px;padding:20px}.guar .seal{flex:none;width:58px;height:58px;border-radius:50%;background:${C.accent};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:26px}.guar h3{font-size:19px;margin-bottom:4px}.guar p{font-size:15px}
.mk{position:absolute;z-index:5;width:34px;height:34px;border-radius:50%;background:${C.panel};color:#fff;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);font:800 17px/28px Inter,Arial,sans-serif;text-align:center;text-shadow:none}
h1,.rate,.form,.badges,section h2,.bar{position:relative}
.mk-headline{right:0;top:-44px}.badges:has(.mk){padding-left:52px}.mk-proof{right:-8px;top:-4px}.mk-cta{right:-14px;top:-14px}.mk-badges{left:6px;top:50%;margin-top:-17px}.mk-reviews,.mk-work{right:0;top:-2px}.mk-bar{left:50%;top:50%;margin:-17px 0 0 -17px}
@media (max-width:899px){.mk-proof,.mk-reviews,.mk-work,.mk-bar{position:relative;display:inline-block;right:auto;left:auto;top:auto;margin:0 0 0 8px;vertical-align:-5px}}
@media (min-width:900px){.mk-headline,.mk-proof,.mk-reviews,.mk-work{right:auto;left:-44px}.mk-headline{top:6px}.mk-badges{left:14px}.mk-bar{left:30%}}
.end{background:${C.panel};color:#fff;text-align:center;padding:34px 18px}.end h2{color:#fff}.end p{margin-top:12px;font-size:15px;opacity:.85}
@media (min-width:900px){
.bar{padding:14px 48px}.bar .r{display:block}
.hero{display:grid;grid-template-columns:1fr 400px;gap:48px;align-items:center;padding:56px 48px;min-height:600px;overflow:hidden}
.hero .bg{position:absolute;inset:0;height:auto;background-size:115% auto;background-position:var(--pos,0% 40%)}.hero .bg:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,${C.panel} 0%,${C.panel} calc(var(--gap,0%) + 3%),${C.panel}d9 max(30%,calc(var(--gap,0%) + 9%)),${C.panel}66 44%,${C.panel}00 56%)}
.hero .in,.hero .form{position:relative}.hero .in{padding:0;max-width:560px;text-shadow:0 1px 12px rgba(0,0,0,.35)}h1{font-size:50px}.hero .rv{background:${C.panel}b3}.hero .go,.mform{display:none}
.badges{justify-content:center;padding:22px 48px}section{padding:52px 48px;max-width:1180px;margin:0 auto}h2{font-size:32px}
.rvs{grid-template-columns:repeat(3,1fr)}.work{grid-template-columns:repeat(3,1fr)}.work div:first-child:nth-last-child(odd){grid-column:auto;aspect-ratio:1/1}
.steps{grid-template-columns:repeat(3,1fr)}.guar{align-items:center;padding:28px 32px;gap:24px}.guar .seal{width:72px;height:72px;font-size:34px}.guar .gt{flex:1}.guar h3{font-size:22px}.guar p{font-size:17px}.gcta{flex:none;margin:0}}
@media (max-width:899px){.guar{flex-wrap:wrap}.gcta{display:block;width:100%;margin-top:4px}}
@media (max-width:899px){.hero .form{display:none}}
</style></head><body>
<div class="bar"><div><b>${esc(d.name)}</b>${mk('bar')}${d.town ? `<small>${esc(d.town)}</small>` : ''}</div>${proof ? `<span class="r"><i>★★★★★</i> ${esc(proof)}</span>` : ''}<span class="call">Call ${esc(d.phone)}</span></div>
<div class="hero"><div class="bg"${d.photo ? ` style="background-image:url('${d.photo}');--pos:${heroPos(d.focus, d.heroFocus)};--gap:${heroGap(d.focus, d.heroFocus)}"` : ''}></div>
<div class="in"><h1>${esc(first)}${rest.map(l => `<span>${esc(l)}</span>`).join('')}${mk('headline')}</h1>
${proof ? `<div class="rate"><i>★★★★★</i> ${esc(proof)}${mk('proof')}</div>` : ''}
${d.heroReview ? review(d.heroReview) : ''}
<span class="go">${cta('full')}</span></div>
${form}</div>
<div class="mform">${form}</div>
${d.badges?.length ? `<div class="badges">${mk('badges')}${d.badges.map(b => `<span class="badge">${esc(b)}</span>`).join('')}</div>` : ''}
${d.reviews?.length ? `<section><h2>What customers${d.town ? ` in ${esc(d.town)}` : ''} say${mk('reviews')}</h2><div class="rvs">${d.reviews.map(review).join('')}</div></section>` : ''}
${d.work?.length ? `<section><h2>Real jobs, by our own team${mk('work')}</h2><div class="work">${d.work.map(w => `<div style="background-image:url('${w}')"></div>`).join('')}</div></section>` : ''}
${d.steps?.length ? `<section><h2>How it works</h2><div class="steps">${d.steps.map(s => `<div>${esc(s)}</div>`).join('')}</div></section>` : ''}
${d.guarantee ? `<section><h2>Our guarantee</h2><div class="guar"><span class="seal">✓</span><div class="gt"><h3>${esc(d.guarantee.title)}</h3><p>${esc(d.guarantee.text)}</p></div>${cta('gcta')}</div></section>` : ''}
<div class="end"><h2>${esc(d.headline.join(' '))}</h2>${cta()}<p>Or call ${esc(d.phone)}${d.area ? ` · ${esc(d.area)}` : ''}</p></div>
</body></html>`;
}

// The "why" points under the draft. Fixed explanations; the quotes are the business's own words.
export function landingWhy({adButton, action, headline, proof, phone, heroReview, reviews = [], badges = [], guarantee, work = 0}) {
  const out = [
    {key: 'headline', title: 'It says what the ad said.', quote: headline.join(' '), text: 'Someone who tapped your ad sees the same words first, so they know at once they are in the right place.'},
    ...(proof || heroReview ? [{key: 'proof', title: 'Proof before they scroll.', quote: proof || '', text: `Your rating${heroReview ? ' and one customer\'s own words sit' : ' sits'} right beside the button, where people decide.`}] : []),
    {key: 'cta', title: 'One action, made easy.', quote: action, text: `${adButton ? `Your ad's button says "${adButton}". ` : ''}The page's main button does exactly that, at the top, in a short 3-box form and again at the end. Your phone number (${phone}) is on every screen for people who would rather call.`},
    ...(reviews.length ? [{key: 'reviews', title: 'Real customers, real names.', quote: '', text: `${reviews.length === 1 ? 'One of your own reviews' : `${reviews.length} of your own reviews`} about this very job, word for word, with names and dates. People trust other customers more than anything a business says about itself.`}] : []),
    ...(badges.length || guarantee ? [{key: 'badges', title: 'Reasons to trust you, side by side.', quote: badges[0] || guarantee?.title || '', text: `${badges.length ? 'Your rating, years and awards as badges they take in at a glance' : ''}${badges.length && guarantee ? ', and ' : ''}${guarantee ? 'your own guarantee, which takes the risk off them' : ''}.`.replace(/^y/, 'Y')}] : []),
    ...(work ? [{key: 'work', title: 'Your own work, not stock photos.', quote: '', text: 'Real jobs by your own team show what they will actually get.'}] : []),
    {key: 'bar', title: 'Nothing else to click.', quote: '', text: 'Your home page has to serve everyone who visits. This page serves only the person who tapped this ad, so there is no menu to wander off into.'}
  ];
  return out.map((p, i) => ({n: i + 1, ...p}));
}

// The section on the WOW page (version A). L: {goesTo, adButton, desktop, phone (picture files), why}
export function landingSection(L, esc2 = esc) {
  return `<section><div class="wrap">
  <h2>Where your ad sends people, and a page made for it</h2>
  <p class="lead">Today, when someone taps "${esc2(L.adButton)}" on your ad, they land on ${esc2(L.goesTo)}. Here is a draft of a page made just for new ad 1, built from your own reviews, photos and facts, and why it is built this way.</p>
  <div class="land">
    <figure class="ld"><div class="scr"><img src="${esc2(L.desktop)}" alt="Draft page for new ad 1, on a computer"></div><figcaption><span class="tag sample">Draft idea, not live</span> On a computer. Scroll inside to see it all.</figcaption></figure>
    <figure class="lp"><div class="scr"><img src="${esc2(L.phone)}" alt="Draft page for new ad 1, on a phone"></div><figcaption><span class="tag sample">Draft idea, not live</span> On a phone. Scroll inside.</figcaption></figure>
  </div>
  <div class="anat landwhy"><div><ol>${L.why.map(i => `<li><span class="num">${i.n}</span><div><h3>${esc2(i.title)}</h3>${i.quote ? `<q>${esc2(i.quote)}</q>` : ''}<p>${esc2(i.text)}</p></div></li>`).join('')}</ol>
  <p class="short">This is a picture of a draft, not a working page. If you'd like a page like this for your ad, just reply and ask.</p></div></div>
</div></section>
`;
}
export const LANDING_CSS = `.land{display:grid;grid-template-columns:1fr 300px;gap:28px;align-items:start;margin-bottom:30px}
.land figure{margin:0}.land .scr{max-height:640px;overflow-y:auto;border:1px solid var(--line);border-radius:14px}.land img{width:100%;display:block}
.land figcaption{margin-top:10px;font-size:15px;color:var(--muted)}.land figcaption .tag{margin:0 8px 0 0}
.landwhy{grid-template-columns:1fr}
@media (max-width:820px){.land{grid-template-columns:1fr}.land .lp{max-width:320px}.land .scr{max-height:520px}}`;
