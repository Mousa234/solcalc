import { useEffect, useMemo, useState } from 'react'
import { Field, Segmented, Stat, TextInput } from '../components/ui'
import type { Copy } from '../i18n'
import {
  calcFutures,
  calcMarginFreeUp,
  type Side,
} from '../lib/calc'
import { fmtNum, fmtPct, fmtPrice, fmtUsd, parseNum, pnlClass } from '../lib/format'
import { loadJson, saveJson } from '../lib/storage'

type FeePreset = 'maker' | 'taker' | 'custom'

type FuturesForm = {
  side: Side
  entry: string
  margin: string
  leverage: number
  exit: string
  stopLoss: string
  feePreset: FeePreset
  feePct: string
  mmrPct: string
  mark: string
  newLeverage: number
}

const DEFAULT_FORM: FuturesForm = {
  side: 'long',
  entry: '150',
  margin: '100',
  leverage: 10,
  exit: '180',
  stopLoss: '138',
  feePreset: 'taker',
  feePct: '0.05',
  mmrPct: '0.50',
  mark: '180',
  newLeverage: 20,
}

export function FuturesTab({ t }: { t: Copy }) {
  const [form, setForm] = useState<FuturesForm>(() =>
    loadJson('futures', DEFAULT_FORM),
  )

  useEffect(() => {
    saveJson('futures', form)
  }, [form])

  const patch = (partial: Partial<FuturesForm>) =>
    setForm((current) => ({ ...current, ...partial }))

  const switchSide = (side: Side) => {
    setForm((current) => {
      if (current.side === side) return current
      const entry = parseNum(current.entry)
      const mirror = (raw: string) => {
        const value = parseNum(raw)
        if (!(entry > 0) || !Number.isFinite(value)) return raw
        return String(Number((entry * 2 - value).toFixed(8)))
      }
      return {
        ...current,
        side,
        exit: mirror(current.exit),
        stopLoss: current.stopLoss.trim() ? mirror(current.stopLoss) : current.stopLoss,
        mark: mirror(current.mark || current.exit),
      }
    })
  }

  const feeRate = parseNum(form.feePct) / 100
  const mmr = parseNum(form.mmrPct) / 100
  const result = useMemo(
    () =>
      calcFutures({
        side: form.side,
        entry: parseNum(form.entry),
        margin: parseNum(form.margin),
        leverage: form.leverage,
        exit: parseNum(form.exit),
        stopLoss: form.stopLoss.trim() ? parseNum(form.stopLoss) : null,
        feeRate,
        mmr: Number.isFinite(mmr) ? mmr : 0.005,
      }),
    [form, feeRate, mmr],
  )

  const freeUp = useMemo(
    () =>
      calcMarginFreeUp({
        side: form.side,
        entry: parseNum(form.entry),
        mark: parseNum(form.mark || form.exit),
        margin: parseNum(form.margin),
        leverage: form.leverage,
        newLeverage: form.newLeverage,
        mmr: Number.isFinite(mmr) ? mmr : 0.005,
      }),
    [form, mmr],
  )

  return (
    <div className="space-y-3">
      <section className="card space-y-3">
        <Segmented
          value={form.side}
          onChange={switchSide}
          options={[
            { id: 'long', label: t.long, tone: 'long' },
            { id: 'short', label: t.short, tone: 'short' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.entryPrice}>
            <TextInput value={form.entry} onChange={(entry) => patch({ entry })} />
          </Field>
          <Field label={t.margin}>
            <TextInput value={form.margin} onChange={(margin) => patch({ margin })} />
          </Field>
        </div>
        <Field label={`${t.leverage} · ${form.leverage}x`}>
          <input
            className="range"
            type="range"
            min={1}
            max={125}
            value={form.leverage}
            onChange={(event) => patch({ leverage: Number(event.target.value) })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.targetExit}>
            <TextInput value={form.exit} onChange={(exit) => patch({ exit, mark: exit })} />
          </Field>
          <Field label={t.stopLoss}>
            <TextInput
              value={form.stopLoss}
              onChange={(stopLoss) => patch({ stopLoss })}
            />
          </Field>
        </div>
        <div>
          <div className="field-label">{t.feePreset}</div>
          <div className="seg seg-3">
            {(
              [
                ['maker', t.maker],
                ['taker', t.taker],
                ['custom', t.custom],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                dir="ltr"
                className={`chip ${form.feePreset === id ? 'active' : ''}`}
                onClick={() =>
                  patch({
                    feePreset: id,
                    feePct: id === 'maker' ? '0.02' : id === 'taker' ? '0.05' : form.feePct,
                  })
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.feePct}>
            <TextInput
              value={form.feePct}
              onChange={(feePct) => patch({ feePct, feePreset: 'custom' })}
            />
          </Field>
          <Field label={t.mmr}>
            <TextInput value={form.mmrPct} onChange={(mmrPct) => patch({ mmrPct })} />
          </Field>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-bold tracking-wide text-slate-200">{t.liveOutputs}</h2>
        {!result ? (
          <p className="text-sm text-slate-400">{t.invalid}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Stat label={t.positionSize} value={fmtUsd(result.positionSize)} />
              <Stat
                label={t.liqPrice}
                value={fmtPrice(result.liquidation)}
                tone="text-amber-300"
              />
              <Stat
                label={t.netPnl}
                value={fmtUsd(result.isolatedNetPnl)}
                tone={pnlClass(result.isolatedNetPnl)}
              />
              <Stat
                label={t.roe}
                value={fmtPct(result.isolatedRoePct)}
                tone={pnlClass(result.isolatedRoePct)}
              />
              <Stat
                label={t.riskReward}
                value={result.riskReward == null ? '—' : fmtNum(result.riskReward, 2)}
              />
              <Stat label={t.breakEven} value={fmtPrice(result.breakEven)} />
            </div>
            <Stat label={t.feesPaid} value={fmtUsd(result.totalFees)} />
            {result.beyondLiquidation ? (
              <p className="text-[12px] leading-5 text-rose-300">{t.beyondLiq}</p>
            ) : null}
            {form.stopLoss.trim() && result.riskReward == null ? (
              <p className="text-[12px] leading-5 text-amber-300">{t.invalidRr}</p>
            ) : null}
            <p className="text-[11px] leading-5 text-slate-400">{t.liqNote}</p>
            <p className="text-[11px] leading-5 text-slate-400">{t.breakEvenNote}</p>
          </>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-bold text-slate-200">{t.slAtEntry}</h2>
        <p className="text-[12px] leading-5 text-slate-400">{t.slAtEntryHelp}</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.markPrice}>
            <TextInput value={form.mark} onChange={(mark) => patch({ mark })} />
          </Field>
          <Field label={`${t.newLeverage} · ${form.newLeverage}x`}>
            <input
              className="range mt-3"
              type="range"
              min={1}
              max={125}
              value={form.newLeverage}
              onChange={(event) =>
                patch({ newLeverage: Number(event.target.value) })
              }
            />
          </Field>
        </div>
        {!freeUp ? (
          <p className="text-sm text-slate-400">{t.invalid}</p>
        ) : !freeUp.inProfit ? (
          <p className="text-sm text-amber-300">{t.inProfitNo}</p>
        ) : (
          <>
            <p className="text-sm text-emerald-300">{t.inProfitYes}</p>
            <div className="grid grid-cols-2 gap-2">
              <Stat
                label={t.freedMargin}
                value={fmtUsd(freeUp.freedMargin)}
                tone={pnlClass(freeUp.freedMargin)}
              />
              <Stat label={t.newMargin} value={fmtUsd(freeUp.newMargin)} />
              <Stat label={t.currentLiq} value={fmtPrice(freeUp.currentLiq)} />
              <Stat
                label={t.newLiq}
                value={fmtPrice(freeUp.newLiq)}
                tone="text-amber-300"
              />
            </div>
            <Stat
              label={t.liqDelta}
              value={fmtPrice(freeUp.liqDelta)}
              hint={
                form.newLeverage === form.leverage
                  ? undefined
                  : freeUp.liqCloserToEntry
                    ? t.liqWarn
                    : t.liqSafer
              }
            />
          </>
        )}
      </section>
    </div>
  )
}
