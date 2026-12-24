export type Side = 'long' | 'short'
export type HoldTerm = 'short' | 'long'
export type TradeType = 'spot' | 'memecoin' | 'futures'

export const DEFAULT_MMR = 0.005
export const TP_MULTIPLIERS = [1.5, 2, 3, 5, 10, 25, 50] as const

export function isFiniteNumber(value: number): boolean {
  return Number.isFinite(value)
}

export function positionSizeUsd(margin: number, leverage: number): number {
  return margin * leverage
}

export function liquidationPrice(
  side: Side,
  entry: number,
  leverage: number,
  mmr = DEFAULT_MMR,
): number {
  if (!(entry > 0) || !(leverage >= 1)) return Number.NaN
  if (side === 'long') {
    return Math.max(0, entry * (1 - 1 / leverage + mmr))
  }
  return entry * (1 + 1 / leverage - mmr)
}

export function roundTripBreakEven(
  side: Side,
  entry: number,
  feeRate: number,
): number {
  if (!(entry > 0) || feeRate < 0 || feeRate >= 1) return Number.NaN
  if (side === 'long') return (entry * (1 + feeRate)) / (1 - feeRate)
  return (entry * (1 - feeRate)) / (1 + feeRate)
}

export type FuturesResult = {
  positionSize: number
  quantity: number
  liquidation: number
  entryFee: number
  exitFee: number
  totalFees: number
  grossPnl: number
  netPnl: number
  roePct: number
  breakEven: number
  riskReward: number | null
  slNetPnl: number | null
  beyondLiquidation: boolean
  isolatedNetPnl: number
  isolatedRoePct: number
}

export function calcFutures(input: {
  side: Side
  entry: number
  margin: number
  leverage: number
  exit: number
  stopLoss?: number | null
  feeRate: number
  mmr?: number
}): FuturesResult | null {
  const { side, entry, margin, leverage, exit, feeRate } = input
  const mmr = input.mmr ?? DEFAULT_MMR
  if (
    !(entry > 0) ||
    !(margin > 0) ||
    !(leverage >= 1) ||
    !(exit > 0) ||
    feeRate < 0 ||
    feeRate >= 1
  ) {
    return null
  }

  const positionSize = positionSizeUsd(margin, leverage)
  const quantity = positionSize / entry
  const liquidation = liquidationPrice(side, entry, leverage, mmr)
  const entryFee = positionSize * feeRate
  const exitFee = quantity * exit * feeRate
  const totalFees = entryFee + exitFee
  const grossPnl = side === 'long' ? (exit - entry) * quantity : (entry - exit) * quantity
  const netPnl = grossPnl - totalFees
  const roePct = (netPnl / margin) * 100
  const breakEven = roundTripBreakEven(side, entry, feeRate)

  let riskReward: number | null = null
  let slNetPnl: number | null = null
  const sl = input.stopLoss
  if (sl != null && sl > 0) {
    const rewardOk = side === 'long' ? exit > entry : exit < entry
    const riskOk = side === 'long' ? sl < entry : sl > entry
    const reward = Math.abs(exit - entry)
    const risk = Math.abs(entry - sl)
    riskReward = rewardOk && riskOk && risk > 0 ? reward / risk : null
    const slExitFee = quantity * sl * feeRate
    const slGross = side === 'long' ? (sl - entry) * quantity : (entry - sl) * quantity
    slNetPnl = slGross - entryFee - slExitFee
  }

  const beyondLiquidation =
    side === 'long' ? exit <= liquidation : exit >= liquidation
  const isolatedNetPnl = beyondLiquidation ? -margin : netPnl
  const isolatedRoePct = (isolatedNetPnl / margin) * 100

  return {
    positionSize,
    quantity,
    liquidation,
    entryFee,
    exitFee,
    totalFees,
    grossPnl,
    netPnl,
    roePct,
    breakEven,
    riskReward,
    slNetPnl,
    beyondLiquidation,
    isolatedNetPnl,
    isolatedRoePct,
  }
}

export type MarginFreeUpResult = {
  inProfit: boolean
  notional: number
  newMargin: number
  freedMargin: number
  currentLiq: number
  newLiq: number
  liqDelta: number
  liqCloserToEntry: boolean
}

export function calcMarginFreeUp(input: {
  side: Side
  entry: number
  mark: number
  margin: number
  leverage: number
  newLeverage: number
  mmr?: number
}): MarginFreeUpResult | null {
  const { side, entry, mark, margin, leverage, newLeverage } = input
  const mmr = input.mmr ?? DEFAULT_MMR
  if (!(entry > 0) || !(mark > 0) || !(margin > 0) || !(leverage >= 1) || !(newLeverage >= 1)) {
    return null
  }

  const inProfit = side === 'long' ? mark > entry : mark < entry
  const notional = positionSizeUsd(margin, leverage)
  const newMargin = notional / newLeverage
  const freedMargin = margin - newMargin
  const currentLiq = liquidationPrice(side, entry, leverage, mmr)
  const newLiq = liquidationPrice(side, entry, newLeverage, mmr)
  const liqDelta = newLiq - currentLiq
  const liqCloserToEntry =
    side === 'long' ? newLiq > currentLiq : newLiq < currentLiq

  return {
    inProfit,
    notional,
    newMargin,
    freedMargin,
    currentLiq,
    newLiq,
    liqDelta,
    liqCloserToEntry,
  }
}

