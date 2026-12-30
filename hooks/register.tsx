// Modified version of desktop-statusline 0.1.1 by George Liu (MIT): meters only, drawn under the
// message box, with a usage pace note and a context warning.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Limit, Snapshot } from '../types'

const snapshot = atom({ plugin: 'low-pro-usage-meter', key: 'snap' } as const, null)
const warned = atom({ plugin: 'low-pro-usage-meter', key: 'warned' } as const, [])
const contextWarned = atom({ plugin: 'low-pro-usage-meter', key: 'contextWarned' } as const, false)
// True once the app has asked for the line under the message box; until then the meters
// draw above the box, so an app that never asks still shows them.
const isBelow = atom({ plugin: 'low-pro-usage-meter', key: 'isBelow' } as const, false)

const REFRESH_MS = 60_000
const WARN_AT = [95, 80]
const CONTEXT_WARN_AT = 80
const LABELS: Record<string, string> = { five_hour: '5-hour', seven_day: 'Weekly' }
const HOUR_MS = 3_600_000
const WINDOW_MS: Record<string, number> = { five_hour: 5 * HOUR_MS, seven_day: 7 * 24 * HOUR_MS }
// A pace read too early in a window, or off very little use, swings wildly.
const PACE_MIN_ELAPSED = 0.1
const PACE_MIN_PERCENT = 20
// Ten squares, 10% each: white once used (amber, then red near a limit), blue until then.
const BAR_DASHES = 10
// No spaces between them, so all the meters fit on the one line.
const dashes = (n: number) => '■'.repeat(n)
const label = (kind: string) => LABELS[kind] ?? kind.replace(/_/g, ' ')
const tone = (percent: number) => (percent >= 95 ? 'error' : percent >= 80 ? 'warning' : undefined)

const fillColor = (percent: number) => (percent >= 95 ? '#e5484d' : percent >= 80 ? '#e0a030' : '#ffffff')
const UNUSED_COLOR = '#2f7de1'

// Dashes to color in: any use shows at least one, and only a full limit fills the bar.
const filledDashes = (percent: number) => {
  if (percent <= 0) return 0
  if (percent >= 100) return BAR_DASHES
  return Math.min(BAR_DASHES - 1, Math.max(1, Math.round((percent / 100) * BAR_DASHES)))
}
const span = (ms: number) => {
  const minutes = Math.max(0, Math.round(ms / 60_000))
  if (minutes < 60) return `${minutes}m`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
  return `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h`
}

const until = (iso: string, now: number) => span(Date.parse(iso) - now)

// The figures come from the last response, so once the reset time passes they are out of date.
const hasReset = (limit: Limit, now: number) => limit.resetsAt !== null && Date.parse(limit.resetsAt) <= now

// Time left until the limit fills at the window's average rate so far, or null when it
// resets first (or there is too little to judge by).
const fullIn = (limit: Limit, now: number) => {
  const windowMs = WINDOW_MS[limit.kind]
  if (windowMs === undefined || limit.resetsAt === null) return null

  const leftMs = Date.parse(limit.resetsAt) - now
  const elapsedMs = windowMs - leftMs
  if (limit.percent < PACE_MIN_PERCENT || limit.percent >= 100) return null
  if (leftMs <= 0 || elapsedMs < windowMs * PACE_MIN_ELAPSED) return null

  const fullMs = ((100 - limit.percent) / limit.percent) * elapsedMs
  return fullMs < leftMs ? fullMs : null
}

const isOnDesktop = async ($: EngineInterface) => (await $.session.surfaces()).includes('desktop')

const warn = async ($: EngineInterface, limits: Limit[], now: number) => {
  const seen = await read($, warned)
  const due: { key: string; text: string }[] = []

  for (const limit of limits) {
    const threshold = WARN_AT.find(t => limit.percent >= t)
    const key = `${limit.kind}@${threshold}@${limit.resetsAt}`
    if (threshold === undefined || hasReset(limit, now) || seen.includes(key)) continue

    const resets = limit.resetsAt ? ` · resets in ${until(limit.resetsAt, now)}` : ''
    due.push({ key, text: `${label(limit.kind)} usage limit at ${limit.percent}%${resets}` })
  }
  if (due.length === 0) return

  // Refreshes can overlap: only the one whose write records a key shows its toast. `update`
  // runs this again when another write got in first, so `fresh` is worked out from scratch.
  let fresh = due
  await update($, warned, s => {
    fresh = due.filter(d => !s.includes(d.key))
    return [...s, ...fresh.map(d => d.key)].slice(-50)
  })
  for (const { text } of fresh) $.ui.toast(text, { timeoutMs: 8000 })
}

