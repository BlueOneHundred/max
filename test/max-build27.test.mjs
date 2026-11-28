import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, mkdir, writeFile, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {Pipelines, localDate} from '../src/pipeline.mjs';
import {TeamFolder} from '../src/team-folder.mjs';
import {WOW_BOTS, emailOneWords, emailProblems} from '../src/wow-run.mjs';
import {adIdsIn} from '../src/ad-check.mjs';

// Made-up businesses only. Real businesses' words never go into this public repository.
async function put(root, p, body) { await mkdir(dirname(join(root, p)), {recursive: true}); await writeFile(join(root, p), body); }
function fakeService(names) {
  const state = {bots: names.map((name, i) => ({id: 'b' + i, name})), conversations: names.map((_, i) => ({id: 'c' + i, botId: 'b' + i, title: 'old', messages: [], updatedAt: i}))};
  let k = 0;
  return {state, delivered: [], notes: [], slimmed: [],
    async _deliver(c, input, _a, setup) { c.messages.push({id: 'm' + ++k, role: 'user', content: input, sourceScheduleRunId: setup.scheduled.runId, status: 'complete'}); this.delivered.push({bot: state.bots.find(b => b.id === c.botId).name, input, c}); },
    newChat(botId, title) { const c = {id: 'n' + ++k, botId, title, messages: [], updatedAt: 0}; state.conversations.push(c); return c; },
    async slimChats(ids) { this.slimmed.push(...ids); return ids.length; },
    async addNote(id, content) { const c = state.conversations.find(x => x.id === id); c.messages.push({id: 'note' + ++k, role: 'assistant', kind: 'app-note', content, status: 'complete'}); this.notes.push(content); }};
}
const answer = service => service.delivered.at(-1).c.messages.push({id: 'r' + Math.random(), role: 'assistant', status: 'complete', content: 'done'});
const make = async () => {
  const root = await mkdtemp(join(tmpdir(), 'max-b27-')), data = await mkdtemp(join(tmpdir(), 'max-b27-data-'));
  await put(root, `board/decisions-${localDate(Date.now()).slice(0, 7)}.md`, '# Decisions\n');
  const service = fakeService(['Max', ...WOW_BOTS]);
  const p = await new Pipelines({directory: data, teamRoot: root, teamFolder: new TeamFolder(root), service, busy: () => false, features: {creatorLog: false, creatorsSafetyNet: false, autoPick: false}}).init();
  return {root, data, service, p, done: () => Promise.all([rm(root, {recursive: true, force: true}), rm(data, {recursive: true, force: true})])};
};
const pass = async ({root, service, p}, business) => {
  await p.tick(); await put(root, `clients/${business}/wow/final-check.md`, '# Final check\n\nResult: PASSED\n'); answer(service); await p.tick(); await p.tick();
};

const BODY = 'Four point nine stars from two hundred reviews, and your ad has run since last year. We made five new ads for you. Want them?';
const file = (top = '') => `Version: B\n\n${top}\n\nTo: info@example.com\nFrom: dan@blueonehundred.com\n\nSubject options: one / two / three\n\n## Email 1 (day 1, no link)\n\nHi Test team,\n\n${BODY}\n\nDan\n\nNot interested? Just reply "no thanks".\n\n## Email 2 (day 3, same thread)\n\nHi again,\n\nOne more thing.\n\nDan\n\n## Checks\n- Email 1: 25 words.\n`;

test('Max build 27: email 1 is counted from its heading, not from a note above it that mentions email 1', () => {
  const n = emailOneWords(file());
  assert.equal(n, 25);
  // 28 Nov: a top note said "email 1" and the count started there (127 for an 83-word email).
  const noted = file('Assumption: fix runs for email 1 are described under Checks; the To, From and Subject lines are above email 1 and must not be counted at all.');
  assert.equal(emailOneWords(noted), n);
  assert.deepEqual(emailProblems(noted, {business: 'test-co', version: 'B'}), []);
  assert.equal(emailOneWords(noted.replace('## Email 1 (day 1, no link)', '**Email 1 (day 1)**')), n);
  assert.equal(emailOneWords(noted.replace('## Email 1 (day 1, no link)', 'Email 1 (day 1)')), n);
  assert.equal(emailOneWords('A note about email 1 and nothing else.'), null);
});

test('Max build 27: the page id is found in ads.md, current-ads or facts.md when the leads entry has none', async () => {
  assert.deepEqual(adIdsIn('Ad Library page id: 111111111 (page: x).\nActive ads: 2 (the third row is from a separate page, page id 222222222).\n- Ad id: 333333333. Page id: 111111111.\n- ad id 444444444\n- ad id: 555555555'),
    {pageId: '111111111', adIds: ['333333333', '444444444', '555555555']});
  const env = await make(), {root, p} = env;
  try {
    await put(root, 'leads/leads-2026-11-24.md', '## Top 3\n\n### 1. Alpha Co\n- Folder: alpha-co\n- Ads: 1 active\n\n### 2. Beta Co\n- Folder: beta-co\n\n### 3. Gamma Co\n- Folder: gamma-co\n');
    await put(root, 'leads/ads/alpha-co/ads.md', '# Alpha Co ads\n\nAd Library page id: 900000001 (page: facebook.com/alpha).\n- Ad id: 800000001. Page id: 900000001.\n');
    await put(root, 'clients/beta-co/current-ads/ad-1.md', '- Ad id: 800000002. Ad Library page id: 900000002 (not the same as the Facebook profile id 100000000000002).\n');
    const asked = []; p.adCheck = async ids => { asked.push(ids); return {state: ids.pageId ? 'active' : 'unknown', why: ids.pageId ? '' : 'no Ad Library page id in the leads file'}; };
    for (const business of ['alpha-co', 'beta-co', 'gamma-co']) {
      const r = await p.checkAd({business, lead: 'leads/leads-2026-11-24.md'});
      if (business === 'alpha-co') { assert.equal(r.state, 'active'); assert.equal(r.from, 'leads/ads/alpha-co/ads.md'); }
      if (business === 'beta-co') { assert.equal(r.state, 'active'); assert.equal(r.from, 'clients/beta-co/current-ads/ad-1.md'); }
      if (business === 'gamma-co') assert.equal(r.state, 'unknown');
    }
    assert.deepEqual(asked.map(a => [a.pageId, a.adIds]), [['900000001', ['800000001']], ['900000002', ['800000002']], ['', []]]);
  } finally { await env.done(); }
});

