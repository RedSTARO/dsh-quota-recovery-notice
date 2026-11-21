window.__ModuleLoader__.load({
  id: '@local/quota-recovery-notice',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'quota-recovery-notice';
    const dictionaries = {
      en: {
        quotaWaiting: 'Waiting for quota recovery',
        quotaStarted: 'Quota recovery retry started',
        quotaCancelled: 'Quota recovery wait cancelled',
        retryWaiting: 'Waiting to retry the model request',
        retryStarted: 'Model request retried',
        retryCancelled: 'Model request retry cancelled',
        retryRecorded: 'Recorded model retry · not currently waiting',
        quotaRecorded: 'Recorded quota recovery retry · not currently waiting',
        reconnecting: 'Reconnecting · current wait is unconfirmed',
        due: 'Retry time reached · waiting for DSH status',
        countdown: 'Automatic retry in {duration}',
        attempts: 'Attempt {retry}/{maximum}',
        automatic: 'DSH will retry automatically, then continue this turn if the request succeeds. No new prompt is needed.',
        lifecycle: 'Keep DSH running. Reloading this page does not restart the wait; quitting or restarting DSH does not automatically resume it.',
        unknownReset: 'The provider gave no usable reset time; this is a scheduled backoff, not a confirmed quota reset.',
        providerReset: 'Based on the provider/pool retry hint; quota recovery is not guaranteed at this time.',
        waitLimit: 'The subscription quota wait ceiling is the subscription plugin\'s rateLimit.maxWaitMs (6 hours by default); this notice does not change it.',
        stop: 'Cancel wait and stop this turn',
        stopping: 'Stopping this turn…',
        stopRequested: 'Stop requested',
        stopMeaning: 'Same as the composer Stop button. Stops the current turn and preserves queued input; queued work may start another turn.',
        stale: 'This wait changed. No stop request was sent.',
        stopFailed: 'Could not stop this turn: {message}',
        details: 'Retry details',
        retryAt: 'Scheduled retry (local time)',
        delay: 'Scheduled delay',
        provider: 'Provider',
        failure: 'Failure',
        noTime: 'Time unavailable',
        seconds: '{seconds}s',
        minutes: '{minutes}m {seconds}s',
        hours: '{hours}h {minutes}m {seconds}s',
        milliseconds: '{milliseconds}ms',
        auth: 'The API key is invalid.',
        signedOut: 'Stopped because you signed out of DeepSeek.',
        signInRequired: 'Sign in to DeepSeek and check that the request route supports account authentication.',
        interrupted: 'The DSH process ended before this turn finished. The turn was closed on restart; unfinished tool outcomes may be unknown.',
        quota: 'The request quota is exhausted.'
      },
      zh: {
        quotaWaiting: '正在等待额度恢复',
        quotaStarted: '已开始额度恢复重试',
        quotaCancelled: '已取消额度恢复等待',
        retryWaiting: '正在等待重试模型请求',
        retryStarted: '已重试模型请求',
        retryCancelled: '已取消模型请求重试',
        retryRecorded: '历史模型重试记录 · 当前未在等待',
        quotaRecorded: '历史额度恢复重试记录 · 当前未在等待',
        reconnecting: '正在重新连接 · 尚未确认当前等待状态',
        due: '已到原定重试时间 · 等待 DSH 状态更新',
        countdown: '将在 {duration} 后自动重试',
        attempts: '第 {retry}/{maximum} 次重试',
        automatic: 'DSH 会自动重试，请求成功后继续本轮；无需重复发送提示。',
        lifecycle: '请保持 DSH 运行。刷新页面不会重新计时；退出或重启 DSH 后不会自动恢复本次等待。',
        unknownReset: '服务商未提供可用的恢复时间；这里显示的是退避重试计划，并非已确认的额度恢复时间。',
        providerReset: '时间来自服务商或池的重试提示，不保证届时额度一定恢复。',
        waitLimit: '订阅额度等待上限由订阅插件的 rateLimit.maxWaitMs 决定（默认 6 小时）；此提示不会改变它。',
        stop: '取消等待并停止本轮',
        stopping: '正在停止本轮…',
        stopRequested: '已请求停止',
        stopMeaning: '与输入框的停止按钮相同：停止当前轮并保留排队消息；排队任务仍可能启动下一轮。',
        stale: '此等待状态已变化，未发送停止请求。',
        stopFailed: '无法停止本轮：{message}',
        details: '重试详情',
        retryAt: '原定重试时间（本地时间）',
        delay: '计划等待时长',
        provider: '服务商',
        failure: '失败原因',
        noTime: '时间不可用',
        seconds: '{seconds} 秒',
        minutes: '{minutes} 分 {seconds} 秒',
        hours: '{hours} 小时 {minutes} 分 {seconds} 秒',
        milliseconds: '{milliseconds} 毫秒',
        auth: 'API 密钥无效。',
        signedOut: '已停止，因为你退出了 DeepSeek。',
        signInRequired: '请登录 DeepSeek，并确认当前请求路由支持账号认证。',
        interrupted: 'DSH 进程在本轮完成前结束；重启时本轮已关闭，未完成工具调用的结果可能未知。',
        quota: '请求额度已耗尽。'
      }
    };

    /** The deadline is a fact in the durable event, never the time this view mounts. */
    function retryDeadline(attempt) {
      if (!Number.isFinite(attempt?.time) || attempt.time < 0 ||
          !Number.isFinite(attempt.delayMs) || attempt.delayMs <= 0) return undefined;
      const result = attempt.time + attempt.delayMs;
      return Number.isFinite(result) && result <= 8_640_000_000_000_000 ? result : undefined;
    }
    function remainingSeconds(deadline, now) {
      return Number.isFinite(deadline) && Number.isFinite(now)
        ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
    }
    function durationParts(milliseconds) {
      const seconds = Number.isFinite(milliseconds) ? Math.max(0, Math.ceil(milliseconds / 1000)) : 0;
      return { hours: Math.floor(seconds / 3600), minutes: Math.floor(seconds / 60) % 60, seconds: seconds % 60 };
    }
    function formatDuration(milliseconds, t) {
      const parts = durationParts(milliseconds);
      return parts.hours > 0 ? t('hours', parts) : parts.minutes > 0
        ? t('minutes', parts) : t('seconds', { seconds: parts.seconds });
    }
    function isQuotaRetry(attempt) {
      return attempt?.failure?.code === 'RATE_LIMIT';
    }
    function usesProviderHint(attempt) {
      const hint = attempt?.failure?.providerRetryAfterMs;
      return Number.isFinite(hint) && hint > 0 && Number.isFinite(attempt?.delayMs) && Math.abs(hint - attempt.delayMs) < 1;
    }
    function sameRetry(left, right) {
      return left !== undefined && right !== undefined &&
        typeof left.retryId === 'string' && left.retryId !== '' && left.retryId === right.retryId &&
        left.retry === right.retry && left.seq === right.seq && left.turn === right.turn && left.step === right.step &&
        left.time === right.time && left.delayMs === right.delayMs;
    }
    /** Do not infer activity from an old scheduled event in a now-running different turn. */
    function isLiveScheduled(node, session, openTurn) {
      const attempt = node?.data?.current;
      const location = node?.location;
      if (node?.kind !== 'model-retry' || attempt?.retryState !== 'scheduled' ||
          session?.running !== true || session.removed === true || session.openState !== 'open' ||
          location?.kind !== 'step' || location.turn?.status !== 'open' || location.step?.status !== 'open' ||
          location.turn.turn !== attempt.turn || location.step.step !== attempt.step || openTurn !== attempt.turn) return false;
      const latestStep = location.turn.steps?.at(-1);
      return latestStep?.step === attempt.step && latestStep.status === 'open';
    }
    function canStopWait({ node, session, openTurn, connection, generation }, expected, expectedGeneration, now) {
      return connection === 'connected' && generation !== undefined && generation === expectedGeneration &&
        expected?.key === node?.key && sameRetry(expected?.attempt, node?.data?.current) &&
        isLiveScheduled(node, session, openTurn) && (retryDeadline(node.data.current) ?? -Infinity) > now;
    }
    function viewPhase(node, session, openTurn, connection, now) {
      const attempt = node?.data?.current;
      if (attempt?.retryState === 'cancelled') return 'cancelled';
      if (attempt?.retryState === 'started') return 'started';
      if (!isLiveScheduled(node, session, openTurn)) return 'recorded';
      if (connection !== 'connected') return 'unconfirmed';
      const deadline = retryDeadline(attempt);
      if (deadline === undefined) return 'recorded';
      return deadline > now ? 'waiting' : 'due';
    }
    function failureText(failure, t) {
      const key = { AUTH: 'auth', ACCOUNT_SIGNED_OUT: 'signedOut', ACCOUNT_SIGN_IN_REQUIRED: 'signInRequired',
        INTERRUPTED: 'interrupted', QUOTA: 'quota', ACCOUNT_QUOTA: 'quota' }[failure?.code];
      return key ? t(key) : typeof failure?.message === 'string' ? failure.message : String(failure?.code ?? '');
    }
    function localDate(deadline, t) {
      if (deadline === undefined) return t('noTime');
      return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' }).format(new Date(deadline));
    }

    const css = `
      .dsh-quota-retry{color:var(--dsw-alias-label-secondary);font-size:var(--dsh-content-font-size-secondary,13px);line-height:1.6;min-width:0}
      .dsh-quota-retry[data-quota]{border:.5px solid var(--dsw-alias-border-l1);border-radius:8px;padding:12px 14px}
      .dsh-quota-retry__heading{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px}
      .dsh-quota-retry__title{color:var(--dsw-alias-label-primary);font-weight:500}
      .dsh-quota-retry__countdown{font-variant-numeric:tabular-nums}
      .dsh-quota-retry__meta{color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere}
      .dsh-quota-retry p{margin:6px 0 0}
      .dsh-quota-retry__actions{margin-top:10px;display:flex;align-items:center;flex-wrap:wrap;gap:8px}
      .dsh-quota-retry button{font:inherit;color:var(--dsw-alias-label-primary);background:transparent;border:.5px solid var(--dsw-alias-border-l1);border-radius:6px;padding:4px 10px;cursor:pointer}
      .dsh-quota-retry button:hover:not(:disabled){background:var(--dsw-alias-background-layer-2)}
      .dsh-quota-retry button:focus-visible{outline:2px solid var(--dsw-alias-label-secondary);outline-offset:2px}
      .dsh-quota-retry button:disabled{opacity:.55;cursor:default}
      .dsh-quota-retry details{margin-top:6px}
      .dsh-quota-retry summary{cursor:pointer;color:var(--dsw-alias-label-secondary)}
      .dsh-quota-retry dl{margin:6px 0 0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px}
      .dsh-quota-retry dt{color:var(--dsw-alias-label-secondary)}
      .dsh-quota-retry dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
      .dsh-quota-retry__error{color:var(--dsw-alias-state-error-primary)}
      @media(max-width:480px){.dsh-quota-retry dl{grid-template-columns:1fr;gap:2px}.dsh-quota-retry dd{margin-bottom:5px}}
    `;

    function RetryView({ node, sessionId, useSession, useChat, useAccess, useQuotaConnection, useQuotaGeneration, recoveryRuntime, t }) {
      const session = useSession(value => value);
      const connection = useQuotaConnection(value => value);
      const generation = useQuotaGeneration(value => value);
      const currentNode = useChat(snapshot => snapshot.nodes.get(node.key));
      const openTurn = useChat(snapshot => snapshot.timeline.turnOrder.at(-1));
      const allowed = useAccess('session/cancel') === true;
      const attempt = node?.data?.current;
      const [now, setNow] = React.useState(Date.now);
      const [operation, setOperation] = React.useState({ key: '', status: '', error: '' });
      const mounted = React.useRef(false);
      const inFlight = React.useRef(false);
      const identity = `${sessionId}:${node.key}:${attempt?.seq}`;
      const activeOperation = operation.key === identity ? operation : { status: '', error: '' };
      const currentMatches = currentNode !== undefined && sameRetry(attempt, currentNode.data?.current);
      const phase = currentMatches ? viewPhase(currentNode, session, openTurn, connection, now) : 'recorded';
      const deadline = retryDeadline(attempt);
      const quota = isQuotaRetry(attempt);
      React.useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
      React.useEffect(() => {
        if (phase !== 'waiting') return;
        setNow(Date.now());
        const timer = window.setInterval(() => {
          const next = Date.now();
          setNow(next);
          if (remainingSeconds(deadline, next) === 0) window.clearInterval(timer);
        }, 1000);
        return () => window.clearInterval(timer);
      }, [phase, deadline]);
      if (attempt === undefined) return null;
      const waiting = currentMatches && phase === 'waiting';
      const expected = { key: node.key, attempt };
      const stopAllowed = quota && waiting && allowed && activeOperation.status === '' &&
        canStopWait({ node: currentNode, session, openTurn, connection, generation }, expected, generation, now);
      async function stop() {
        if (inFlight.current || !stopAllowed) return;
        inFlight.current = true;
        setOperation({ key: identity, status: 'sending', error: '' });
        try {
          const status = await recoveryRuntime.stop(expected, generation, allowed);
          if (mounted.current) setOperation({ key: identity, status: status === 'requested' ? 'requested' : '',
            error: status === 'requested' ? '' : t('stale') });
        } catch (error) {
          if (mounted.current) setOperation({ key: identity, status: '', error: t('stopFailed', { message: error instanceof Error ? error.message : String(error) }) });
        } finally { inFlight.current = false; }
      }
      const labelKey = activeOperation.status === 'sending' ? 'stopping' : activeOperation.status === 'requested' ? 'stopRequested' :
        phase === 'waiting' ? (quota ? 'quotaWaiting' : 'retryWaiting') :
        phase === 'started' ? (quota ? 'quotaStarted' : 'retryStarted') :
        phase === 'cancelled' ? (quota ? 'quotaCancelled' : 'retryCancelled') :
        phase === 'unconfirmed' ? 'reconnecting' : phase === 'due' ? 'due' : (quota ? 'quotaRecorded' : 'retryRecorded');
      const retryInfo = t('attempts', { retry: attempt.retry, maximum: attempt.mode === 'normal' ? attempt.maxRetries : '∞' });
      const at = localDate(deadline, t);
      return h('section', { className: 'dsh-quota-retry', 'data-quota': quota || undefined,
        'data-quota-recovery-phase': phase, 'data-quota-recovery-seq': attempt.seq },
        h('style', null, css),
        h('div', { className: 'dsh-quota-retry__heading' },
          h('span', { className: 'dsh-quota-retry__title', role: 'status' }, t(labelKey)),
          waiting && h('span', { className: 'dsh-quota-retry__countdown', 'aria-live': 'off' },
            t('countdown', { duration: formatDuration(Math.max(0, deadline - now), t) }))),
        h('div', { className: 'dsh-quota-retry__meta' }, retryInfo),
        quota && h('div', { className: 'dsh-quota-retry__meta' }, `${t('retryAt')}: ${at}`),
        quota && waiting && activeOperation.status === '' && h(React.Fragment, null,
          h('p', null, t('automatic')),
          h('p', { className: 'dsh-quota-retry__meta' }, t('lifecycle')),
          h('p', { className: 'dsh-quota-retry__meta' }, t('waitLimit')),
          h('p', { className: 'dsh-quota-retry__meta' }, t(usesProviderHint(attempt) ? 'providerReset' : 'unknownReset'))),
        quota && (waiting || activeOperation.status !== '') && allowed && h('div', { className: 'dsh-quota-retry__actions' },
          h('button', { type: 'button', disabled: !stopAllowed, onClick: stop, title: t('stopMeaning') },
            t(activeOperation.status === 'sending' ? 'stopping' : activeOperation.status === 'requested' ? 'stopRequested' : 'stop'))),
        activeOperation.error && h('p', { className: 'dsh-quota-retry__error', role: 'alert' }, activeOperation.error),
        h('details', null, h('summary', null, t('details')),
          h('dl', null,
            h('dt', null, t('retryAt')), h('dd', null, at),
            h('dt', null, t('delay')), h('dd', null, t('milliseconds', { milliseconds: Math.round(attempt.delayMs) })),
            h('dt', null, t('provider')), h('dd', null, attempt.provider),
            h('dt', null, t('failure')), h('dd', null, failureText(attempt.failure, t)))));
    }

    function runtimeFor(ctx, sessionId, lifetime) {
      const binding = ctx.sessions.binding(sessionId);
      const conversation = binding === undefined ? undefined : ctx.uiConversation.binding(binding);
      const target = conversation?.target('chat');
      return {
        async stop(expected, expectedGeneration, allowed) {
          if (!lifetime.active || !allowed || binding === undefined || ctx.sessions.binding(sessionId) !== binding) return 'stale';
          const node = target?.getSnapshot()?.nodes.get(expected.key);
          const state = { node, session: binding.session.getSnapshot(), openTurn: conversation.openTurn.getSnapshot(),
            connection: ctx.connection.state.getSnapshot(), generation: ctx.connection.generation.getSnapshot() };
          if (!canStopWait(state, expected, expectedGeneration, Date.now())) return 'stale';
          // No await occurs between the last local check and native dispatch. Host authorization still decides.
          // Native cancel has no retry-id CAS; this intentionally means "stop this turn", not exact-wait-only cancel.
          const result = await binding.session.cancel();
          if (!result.ok) throw result.error;
          return 'requested';
        }
      };
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiConversation', 'connection'],
      apply(ctx) {
        const lifetime = { active: true };
        ctx.effect(() => () => { lifetime.active = false; }, 'quota recovery notice: lifetime');
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'quota recovery notice: dictionaries');
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
          name: 'conversation.chat.node', key: 'model-retry', priority: -1000, locale: NS,
          inject: sessionId => ({
            hooks: { quotaConnection: ctx.connection.state, quotaGeneration: ctx.connection.generation },
            recoveryRuntime: runtimeFor(ctx, sessionId, lifetime)
          })
        }, RetryView));
      },
      // Pure helpers are exported for deterministic Node tests; not model tools or Host Services.
      retryDeadline, remainingSeconds, durationParts, formatDuration, isQuotaRetry, usesProviderHint,
      sameRetry, isLiveScheduled, canStopWait, viewPhase, runtimeFor, dictionaries
    };
  }
});
