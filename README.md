# Quota recovery notice

A UI bundle for DSH **>=0.2.2-rc.1 <0.4.0-0** (verified against 0.3.0-rc.1). It replaces only the existing `conversation.chat.node` renderer keyed `model-retry`; it does not install a second recovery executor, inject prompts, call tools, or intercept approvals.

## Behavior

- Reads the native `llm/retry` Chat node (`node.data.current`) assembled by DSH. Its `time + delayMs` is the original scheduled retry deadline. Remounting or reloading the page does not restart the displayed countdown.
- A `RATE_LIMIT` retry shows a localized quota-recovery explanation, remaining hours/minutes/seconds, the original local retry time, the retry budget, and a **Cancel wait and stop this turn** action.
- The action uses `binding.session.cancel()` exactly like the native stop path, retaining ordinary/subagent routing and Host access control. Queued input is preserved and can start another turn. The RPC has no retry-id compare-and-set: a stop racing the deadline can stop the resumed current turn. It is not an exact-wait-only cancellation promise.
- Before dispatch, it re-reads the same binding and keyed Chat node and checks retry id/number/seq/time/delay, an open latest step in the current open turn, Session running/open/not-removed, connected generation identity, and a deadline still in the future. Stale, closed, historical, disconnected, replaced, or started rows do not dispatch. UI access follows `useAccess('session/cancel')`; the Host remains authoritative.
- Only the current retry is displayed, matching the native renderer. Generic retries keep their normal-vs-always budgets, failure details, and scheduled/started/cancelled semantics without quota claims.
- A one-second component-owned display tick updates only visible countdown text. It does not schedule model execution. It is cleaned up on unmount, deadline, or state change.
- No persisted plugin settings are needed. Subscription `rateLimit.wait/maxWaitMs` already belongs to the subscription adapter, not this UI bundle.

## Existing recovery contract and boundaries

The installed `dsh-plugin-subscriptions` 0.9.12 uses `rateLimit.wait: true` and `rateLimit.maxWaitMs: 21600000` (6 hours) by default. The subscription retry policy is normal mode with ten retries. A returned usable provider/pool retry hint within the ceiling consumes **one** retry and waits until that deadline; retry attempts are not spent while the timer waits. A 4h6m wait fits the default ceiling. Reset parsing adds a 2-second grace. No usable hint falls back to bounded exponential backoff rather than a guaranteed quota reset. If a normal-mode hint exceeds the route ceiling, llm-retry delegates instead of waiting; no notice exists unless an actual `llm/retry` event was scheduled.

To permit a longer subscription quota wait, the existing persisted subscription Config can set `rateLimit: { wait: true, maxWaitMs: ... }` (positive finite milliseconds, at most 2147483647). This bundle does not change it. Use the native configuration editor or a normal reviewed bundle/config change, preserving other configuration; do not set `retryPolicy` on `llm-retry` because its Config is empty and rejects it. Ordinary subscription Config updates remount the adapter: change policy while idle and verify whether a running request retained its already-resolved policy. This work makes no live policy-edit guarantee.

`@deepseek-ai/dsh-llm-retry` logs `llm/retry` before its cancellable wait and `llm/retry-started` before retry execution. It awaits `agent/request-error` inside the same step/turn, then returns `{ kind: 'retry' }`; the loop continues the failed request without re-admitting the user prompt or re-executing previous tools. Native turn cancellation and plugin disposal abort the wait and prevent a captured callback from retrying after disposal. The retry projection `llmRetry` is Host-only, stores retry counts/id only, and has no client `wire` value; this bundle uses the already-assembled keyed Chat node instead of scanning events.

**Recorded wait is not a durable restart scheduler.** The Host must keep running. Page reload/reconnect can redisplay a running Host wait, but quitting, crashing, or restarting DSH does not resume the old timer. On Host resume, the agent loop appends `interruptedTurnClosers` for an interrupted turn before constructing the Agent. A future restart-resume feature needs a separate explicit lifecycle/durable scheduler design and is out of scope.

## Source contract verified read-only

Exact installed APIs were inspected with Cordis Inspect and package documentation (no credentials/account data). Client inspection from this teammate timed out; the lead's successful live Slot query confirmed `conversation.chat.node` keyed `model-retry`, native priority 0, and standard Session/Chat hooks. This renderer registers priority -1000 in that same key and declares its own locale. Installed rc1 source confirms:

- Chat retry data: `@deepseek-ai/dsh-client-ui-chat/lib/client.js` lines 12138–12224.
- Native retry view/countdown: lines 6043–6100, 6308–6314. Native countdown anchored to mount time; this view anchors to durable event time.
- Keyed registration: lines 9307–9311; node key/locations: lines 9770–9781.
- `ctx.sessions.binding(id)`, `binding.session.cancel()`, `openState` and `ctx.connection.state/generation` were confirmed by live Service inspection and shipped source.
- `@deepseek-ai/dsh-llm-retry/lib/index.js` lines 68–80, 97–115, 125–193: delay cancellation, logging, finite attempt budget, cap, disposal.
- `@deepseek-ai/dsh-agent-loop/lib/index.js` lines 833–939: same-step retry; lines 1738–1745: interrupted-turn closure on resume.

## Tests and verification

Run `node --test test/*.test.mjs` with the bundled Node executable; no dependencies or build scripts are required. Tests use VM loading only to expose pure functions, not to imitate/render a GUI. Cases cover the 4h6m deadline, late mount/reload, zero boundary, malformed times, generic vs quota failures, missing reset hints, stale IDs/sequence, wrong/current turn, closed/latest steps, removed/loading/error Sessions, generation replacement/disconnection, localization and packaging. The lead owns installation and live Slot verification. Real quota exhaustion, visible rendering, keyboard interactions, dark/light display, and live stop after a four-hour wait remain unverified until exercised in the running GUI.

All artwork is original SVG created for this bundle. No app root, DOM outside the component, Host service, tools, approvals, profile files, or subscription credential files are modified.