export function memePositionUsd(
  size: number,
  unit: 'usd' | 'sol',
  solPrice: number,
): number {
  if (!(size > 0)) return Number.NaN
  if (unit === 'usd') return size
  if (!(solPrice > 0)) return Number.NaN
  return size * solPrice
}

export type LadderRung = {
  multiplier: number
  target: number
  grossValue: number
  netProceeds: number
  netProfit: number
  roiPct: number
}

export function calcMemeLadder(input: {
  entry: number
  positionUsd: number
  buyFeeRate: number
  sellFeeRate: number
  multipliers?: readonly number[]
}): { totalCost: number; rungs: LadderRung[] } | null {
  const { entry, positionUsd, buyFeeRate, sellFeeRate } = input
  if (
    !(entry > 0) ||
    !(positionUsd > 0) ||
    buyFeeRate < 0 ||
    sellFeeRate < 0 ||
    sellFeeRate >= 1
  ) {
    return null
  }

  const totalCost = positionUsd * (1 + buyFeeRate)
  const multipliers = input.multipliers ?? TP_MULTIPLIERS
  const rungs = multipliers.map((multiplier) => {
    const grossValue = positionUsd * multiplier
    const netProceeds = grossValue * (1 - sellFeeRate)
    const netProfit = netProceeds - totalCost
    return {
      multiplier,
      target: entry * multiplier,
      grossValue,
      netProceeds,
      netProfit,
      roiPct: (netProfit / totalCost) * 100,
    }
  })

  return { totalCost, rungs }
}

export type TakeInitialResult = {
  fullExitBreakEvenMultiplier: number
  sellFraction: number | null
  moonbagFraction: number | null
  canRecover: boolean
}

export function calcTakeInitial(input: {
  positionUsd: number
  buyFeeRate: number
  sellFeeRate: number
  multiplier: number
}): TakeInitialResult | null {
  const { positionUsd, buyFeeRate, sellFeeRate, multiplier } = input
  if (
    !(positionUsd > 0) ||
    buyFeeRate < 0 ||
    sellFeeRate < 0 ||
    sellFeeRate >= 1 ||
    !(multiplier > 0)
  ) {
    return null
  }

  const totalCost = positionUsd * (1 + buyFeeRate)
  const fullExitBreakEvenMultiplier = totalCost / (positionUsd * (1 - sellFeeRate))
  const recoverable = positionUsd * multiplier * (1 - sellFeeRate)
  const canRecover = recoverable + 1e-12 >= totalCost
  const sellFraction = canRecover ? totalCost / recoverable : null
  const moonbagFraction = sellFraction == null ? null : Math.max(0, 1 - sellFraction)

  return {
    fullExitBreakEvenMultiplier,
    sellFraction,
    moonbagFraction,
    canRecover,
  }
}

export type TaxTrade = {
  id: string
  asset: string
  type: TradeType
  costBasis: number
  proceeds: number
  fees: number
  hold: HoldTerm
  isExample?: boolean
}

export function tradePnl(trade: TaxTrade): number {
  return trade.proceeds - trade.costBasis - trade.fees
}

export type TaxSummary = {
  totalRealized: number
  deductibleFees: number
  shortTermNet: number
  longTermNet: number
  taxableShort: number
  taxableLong: number
  taxReserve: number
  netAfterTax: number
}

export function calcTaxSummary(
  trades: TaxTrade[],
  shortRatePct: number,
  longRatePct: number,
): TaxSummary {
  let totalRealized = 0
  let deductibleFees = 0
  let shortTermNet = 0
  let longTermNet = 0

  for (const trade of trades) {
    const pnl = tradePnl(trade)
    totalRealized += pnl
    deductibleFees += trade.fees
    if (trade.hold === 'short') shortTermNet += pnl
    else longTermNet += pnl
  }

  let taxableShort = Math.max(0, shortTermNet)
  let taxableLong = Math.max(0, longTermNet)

  if (shortTermNet < 0 && longTermNet > 0) {
    taxableLong = Math.max(0, longTermNet + shortTermNet)
    taxableShort = 0
  } else if (longTermNet < 0 && shortTermNet > 0) {
    taxableShort = Math.max(0, shortTermNet + longTermNet)
    taxableLong = 0
  } else if (shortTermNet < 0 && longTermNet < 0) {
    taxableShort = 0
    taxableLong = 0
  }

  const taxReserve =
    taxableShort * (shortRatePct / 100) + taxableLong * (longRatePct / 100)

  return {
    totalRealized,
    deductibleFees,
    shortTermNet,
    longTermNet,
    taxableShort,
    taxableLong,
    taxReserve,
    netAfterTax: totalRealized - taxReserve,
  }
}

export function tradesToCsv(trades: TaxTrade[]): string {
  const header = [
    'id',
    'asset',
    'type',
    'cost_basis',
    'proceeds',
    'fees',
    'hold',
    'realized_pnl',
    'example',
  ]
  const escape = (value: string) => {
    if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
    return value
  }
  const rows = trades.map((trade) =>
    [
      trade.id,
      trade.asset,
      trade.type,
      trade.costBasis.toFixed(2),
      trade.proceeds.toFixed(2),
      trade.fees.toFixed(2),
      trade.hold,
      tradePnl(trade).toFixed(2),
      trade.isExample ? 'yes' : 'no',
    ]
      .map((cell) => escape(String(cell)))
      .join(','),
  )
  return [header.join(','), ...rows].join('\n')
}
