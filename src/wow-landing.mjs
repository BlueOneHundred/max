// Max build 28 (Tavin, 29 Nov 2026): version A's WOW page also shows "what your ad's page could look like, and why".
// 4 of the 7 first businesses send their ad's click to their home page (Team/research/ad-destinations-2026-11-28.md),
// so the page shows a draft of a page made for new ad 1: the ad's own words, one button that does what the ad's button
// says, proof on the first screen, the phone number, nothing else to click. The draft is drawn by code and shown only as
// pictures marked "Draft idea, not live": it is never a live page in the business's name.
import {INTER_FACES} from './wow-ads.mjs';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const plain = s => String(s ?? '').replace(/\*\*/g, '').replace(/\\n/g, '\n');

// The ad's own words for the draft, from ad 1 in choices.json (nothing typed twice).
export function landingFromAd(ad) {
  if (!ad) return null;
  const lines = plain(ad.headline || [ad.kicker, ad.headline].filter(Boolean).join('\n')).split('\n').map(l => l.trim()).filter(Boolean);
  const proof = plain(ad.proof || (ad.proofBig ? `${ad.proofBig} ${ad.proofText || ''}` : '')).trim();
  if (!lines.length) return null;
  return {headline: lines, proof, button: plain(ad.button).trim(), photo: ad.photo || ''};
}

// The draft page itself (drawn, then photographed for the WOW page).
// d: {name, brand: {panel, accent, soft, highlight}, headline: [lines], proof, action, phone, trust: [..], review?: {quote, who}, area?, photo? (data url)}
export function landingHtml(d) {
  const C = d.brand, [first, ...rest] = d.headline;
  const btn = `<span class="cta">${esc(d.action)}</span>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
${INTER_FACES()}
*{box-sizing:border-box;margin:0}
::-webkit-scrollbar{display:none}html{scrollbar-width:none}
body{font-family:Inter,system-ui,Arial,sans-serif;color:${C.panel};background:#fff;line-height:1.45}
.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 20px;background:${C.panel};color:#fff}
.bar b{font-size:17px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.call{flex:none;background:#fff;color:${C.panel};font-weight:800;font-size:15px;padding:9px 14px;border-radius:9px;white-space:nowrap}
.hero{display:grid;grid-template-columns:1fr;gap:0}
.photo{background:#e9ecea center/cover no-repeat;min-height:230px}
.copy{padding:26px 22px 30px}
h1{font-size:34px;line-height:1.1;font-weight:800;letter-spacing:-.4px}
h1 span{display:block;color:${C.accent}}
.proof{display:inline-block;margin:16px 0 20px;background:${C.soft};color:${C.accent};font-weight:800;font-size:16px;padding:8px 12px;border-radius:8px}
.cta{display:block;text-align:center;background:${C.highlight || C.accent};color:${C.highlight ? C.panel : '#fff'};font-weight:800;font-size:21px;padding:17px 20px;border-radius:12px}
.small{margin-top:10px;font-size:14px;color:#4b5a52;text-align:center}
.trust{display:grid;gap:10px;padding:22px;background:${C.soft}}
.trust div{font-weight:700;font-size:16px}.trust div:before{content:"\\2713";color:${C.accent};margin-right:10px;font-weight:800}
.review{padding:24px 22px}.review q{display:block;font-size:19px;font-weight:700;quotes:"\\201C" "\\201D"}.review p{margin-top:8px;color:#4b5a52;font-size:15px}
.end{padding:22px 22px 30px}
@media (min-width:900px){.hero{grid-template-columns:1.05fr 1fr;min-height:560px}.photo{min-height:560px}.copy{padding:56px 52px;align-self:center}h1{font-size:50px}.cta{display:inline-block;padding:18px 40px}.small{text-align:left}.trust{grid-template-columns:repeat(3,1fr);padding:26px 52px}.review,.end{padding-left:52px;padding-right:52px}}
</style></head><body>
<div class="bar"><b>${esc(d.name)}</b><span class="call">Call ${esc(d.phone)}</span></div>
<div class="hero">${d.photo ? `<div class="photo" style="background-image:url('${d.photo}')"></div>` : ''}<div class="copy">
<h1>${esc(first)}${rest.map(l => `<span>${esc(l)}</span>`).join('')}</h1>
${d.proof ? `<div class="proof">${esc(d.proof)}</div>` : ''}
${btn}${d.area ? `<p class="small">${esc(d.area)}</p>` : ''}
</div></div>
${d.trust?.length ? `<div class="trust">${d.trust.map(t => `<div>${esc(t)}</div>`).join('')}</div>` : ''}
${d.review ? `<div class="review"><q>${esc(d.review.quote)}</q><p>${esc(d.review.who)}</p></div>` : ''}
<div class="end">${btn}</div>
</body></html>`;
}

