import { useEffect, useMemo, useState } from 'react'
import { Field, Segmented, Stat, TextInput } from '../components/ui'
import type { Copy } from '../i18n'
import {
  calcTaxSummary,
  tradePnl,
  tradesToCsv,
  type HoldTerm,
  type TaxTrade,
  type TradeType,
} from '../lib/calc'
import { fmtUsd, parseNum, pnlClass } from '../lib/format'
import {
  isHoldTerm,
  isTradeType,
  loadTaxState,
  newTradeId,
  saveTaxState,
} from '../lib/storage'

export function TaxTab({ t }: { t: Copy }) {
  const initial = loadTaxState()
  const [trades, setTrades] = useState<TaxTrade[]>(initial.trades)
  const [shortRate, setShortRate] = useState(initial.shortRate)
  const [longRate, setLongRate] = useState(initial.longRate)
  const [asset, setAsset] = useState('')
  const [type, setType] = useState<TradeType>('spot')
  const [costBasis, setCostBasis] = useState('')
  const [proceeds, setProceeds] = useState('')
  const [fees, setFees] = useState('')
  const [hold, setHold] = useState<HoldTerm>('short')

  useEffect(() => {
    saveTaxState({ trades, shortRate, longRate, seeded: true })
  }, [trades, shortRate, longRate])

  const summary = useMemo(
    () => calcTaxSummary(trades, shortRate, longRate),
    [trades, shortRate, longRate],
  )

  const addTrade = () => {
    const cost = parseNum(costBasis)
    const sold = parseNum(proceeds)
    const fee = fees.trim() ? parseNum(fees) : 0
    if (!asset.trim() || !(cost >= 0) || !(sold >= 0) || !(fee >= 0)) return
    const trade: TaxTrade = {
      id: newTradeId(),
      asset: asset.trim().toUpperCase(),
      type,
      costBasis: cost,
      proceeds: sold,
      fees: fee,
      hold,
    }
    setTrades((current) => [trade, ...current])
    setAsset('')
    setCostBasis('')
    setProceeds('')
    setFees('')
  }

  const exportCsv = () => {
    const blob = new Blob([tradesToCsv(trades)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'solcalc-tax-log.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-3">
      <section className="card space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Stat
            label={t.totalRealized}
            value={fmtUsd(summary.totalRealized)}
            tone={pnlClass(summary.totalRealized)}
          />
          <Stat label={t.deductibleFees} value={fmtUsd(summary.deductibleFees)} />
          <Stat
            label={t.taxReserve}
            value={fmtUsd(summary.taxReserve)}
            tone="text-amber-300"
          />
          <Stat
            label={t.netAfterTax}
            value={fmtUsd(summary.netAfterTax)}
            tone={pnlClass(summary.netAfterTax)}
          />
        </div>
        <Field label={`${t.shortRate} · ${shortRate}%`}>
          <input
            className="range"
            type="range"
            min={0}
            max={50}
            value={shortRate}
            onChange={(event) => setShortRate(Number(event.target.value))}
          />
        </Field>
        <Field label={`${t.longRate} · ${longRate}%`}>
          <input
            className="range"
            type="range"
            min={0}
            max={50}
            value={longRate}
            onChange={(event) => setLongRate(Number(event.target.value))}
          />
        </Field>
        <button
          type="button"
          className="chip active w-full"
          onClick={exportCsv}
        >
          {t.exportCsv}
        </button>
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-bold text-slate-200">{t.addTrade}</h2>
        <Field label={t.asset}>
          <input
            className="field-input"
            value={asset}
            onChange={(event) => setAsset(event.target.value)}
          />
        </Field>
        <Segmented
          value={type}
          onChange={(next) => {
            if (isTradeType(next)) setType(next)
          }}
          columns={3}
          options={[
            { id: 'spot', label: t.spot },
            { id: 'memecoin', label: t.memecoin },
            { id: 'futures', label: t.futuresType },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.costBasis}>
            <TextInput value={costBasis} onChange={setCostBasis} />
          </Field>
          <Field label={t.proceeds}>
            <TextInput value={proceeds} onChange={setProceeds} />
          </Field>
        </div>
        <Field label={t.feesGas}>
          <TextInput value={fees} onChange={setFees} />
        </Field>
        <Segmented
          value={hold}
          onChange={(next) => {
            if (isHoldTerm(next)) setHold(next)
          }}
          options={[
            { id: 'short', label: t.shortTerm },
            { id: 'long', label: t.longTerm },
          ]}
        />
        <button type="button" className="chip active w-full" onClick={addTrade}>
          {t.addTrade}
        </button>
      </section>

      <section className="card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-200">{t.tax}</h2>
          {trades.some((trade) => trade.isExample) ? (
            <button
              type="button"
              className="text-xs font-bold text-slate-300"
              onClick={() =>
                setTrades((current) => current.filter((trade) => !trade.isExample))
              }
            >
              {t.clearExamples}
            </button>
          ) : null}
        </div>
        {trades.length === 0 ? (
          <p className="text-sm text-slate-400">{t.noTrades}</p>
        ) : (
          <div className="space-y-2">
            {trades.map((trade) => {
              const pnl = tradePnl(trade)
              return (
                <article
                  key={trade.id}
                  className="rounded-2xl border border-white/8 bg-[#0b1220] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold">
                        {trade.asset}{' '}
                        {trade.isExample ? (
                          <span className="text-[11px] font-semibold text-violet-300">
                            {t.example}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {trade.type === 'spot'
                          ? t.spot
                          : trade.type === 'memecoin'
                            ? t.memecoin
                            : t.futuresType}{' '}
                        · {trade.hold === 'short' ? t.shortTerm : t.longTerm}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="text-xs font-bold text-rose-300"
                      onClick={() =>
                        setTrades((current) =>
                          current.filter((item) => item.id !== trade.id),
                        )
                      }
                    >
                      {t.delete}
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1 text-[12px] text-slate-300">
                    <div>
                      {t.costBasis}: <span className="num">{fmtUsd(trade.costBasis)}</span>
                    </div>
                    <div>
                      {t.proceeds}: <span className="num">{fmtUsd(trade.proceeds)}</span>
                    </div>
                    <div>
                      {t.feesGas}: <span className="num">{fmtUsd(trade.fees)}</span>
                    </div>
                    <div className={pnlClass(pnl)}>
                      P&L: <span className="num">{fmtUsd(pnl)}</span>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