// Once per fill: a compaction that brings the context back down arms it again.
const warnContext = async ($: EngineInterface, percent: number | null) => {
  if (percent === null) return
  const isHigh = percent >= CONTEXT_WARN_AT
  if (isHigh === (await read($, contextWarned))) return

  let isChanged = false
  await update($, contextWarned, was => {
    isChanged = was !== isHigh
    return isHigh
  })
  if (isHigh && isChanged) {
    $.ui.toast(`Context is ${percent}% full. Good time to wrap up or start a new session.`, { timeoutMs: 8000 })
  }
}

const refresh = async ($: EngineInterface) => {
  if (!(await isOnDesktop($))) return

  const [usage, now] = await Promise.all([$.session.usage(), $.clock.now()])
  const limits = usage.rateLimits.map(r => ({
    kind: r.kind,
    percent: r.percentUsed,
    resetsAt: r.resetsAt ?? null,
  }))

  const snap: Snapshot = {
    at: now,
    contextPercent: usage.context.percent ?? null,
    contextTokens: usage.context.tokens ?? null,
    contextWindow: usage.context.window,
    limits,
  }

  await update($, snapshot, () => snap)
  await warn($, limits, now)
  await warnContext($, snap.contextPercent)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await refresh($)
    $.clock.every(REFRESH_MS, () => void refresh($))

    return started
  })

  on('session.attach', { surface: 'desktop' }, async ($, e, next) => {
    const attached = await next(e)
    await refresh($)

    return attached
  })

  on('session.measure', async ($, e, next) => {
    const measured = await next(e)
    await refresh($)

    return measured
  })

  on('turn.complete', async ($, e, next) => {
    const completed = await next(e)
    await refresh($)

    return completed
  })

  // The app flattens the line under the message box to one row of styled text: images are
  // dropped, and so are layout and gaps. So each meter is nested Text with its own spaces,
  // and the bar is a run of squares, the used ones white, the rest blue.
  const meters = (ui: any, snap: Snapshot) => {
    const { Text } = ui

    const waiting = (name: string, words: string) => (
      <Text>
        <Text bold>{name}</Text>
        <Text dimColor>{` ${words}`}</Text>
      </Text>
    )

    const meter = (name: string, percent: number, detail: string, note: string | null) => {
      const filled = filledDashes(percent)
      return (
        <Text>
          <Text bold>{`${name} `}</Text>
          {filled > 0 && <Text color={fillColor(percent)}>{dashes(filled)}</Text>}
          {filled < BAR_DASHES && <Text color={UNUSED_COLOR}>{dashes(BAR_DASHES - filled)}</Text>}
          <Text color={tone(percent)}>{` ${percent}%`}</Text>
          {note !== null ? <Text color="warning">{` ${note}`}</Text> : detail !== '' && <Text dimColor>{` ${detail}`}</Text>}
        </Text>
      )
    }

    const parts = [
      snap.contextPercent === null
        ? waiting('Context', 'waiting for first response')
        : meter('Context', snap.contextPercent, '', null),
      ...snap.limits.map(l => {
        if (hasReset(l, snap.at)) return waiting(label(l.kind), 'reset, waiting for update')

        // On pace to run out before the reset, that is the time that matters: show it instead.
        const full = fullIn(l, snap.at)
        return meter(
          label(l.kind),
          l.percent,
          l.resetsAt ? `${until(l.resetsAt, snap.at)} left` : '',
          full === null ? null : `full in ${span(full)}`,
        )
      }),
    ]

    return <Text>{parts.flatMap((part, i) => (i === 0 ? [part] : [<Text dimColor>{' | '}</Text>, part]))}</Text>
  }
  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)

    const [snap, below] = [await read($, snapshot), await read($, isBelow)]
    // A drawing cannot write state, so the note that this line exists follows right after.
    if (!below) $.clock.after(0, () => void update($, isBelow, () => true))
    if (snap === null) return next(e)

    const ui = $.ui.resolve(e)
    const { Box } = ui
    return (
      <Box flexDirection="column">
        {await next(e)}
        {meters(ui, snap)}
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.hasSurvey || (await read($, isBelow))) return next(e)

    const snap = await read($, snapshot)
    return snap === null ? next(e) : meters($.ui.resolve(e), snap)
  })
}
