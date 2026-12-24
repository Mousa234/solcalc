import type { HoldTerm, TaxTrade, TradeType } from './calc'

const PREFIX = 'solcalc.'

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Quota or private-mode failures stay local and silent.
  }
}

export const EXAMPLE_TRADES: TaxTrade[] = [
  {
    id: 'example-bonk',
    asset: 'BONK',
    type: 'memecoin',
    costBasis: 200,
    proceeds: 850,
    fees: 12,
    hold: 'short',
    isExample: true,
  },
  {
    id: 'example-sol',
    asset: 'SOL',
    type: 'spot',
    costBasis: 1500,
    proceeds: 2100,
    fees: 8,
    hold: 'long',
    isExample: true,
  },
]

export type TaxState = {
  trades: TaxTrade[]
  shortRate: number
  longRate: number
  seeded: boolean
}

export function loadTaxState(): TaxState {
  const stored = loadJson<TaxState | null>('tax', null)
  if (!stored) {
    return {
      trades: EXAMPLE_TRADES,
      shortRate: 24,
      longRate: 15,
      seeded: true,
    }
  }
  return {
    trades: Array.isArray(stored.trades) ? stored.trades : EXAMPLE_TRADES,
    shortRate: Number.isFinite(stored.shortRate) ? stored.shortRate : 24,
    longRate: Number.isFinite(stored.longRate) ? stored.longRate : 15,
    seeded: Boolean(stored.seeded),
  }
}

export function saveTaxState(state: TaxState): void {
  saveJson('tax', state)
}

export function newTradeId(): string {
  return `t-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function isTradeType(value: string): value is TradeType {
  return value === 'spot' || value === 'memecoin' || value === 'futures'
}

export function isHoldTerm(value: string): value is HoldTerm {
  return value === 'short' || value === 'long'
}