// The "why" points under the draft. Fixed explanations; the quotes are the business's own words.
export function landingWhy({adButton, action, headline, proof, phone}) {
  return [
    {n: 1, title: 'It says what the ad said.', quote: headline.join(' '), text: 'Someone who tapped your ad sees the same words first, so they know at once they are in the right place.'},
    {n: 2, title: 'One button, and it does what the ad\'s button says.', quote: action, text: adButton ? `Your ad's button says "${adButton}". On this page, the main button does exactly that, at the top and again at the end.` : 'The main button on the page does what the ad offered, at the top and again at the end.'},
    ...(proof ? [{n: 3, title: 'Proof before they scroll.', quote: proof, text: 'Your own reviews, on the first screen, not further down.'}] : []),
    {n: proof ? 4 : 3, title: 'Your phone number on every screen.', quote: phone, text: 'One tap to call, for people who would rather talk.'},
    {n: proof ? 5 : 4, title: 'Nothing else to click.', quote: '', text: 'Your home page has to serve everyone who visits. This page serves only the person who tapped this ad, so there is no menu to wander off into.'}
  ];
}

// The section on the WOW page (version A). d.landing: {goesTo, adButton, desktop, phone (picture files), why}
export function landingSection(L, esc2 = esc) {
  return `<section><div class="wrap">
  <h2>Where your ad sends people, and a page made for it</h2>
  <p class="lead">Today, when someone taps "${esc2(L.adButton)}" on your ad, they land on ${esc2(L.goesTo)}. Here is a draft of a page made just for new ad 1, and why it is built this way.</p>
  <div class="land">
    <figure class="ld"><img src="${esc2(L.desktop)}" alt="Draft page for new ad 1, on a computer"><figcaption><span class="tag sample">Draft idea, not live</span> On a computer, the first screen.</figcaption></figure>
    <figure class="lp"><img src="${esc2(L.phone)}" alt="Draft page for new ad 1, on a phone"><figcaption><span class="tag sample">Draft idea, not live</span> On a phone, the whole page.</figcaption></figure>
  </div>
  <div class="anat landwhy"><div><ol>${L.why.map(i => `<li><span class="num">${i.n}</span><div><h3>${esc2(i.title)}</h3>${i.quote ? `<q>${esc2(i.quote)}</q>` : ''}<p>${esc2(i.text)}</p></div></li>`).join('')}</ol>
  <p class="short">This is a picture of a draft, not a working page. If you'd like a page like this for your ad, just reply and ask.</p></div></div>
</div></section>
`;
}
export const LANDING_CSS = `.land{display:grid;grid-template-columns:1fr 300px;gap:28px;align-items:start;margin-bottom:30px}
.land figure{margin:0}.land img{width:100%;display:block;border:1px solid var(--line);border-radius:14px}
.land figcaption{margin-top:10px;font-size:15px;color:var(--muted)}.land figcaption .tag{margin:0 8px 0 0}
.landwhy{grid-template-columns:1fr}
@media (max-width:820px){.land{grid-template-columns:1fr}.land .lp{max-width:320px}}`;
