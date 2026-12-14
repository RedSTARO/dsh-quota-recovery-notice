import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let registration;
vm.runInNewContext(readFileSync(path.join(root, 'client.js'), 'utf8'), {
  window: { __ModuleLoader__: { load(value) { registration = value; } } }
}, { filename: 'client.js' });
// This loads pure functions only; no mocked page, DOM, screenshot, or claimed visual verification.
const api = registration.factory(name => {
  assert.equal(name, 'react');
  return { createElement() { throw new Error('UI rendering is not part of these pure tests'); } };
});
const start = 1_800_000_000_000;
const delay = 4 * 60 * 60 * 1000 + 6 * 60 * 1000;
function example(overrides = {}) {
  const attempt = { retryId: 'retry-1', retry: 1, seq: 45, turn: 3, step: 7,
    time: start, delayMs: delay, retryState: 'scheduled', mode: 'normal', maxRetries: 10,
    failure: { code: 'RATE_LIMIT', providerRetryAfterMs: delay, message: 'pool cooling' }, ...overrides };
  const step = { step: 7, status: 'open' };
  return { key: 'model-retry:retry-1', kind: 'model-retry',
    data: { current: attempt, attempts: [attempt] },
    location: { kind: 'step', step, turn: { turn: 3, status: 'open', steps: [step] } } };
}
const session = { running: true, removed: false, openState: 'open' };
const generation = { id: 5 };
const expected = node => ({ key: node.key, attempt: node.data.current });
const state = node => ({ node, session, openTurn: 3, connection: 'connected', generation });
const t = (key, params = {}) => Object.entries(params).reduce((value, [name, val]) => value.replaceAll(`{${name}}`, String(val)), api.dictionaries.en[key]);

