import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync} from 'node:fs';
import {writeFile, mkdir, readFile, rm, mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, dirname, resolve} from 'node:path';
import {z} from 'zod';
import {registerPackTools} from '../src/pack-tools.mjs';
import {landingFromAd, landingHtml, landingWhy, heroPos, heroGap} from '../src/wow-landing.mjs';
import {Pipelines, localDate} from '../src/pipeline.mjs';
import {TeamFolder} from '../src/team-folder.mjs';
import {WOW_STEPS, WOW_BOTS} from '../src/wow-run.mjs';

// Made-up businesses only. Real businesses' words never go into this public repository.
const brand = {primary: '#0E6137', accent: '#00781F', panel: '#0A2616', soft: '#E4F2E8', name: 'TEST CO', place: 'TESTTOWN'};
const ad1 = {name: 'a', layout: 'problem-fix', headline: 'Blocked drain?\n**Cleared today.**', proof: '**4.9 ★** from 120 Google reviews', button: 'Book now', photo: 'clients/m/photos/p.png'};

test('Max build 28: the landing page draft takes ad 1\'s own words; the why points quote them', () => {
  const L = landingFromAd(ad1);
  assert.deepEqual(L, {headline: ['Blocked drain?', 'Cleared today.'], proof: '4.9 ★ from 120 Google reviews', button: 'Book now', photo: 'clients/m/photos/p.png', focus: '50% 35%'});
  assert.equal(landingFromAd({...ad1, show: '0% 10% 90% 80%'}).focus, '45% 45%', 'the hero photo is centred on what ad 1 shows');
  assert.equal(heroPos('45% 45%'), '0% 33%', 'on a computer the subject sits between the words and the form, a little higher'); assert.equal(heroPos('90% 20%'), '100% 8%');
  assert.equal(heroPos('50% 54%', '59% 59%'), '92% 47%', 'build 29: the named point (McCance: the name on a van) is moved into the gap');
  assert.equal(heroPos('50% 54%', '41% 60%'), '-46% 48%', 'build 30: a named point can move the photo right too (Ozzie: the sign on the tray)'); assert.equal(heroPos('10% 10%'), '0% 0%', 'without a named point the photo never leaves a gap');
  assert.equal(heroGap('50% 54%', '41% 60%'), '6.9%'); assert.equal(heroGap('45% 45%'), '0%');
  // Build 29: numbered circles on the draft, the same numbers as the reasons under it.
  const RR = {quote: 'Good.', who: 'Z. Tester, Google, Oct 2026'};
  const why7 = landingWhy({adButton: 'Book now', action: 'Go', headline: ['A'], proof: 'p', phone: '1', heroReview: RR, reviews: [RR, RR, RR], badges: ['b'], work: 1});
  const drawn = landingHtml({name: 'T', brand, headline: ['A'], proof: 'p', action: 'Go', phone: '1', heroReview: RR, reviews: [RR, RR, RR], badges: ['b'], work: ['data:,'], marks: Object.fromEntries(why7.map(w => [w.key, w.n]))});
  for (const w of why7) assert.match(drawn, new RegExp(`class="mk mk-${w.key}">${w.n}<`), w.key);
  const noWork = landingWhy({adButton: '', action: 'Go', headline: ['A'], proof: 'p', phone: '1', heroReview: RR, reviews: [RR, RR, RR], badges: ['b']});
  assert.deepEqual(noWork.map(w => w.key), ['headline', 'proof', 'cta', 'reviews', 'badges', 'bar']); assert.equal(noWork.at(-1).n, 6);
  const R = {quote: 'Fast and tidy.', who: 'A. Tester, Google, Oct 2026', stars: 5};
  const html = landingHtml({name: 'Test Co', town: 'Testtown', brand, headline: L.headline, proof: L.proof, action: 'Book your drain clear', phone: '555 0100', heroReview: R,
    reviews: [{quote: 'Came the same day.', who: 'B. Tester, Google, Sep 2026'}, {quote: 'Great work.', who: 'C. Tester, Google, Aug 2026'}], badges: ['Since 2001', 'Licensed and insured'],
    guarantee: {title: 'Our promise', text: 'If it blocks again within 30 days, we come back free.'}, work: ['data:image/png;base64,AA=='], underButton: 'Free quote'});
  assert.match(html, /Call 555 0100/); assert.match(html, /Blocked drain\?<span>Cleared today\.<\/span>/); assert.doesNotMatch(html, /<a |<form|<input/i, 'a drawing, never a working page');
  assert.match(html, /★★★★★<\/i> 4\.9 from 120 Google reviews/, 'the proof\'s own star is not doubled');
  assert.match(html, /What customers in Testtown say/); assert.equal((html.match(/<figure class="rv">/g) || []).length, 3, 'the review beside the button and 2 more');
  assert.match(html, /class="badge">Licensed and insured/); assert.match(html, /Our guarantee/); assert.match(html, /Real jobs, by our own team/);
  assert.ok((html.match(/Book your drain clear/g) || []).length >= 4, 'the button at the top, in the form (twice drawn: computer and phone) and at the end');
  const why = landingWhy({adButton: 'Book now', action: 'Book your drain clear', headline: L.headline, proof: L.proof, phone: '555 0100', heroReview: R, reviews: [R, R], badges: ['Since 2001'], guarantee: {title: 'Our promise'}, work: 1});
  assert.deepEqual(why.map(w => w.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.match(why[2].text, /Your ad's button says "Book now"/); assert.match(why[3].text, /2 of your own reviews/); assert.match(why[4].text, /^Your rating, years and awards.*your own guarantee/);
  assert.deepEqual(landingWhy({adButton: '', action: 'Call us', headline: ['X'], proof: '', phone: '1'}).map(w => w.title), ['It says what the ad said.', 'One action, made easy.', 'Nothing else to click.']);
});

test('Max build 28: make_wow_page shows the landing page section only when "landing" is given (version A)', async () => {
  const root = mkdtempSync(join(tmpdir(), 'wow28-'));
  const files = ['clients/m/current-ads/ad-1.jpg', 'clients/m/wow/a.png', 'clients/m/wow/b.png', 'clients/m/wow/p-PREVIEW.png', 'clients/m/wow/c.png', 'clients/m/photos/p.png', 'clients/m/photos/q.png'];
  for (const f of files) { mkdirSync(dirname(join(root, f)), {recursive: true}); writeFileSync(join(root, f), Buffer.from('iVBORw0KGgo=', 'base64')); }
  writeFileSync(join(root, 'clients/m/wow/choices.json'), JSON.stringify({folder: 'clients/m/wow', ads: [ad1, {name: 'b', layout: 'bold-text', headline: 'X', button: 'Book now'}]}));
  const teamFolder = {root: () => root, target: async (_b, p) => resolve(root, p), writeBytes: async (_b, p, bytes) => { const f = resolve(root, p); await mkdir(dirname(f), {recursive: true}); await writeFile(f, bytes); return true; }};
  const drawn = [];
  const renderPage = async ({file, width, script}) => { drawn.push({file: file.split(/[\\/]/).pop(), width}); return {jpeg: Buffer.from('jpeg'), png: Buffer.from('png'), result: script ? (/_landing/.test(file) ? {height: 1500, overflow: false} : {bad: [], overflow: false, previewLinked: false, downloads: 2, height: 3400}) : null}; };
  const tools = {}; registerPackTools({register: (n, d, s, h) => { tools[n] = {s, h}; }, text: o => o, teamFolder, renderPage, renderFrames: null, shrinkImage: null, signal: new AbortController().signal});
  const args = {business: 'm', name: 'Test Co', town: 'Testtown', brand, current: {file: files[0], title: 'Now', text: 'Your ad now.'},
    ads: [{file: files[1], title: 'Blocked drain?', text: 'x'}, {file: files[2], title: 'B', text: 'y'}], preview: {file: files[3]}, situation: 'Someone with a blocked drain', more: [files[4]], moreText: 'One more.'};
  const parse = a => z.object(tools.make_wow_page.s).parse(a);
  const b = await tools.make_wow_page.h(parse(args));
  assert.equal(b.passed, true, JSON.stringify(b.toFix));
  assert.doesNotMatch(readFileSync(join(root, 'pages/m/wow/index.html'), 'utf8'), /Where your ad sends people/);
  assert.match(readFileSync(join(root, 'pages/m/wow/page-check.md'), 'utf8'), /^- Landing page section: none/m);
  const landing = {adButton: 'Book now', goesTo: 'your home page, where the first button is a contact form further down', action: 'Book your drain clear', phone: '555 0100',
    heroReview: {quote: 'Fast and tidy.', who: 'A. Tester, Google, Oct 2026'}, reviews: [{quote: 'Came the same day.', who: 'B. T., Google, Sep 2026'}, {quote: 'They were the best team we have had.', who: 'C. T., Google, Aug 2026'}, {quote: 'Tidy work.', who: 'D. T., Google, Jul 2026'}],
    badges: ['Since 2001'], work: ['clients/m/photos/q.png']};
  const a = await tools.make_wow_page.h(parse({...args, landing}));
  assert.equal(a.passed, true, JSON.stringify(a.toFix));
  const html = readFileSync(join(root, 'pages/m/wow/index.html'), 'utf8');
  assert.match(html, /Where your ad sends people, and a page made for it/);
  assert.match(html, /they land on your home page, where the first button is a contact form further down/);
  assert.match(html, /Draft idea, not live/); assert.equal((html.match(/ download="/g) || []).length, 2, 'the drafts are never downloads');
  for (const f of ['files/landing-desktop.jpg', 'files/landing-phone.jpg']) assert.ok(existsSync(join(root, 'pages/m/wow', f)), f);
  assert.ok(!existsSync(join(root, 'pages/m/wow/_landing.html')), 'the drawing file is removed');
  assert.match(readFileSync(join(root, 'pages/m/wow/page-check.md'), 'utf8'), /^- Landing page section: shown/m);
  assert.ok(drawn.some(d => d.file === '_landing.html' && d.width === 1280) && drawn.some(d => d.file === '_landing.html' && d.width === 390));
  // A customer's own words ("the best team") are theirs; our words may not boast or promise.
  const promise = await tools.make_wow_page.h(parse({...args, landing: {...landing, action: 'Guaranteed results'}}));
  assert.equal(promise.passed, false); assert.match(promise.toFix.join(' '), /promise of results/);
  const twice = await tools.make_wow_page.h(parse({...args, landing: {...landing, reviews: [landing.heroReview, landing.reviews[0], landing.reviews[1]]}}));
  assert.equal(twice.passed, false); assert.match(twice.toFix.join(' '), /same review is used twice/);
  const own = await tools.make_wow_page.h(parse({...args, landing: {...landing, work: ['clients/m/photos/p.png']}}));
  assert.equal(own.passed, false); assert.match(own.toFix.join(' '), /already ad 1's photo/);
  assert.throws(() => parse({...args, landing: {...landing, reviews: landing.reviews.slice(0, 2)}}), /reviews/, 'build 29: exactly 3 more reviews (Tavin: 2 is wrong)');
  assert.throws(() => parse({...args, landing: {...landing, heroFocus: 'left'}}), /heroFocus/);
  const marked = readFileSync(join(root, 'pages/m/wow/index.html'), 'utf8'); assert.match(marked, /Where your ad sends people/);
});

function fakeService(names) {
  const state = {bots: names.map((name, i) => ({id: 'b' + i, name})), conversations: names.map((_, i) => ({id: 'c' + i, botId: 'b' + i, title: 'old', messages: [], updatedAt: i}))};
  let k = 0;
  return {state, delivered: [], notes: [],
    async _deliver(c, input, _a, setup) { c.messages.push({id: 'm' + ++k, role: 'user', content: input, sourceScheduleRunId: setup.scheduled.runId, status: 'complete'}); this.delivered.push({bot: state.bots.find(b => b.id === c.botId).name, input, c}); },
    newChat(botId, title) { const c = {id: 'n' + ++k, botId, title, messages: [], updatedAt: 0}; state.conversations.push(c); return c; },
    async addNote(id, content) { this.notes.push(content); }};
}
async function put(root, p, body) { await mkdir(dirname(join(root, p)), {recursive: true}); await writeFile(join(root, p), body); }

test('Max build 28: the saved WOW steps move to version 3 (backup kept); a version A page without the section does not pass', async () => {
  const root = await mkdtemp(join(tmpdir(), 'max-b28-')), data = await mkdtemp(join(tmpdir(), 'max-b28-data-'));
  try {
    await put(root, `board/decisions-${localDate(Date.now()).slice(0, 7)}.md`, '# Decisions\n');
    const v2 = structuredClone(WOW_STEPS); v2.version = 2; v2.steps.find(s => s.id === 'page').gates.pop();
    await put(root, 'pipeline/wow-steps.json', JSON.stringify(v2, null, 1));
    const service = fakeService(['Max', ...WOW_BOTS]);
    const p = await new Pipelines({directory: data, teamRoot: root, teamFolder: new TeamFolder(root), service, busy: () => false, features: {creatorLog: false, creatorsSafetyNet: false, autoPick: false}}).init();
    const steps = await p.steps('wow');
    assert.deepEqual(steps.find(s => s.id === 'page').gates.at(-1), {landing: 'A'});
    assert.equal(JSON.parse(await readFile(join(root, 'pipeline/wow-steps.json'), 'utf8')).version, 3);
    assert.equal(JSON.parse(await readFile(join(root, 'pipeline/wow-steps.v2-backup.json'), 'utf8')).version, 2);
    const page = steps.find(s => s.id === 'page'), since = Date.now();
    await put(root, 'pages/a-co/wow/page-check.md', '# WOW page for A Co: PASSED\n\n## To fix\n- nothing\n\n## Notes\n- Landing page section: none (version B, or not given).\n');
    await put(root, 'pages/a-co/wow/index.html', '<html></html>');
    const A = {kind: 'wow', business: 'a-co', name: 'A Co', version: 'A', startedAt: since}, B = {...A, version: 'B'};
    assert.match((await p.gates(A, page, since)).join(' '), /version A, so the WOW page needs the landing page section/);
    assert.deepEqual(await p.gates(B, page, since), []);
    await put(root, 'pages/a-co/wow/page-check.md', '# WOW page for A Co: PASSED\n\n## Notes\n- Landing page section: shown (files/landing-desktop.jpg, files/landing-phone.jpg).\n');
    assert.deepEqual(await p.gates(A, page, since), []);
  } finally { await rm(root, {recursive: true, force: true}); await rm(data, {recursive: true, force: true}); }
});