test('Max build 27: a WOW run\'s chats are slimmed at review and at a stop; "queue empty" counts only the list that ended', async () => {
  const env = await make(), {service, p} = env;
  try {
    await p.queueWow([{business: 'alpha-co', version: 'A', from: 'check'}, {business: 'beta-co', version: 'B', from: 'check'}]);
    await pass(env, 'alpha-co'); await p.tick();
    const a = p.findWow('alpha-co'); assert.equal(a.status, 'review');
    assert.ok(Object.values(a.chats).every(id => service.slimmed.includes(id)), 'the run\'s chats were slimmed at review');
    await pass(env, 'beta-co'); await p.tick(); await p.tick();
    assert.match(service.notes.join('\n'), /The queue is empty\. Ready for your review: alpha-co, beta-co\./);
    // A second list later the same day: the note names only its own items (28 Nov: "9 ready" for a list of 7).
    await p.queueWow([{business: 'gamma-co', version: 'A', from: 'check'}]);
    await p.tick(); const g = p.findWow('gamma-co'); await p.stopWow('gamma-co', 'Stopped by Tavin.');
    assert.ok(Object.values(g.chats).every(id => service.slimmed.includes(id)), 'the run\'s chats were slimmed at the stop');
    await p.tick(); await p.tick();
    const last = service.notes.join('\n').split('The queue is empty.').at(-1);
    assert.match(last, /Ready for your review: none\. Not ready: gamma-co \(stopped\)/);
    assert.match(await readFile(join(env.root, `board/runs-${localDate(Date.now())}.md`), 'utf8'), /queue empty: 0 ready, 1 not ready/);
  } finally { await env.done(); }
});

test('Max build 27: at app start finished replies older than a day are slimmed in every chat; errors stay full; a run\'s chats slim fully', async () => {
  const {ChatService} = await import('../src/chat-service.mjs');
  const {initialState} = await import('../src/store.mjs');
  const dataDir = await mkdtemp(join(tmpdir(), 'max-b27-chat-'));
  try {
    const big = 'z'.repeat(20000), act = id => ({id, name: 'write_team_file', status: 'complete', input: {path: 'x.md', content: big}, result: {text: big}});
    const state = initialState(), old = Date.now() - 2 * 86400000, botId = state.bots[0].id;
    const msg = (id, status, createdAt) => ({id, role: 'assistant', content: 'ok', status, createdAt, activities: [act('a' + id)]});
    state.conversations.push({id: 'old', botId, title: 'WOW old-co (I1)', draft: '', createdAt: old, updatedAt: old, messages: [{id: 'u1', role: 'user', content: 'go', status: 'complete', createdAt: old}, msg('1', 'complete', old), msg('2', 'error', old)]});
    state.conversations.push({id: 'run', botId, title: 'WOW new-co (I2)', draft: '', createdAt: Date.now(), updatedAt: Date.now(), messages: [msg('3', 'complete', Date.now()), msg('4', 'cancelled', Date.now())]});
    await writeFile(join(dataDir, 'workspace.json'), JSON.stringify(state));
    const before = (await readFile(join(dataDir, 'workspace.json'))).length;
    const service = new ChatService({dataDir, backend: async function* () { yield 'x'; }}); await service.init();
    const saved = JSON.parse(await readFile(join(dataDir, 'workspace.json'), 'utf8')), o = saved.conversations.find(c => c.id === 'old').messages;
    assert.equal(o[1].activitiesSlim, true); assert.deepEqual(o[1].activities[0], {id: 'a1', name: 'write_team_file', status: 'complete', input: {path: 'x.md'}});
    assert.equal(o[2].activities[0].result.text.length, 20000, 'an error reply keeps its full tool log (retry uses it)');
    assert.equal(saved.conversations.find(c => c.id === 'run').messages[0].activities[0].result.text.length, 20000, 'a reply from today is not slimmed at start');
    const after = (await readFile(join(dataDir, 'workspace.json'))).length; assert.ok(after < before - 30000, `${before} to ${after} bytes`);
    assert.equal(await service.slimChats(['run']), 1);
    const run = JSON.parse(await readFile(join(dataDir, 'workspace.json'), 'utf8')).conversations.find(c => c.id === 'run').messages;
    assert.equal(run[0].activitiesSlim, true); assert.equal(run[1].activities[0].result.text.length, 20000, 'a cancelled reply stays full');
    await service.close();
  } finally { await rm(dataDir, {recursive: true, force: true}); }
});