test('original 4h6m absolute deadline survives late view mount and reload', () => {
  const attempt = example().data.current;
  assert.equal(api.retryDeadline(attempt), start + delay);
  assert.equal(api.remainingSeconds(api.retryDeadline(attempt), start + 60 * 60 * 1000), 3 * 3600 + 6 * 60);
  assert.equal(api.remainingSeconds(api.retryDeadline({ ...attempt }), start + 2 * 60 * 60 * 1000), 2 * 3600 + 6 * 60);
  assert.equal(api.formatDuration(delay, t), '4h 6m 0s');
});
test('countdown reaches zero, never negative, and rounds remaining fractional seconds up', () => {
  assert.equal(api.remainingSeconds(start + 1, start), 1);
  assert.equal(api.remainingSeconds(start, start), 0);
  assert.equal(api.remainingSeconds(start - 1, start), 0);
  assert.equal(api.remainingSeconds(NaN, start), 0);
  assert.equal(api.formatDuration(0, t), '0s');
  assert.equal(api.formatDuration(61_000, t), '1m 1s');
  assert.equal(api.formatDuration(59_999, t), '1m 0s');
});
test('reject malformed deadlines instead of claiming a live wait', () => {
  for (const attempt of [{}, { time: start, delayMs: NaN }, { time: -1, delayMs: 1 },
    { time: start, delayMs: 0 }, { time: Infinity, delayMs: 1000 },
    { time: 8_640_000_000_000_000, delayMs: 1000 }]) assert.equal(api.retryDeadline(attempt), undefined);
});
test('only RATE_LIMIT is described as quota recovery; missing hint is not a known reset', () => {
  assert.equal(api.isQuotaRetry(example().data.current), true);
  assert.equal(api.usesProviderHint(example().data.current), true);
  assert.equal(api.isQuotaRetry(example({ failure: { code: 'SERVER' } }).data.current), false);
  assert.equal(api.isQuotaRetry(example({ failure: { code: 'AUTH' } }).data.current), false);
  assert.equal(api.usesProviderHint(example({ failure: { code: 'RATE_LIMIT' } }).data.current), false);
  assert.equal(api.usesProviderHint(example({ failure: { code: 'RATE_LIMIT', providerRetryAfterMs: delay + 1 } }).data.current), false);
});
test('only current open step inside current running turn can stop', () => {
  const node = example();
  assert.equal(api.canStopWait(state(node), expected(node), generation, start), true);
  for (const changes of [
    { session: { ...session, running: false } }, { session: { ...session, removed: true } },
    { session: { ...session, openState: 'loading' } }, { session: { ...session, openState: 'cold' } },
    { session: { ...session, openState: 'error' } }, { openTurn: 4 },
    { connection: 'connecting' }, { connection: 'disconnected' }, { generation: undefined },
    { generation: { id: 6 } }
  ]) assert.equal(api.canStopWait({ ...state(node), ...changes }, expected(node), generation, start), false);
  assert.equal(api.canStopWait(state(node), expected(node), generation, start + delay), false);
  assert.equal(api.canStopWait(state(node), expected(node), generation, start + delay + 1), false);
});
test('historical and closed boundaries never offer live wait even during a later running turn', () => {
  const closed = example();
  closed.location.turn.status = 'closed';
  assert.equal(api.isLiveScheduled(closed, session, 3), false);
  assert.equal(api.viewPhase(closed, session, 4, 'connected', start), 'recorded');
  const oldStep = example();
  oldStep.location.turn.steps.push({ step: 8, status: 'open' });
  assert.equal(api.isLiveScheduled(oldStep, session, 3), false);
  const unresolved = example();
  unresolved.location = { kind: 'unresolved' };
  assert.equal(api.isLiveScheduled(unresolved, session, 3), false);
});
test('retry-started, cancelled, replacement sequence, id, and wrong key fail closed', () => {
  const node = example();
  const known = expected(node);
  for (const updates of [{ retryState: 'started' }, { retryState: 'cancelled' },
    { seq: 46 }, { retry: 2 }, { retryId: 'retry-2' }, { time: start + 1 }, { delayMs: delay + 1 }]) {
    assert.equal(api.canStopWait(state(example(updates)), known, generation, start), false);
  }
  assert.equal(api.canStopWait({ ...state(node), node: { ...node, key: 'other' } }, known, generation, start), false);
});
test('phase never promises live continuation for recorded, disconnected, or finished retry', () => {
  const node = example();
  assert.equal(api.viewPhase(node, session, 3, 'connected', start), 'waiting');
  assert.equal(api.viewPhase(node, session, 3, 'disconnected', start), 'unconfirmed');
  assert.equal(api.viewPhase(node, session, 3, 'connected', start + delay), 'due');
  assert.equal(api.viewPhase(example({ retryState: 'started' }), session, 3, 'connected', start), 'started');
  assert.equal(api.viewPhase(example({ retryState: 'cancelled' }), session, 3, 'connected', start), 'cancelled');
  assert.equal(api.viewPhase(node, { ...session, running: false }, 3, 'connected', start), 'recorded');
});
test('both dictionaries contain identical UI keys and explicit native stop/restart semantics', () => {
  assert.deepEqual(Object.keys(api.dictionaries.en).sort(), Object.keys(api.dictionaries.zh).sort());
  assert.match(api.dictionaries.zh.stop, /停止本轮/);
  assert.match(api.dictionaries.en.lifecycle, /does not automatically resume/);
  assert.match(api.dictionaries.en.stopMeaning, /queued work may start another turn/);
});
test('native stop adapter dispatches once only after fresh token validation and propagates refusal', async () => {
  let node = example({ time: Date.now(), delayMs: 60_000 });
  let currentBinding;
  let calls = 0;
  let outcome = { ok: true, value: { accepted: true } };
  const binding = { session: {
    getSnapshot: () => session,
    async cancel() { calls++; return outcome; }
  } };
  currentBinding = binding;
  const ctx = {
    sessions: { binding: () => currentBinding },
    uiConversation: { binding: () => ({
      target: () => ({ getSnapshot: () => ({ nodes: new Map([[node.key, node]]) }) }),
      openTurn: { getSnapshot: () => 3 }
    }) },
    connection: { state: { getSnapshot: () => 'connected' }, generation: { getSnapshot: () => generation } }
  };
  const lifetime = { active: true };
  const runtime = api.runtimeFor(ctx, 'session-1', lifetime);
  assert.equal(await runtime.stop(expected(node), generation, true), 'requested');
  assert.equal(calls, 1);
  const token = expected(node);
  node = { ...node, data: { ...node.data, current: { ...node.data.current, retryState: 'started' } } };
  assert.equal(await runtime.stop(token, generation, true), 'stale');
  assert.equal(calls, 1);
  node = example({ time: Date.now(), delayMs: 60_000 });
  currentBinding = { ...binding };
  assert.equal(await runtime.stop(expected(node), generation, true), 'stale');
  currentBinding = binding;
  assert.equal(await runtime.stop(expected(node), generation, false), 'stale');
  lifetime.active = false;
  assert.equal(await runtime.stop(expected(node), generation, true), 'stale');
  lifetime.active = true;
  outcome = { ok: false, error: new Error('access refused') };
  await assert.rejects(runtime.stop(expected(node), generation, true), /access refused/);
  assert.equal(calls, 2);
});
test('registration owns only its locale and existing keyed retry renderer', () => {
  const effects = [];
  let options;
  const ctx = {
    effect(start) { const dispose = start(); effects.push(dispose); return dispose; },
    locale: { register(ns, dictionaries) { assert.equal(ns, 'quota-recovery-notice'); assert.ok(dictionaries.en); return () => {}; } },
    slots: {
      inject(name, install) { assert.equal(name, 'conversation.chat.node'); return install(); },
      register(value, component) { options = value; assert.equal(typeof component, 'function'); return () => {}; }
    }
  };
  api.apply(ctx);
  assert.equal(options.key, 'model-retry');
  assert.equal(options.priority, -1000);
  assert.equal(options.locale, 'quota-recovery-notice');
  assert.equal(options.children, undefined);
  assert.equal(options.store, undefined);
  for (const dispose of effects.reverse()) dispose?.();
});
test('manifest exports shipped resources, exact version, no install scripts or tool dependencies', () => {
  const manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(manifest.engines.dsh, '>=0.2.2-rc.1 <0.4.0-0');
  assert.equal(manifest.dependencies, undefined);
  assert.deepEqual(Object.keys(manifest.scripts), ['test']);
  for (const resource of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'locale/en.json', 'locale/zh.json']) {
    assert.ok(readFileSync(path.join(root, resource)).byteLength > 0, resource);
  }
  const icon = readFileSync(path.join(root, 'icon.svg'), 'utf8');
  assert.match(icon, /^<svg/);
  assert.ok(!/script|https?:\/\/(?!www\.w3\.org)/.test(icon));
});
