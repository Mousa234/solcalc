import {
  calcFutures,
  calcMarginFreeUp,
  calcMemeLadder,
  calcTakeInitial,
  calcTaxSummary,
  liquidationPrice,
  tradesToCsv,
  type TaxTrade,
} from '../src/lib/calc.ts'

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message)
}

function close(actual: number, expected: number, eps = 1e-8): void {
  assert(
    Math.abs(actual - expected) <= eps,
    `Expected ${expected}, got ${actual}`,
  )
}

const longLiq = liquidationPrice('long', 100, 10, 0.005)
const shortLiq = liquidationPrice('short', 100, 10, 0.005)
close(longLiq, 90.5)
close(shortLiq, 109.5)

const long = calcFutures({
  side: 'long',
  entry: 100,
  margin: 100,
  leverage: 10,
  exit: 110,
  stopLoss: 95,
  feeRate: 0.0005,
  mmr: 0.005,
})
assert(long, 'long futures result')
close(long!.positionSize, 1000)
close(long!.liquidation, 90.5)
close(long!.grossPnl, 100)
close(long!.entryFee, 0.5)
close(long!.exitFee, 0.55)
close(long!.totalFees, 1.05)
close(long!.netPnl, 98.95)
close(long!.roePct, 98.95)
close(long!.breakEven, (100 * 1.0005) / 0.9995)
close(long!.riskReward!, 2)

const short = calcFutures({
  side: 'short',
  entry: 100,
  margin: 100,
  leverage: 10,
  exit: 90,
  stopLoss: 105,
  feeRate: 0.0005,
  mmr: 0.005,
})
assert(short, 'short futures result')
close(short!.liquidation, 109.5)
close(short!.grossPnl, 100)
close(short!.exitFee, 0.45)
close(short!.netPnl, 99.05)
close(short!.breakEven, (100 * 0.9995) / 1.0005)
close(short!.riskReward!, 2)
assert(short!.beyondLiquidation === false, 'short default not liquidated')

const shortPastLiq = calcFutures({
  side: 'short',
  entry: 150,
  margin: 100,
  leverage: 10,
  exit: 180,
  stopLoss: 138,
  feeRate: 0.0005,
  mmr: 0.005,
})
assert(shortPastLiq?.beyondLiquidation, 'short exit past liquidation')
close(shortPastLiq!.isolatedNetPnl, -100)
assert(shortPastLiq!.riskReward == null, 'wrong-side short RR is hidden')

const free = calcMarginFreeUp({
  side: 'long',
  entry: 100,
  mark: 110,
  margin: 100,
  leverage: 10,
  newLeverage: 20,
  mmr: 0.005,
})
assert(free?.inProfit, 'free-up in profit')
close(free!.notional, 1000)
close(free!.newMargin, 50)
close(free!.freedMargin, 50)
close(free!.currentLiq, 90.5)
close(free!.newLiq, 95.5)
assert(free!.liqCloserToEntry, 'liq closer after raising leverage')

const ladder = calcMemeLadder({
  entry: 0.01,
  positionUsd: 100,
  buyFeeRate: 0.01,
  sellFeeRate: 0.01,
})
assert(ladder, 'ladder')
close(ladder!.totalCost, 101)
const two = ladder!.rungs.find((rung) => rung.multiplier === 2)!
const five = ladder!.rungs.find((rung) => rung.multiplier === 5)!
const ten = ladder!.rungs.find((rung) => rung.multiplier === 10)!
close(two.grossValue, 200)
close(two.netProceeds, 198)
close(two.netProfit, 97)
close(two.roiPct, (97 / 101) * 100)
close(five.grossValue, 500)
close(five.netProfit, 500 * 0.99 - 101)
close(ten.grossValue, 1000)
close(ten.netProfit, 1000 * 0.99 - 101)

const initial = calcTakeInitial({
  positionUsd: 100,
  buyFeeRate: 0.01,
  sellFeeRate: 0.01,
  multiplier: 2,
})
assert(initial, 'take initial')
close(initial!.fullExitBreakEvenMultiplier, 1.01 / 0.99)
close(initial!.sellFraction!, 101 / (100 * 2 * 0.99))
close(initial!.moonbagFraction!, 1 - 101 / (100 * 2 * 0.99))

const trades: TaxTrade[] = [
  {
    id: '1',
    asset: 'BONK',
    type: 'memecoin',
    costBasis: 200,
    proceeds: 850,
    fees: 12,
    hold: 'short',
  },
  {
    id: '2',
    asset: 'SOL',
    type: 'spot',
    costBasis: 1500,
    proceeds: 2100,
    fees: 8,
    hold: 'long',
  },
]
const tax = calcTaxSummary(trades, 24, 15)
close(tax.totalRealized, 1230)
close(tax.deductibleFees, 20)
close(tax.taxReserve, 638 * 0.24 + 592 * 0.15)
close(tax.netAfterTax, 1230 - (638 * 0.24 + 592 * 0.15))

const csv = tradesToCsv(trades)
assert(csv.startsWith('id,asset,type,cost_basis,proceeds,fees,hold,realized_pnl,example'), 'csv header')
assert(csv.includes('BONK,memecoin,200.00,850.00,12.00,short,638.00'), 'csv bonk row')
assert(csv.includes('SOL,spot,1500.00,2100.00,8.00,long,592.00'), 'csv sol row')

console.log('All SolCalc calculation checks passed.')
