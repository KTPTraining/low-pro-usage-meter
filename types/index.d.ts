export type Limit = { kind: string; percent: number; resetsAt: string | null }

export type Snapshot = {
  at: number
  contextPercent: number | null
  contextTokens: number | null
  contextWindow: number
  limits: Limit[]
}

declare module 'claude-code' {
  interface PluginState {
    'low-pro-usage-meter': {
      snap: Snapshot | null
      warned: string[]
      contextWarned: boolean
      isBelow: boolean
    }
  }
}
