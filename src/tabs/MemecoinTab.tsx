import { useEffect, useMemo, useState } from 'react'
import { Field, Segmented, Stat, TextInput } from '../components/ui'
import type { Copy } from '../i18n'
import { calcMemeLadder, calcTakeInitial, memePositionUsd } from '../lib/calc'
import { fmtMc, fmtPct, fmtPrice, fmtUsd, fmtX, parseNum, pnlClass } from '../lib/format'
import { loadJson, saveJson } from '../lib/storage'

type Mode = 'price' | 'mc'
type Unit = 'usd' | 'sol'

type MemeForm = {
  mode: Mode
  unit: Unit
  entry: string
  entryMc: string
  size: string
  solPrice: string
  buyFee: string
  sellFee: string
  sellMultiple: string
}

const DEFAULT_FORM: MemeForm = {
  mode: 'price',
  unit: 'usd',
  entry: '0.00012',
  entryMc: '250000',
  size: '100',
  solPrice: '180',
  buyFee: '1.5',
  sellFee: '1.5',
  sellMultiple: '2',
}

export function MemecoinTab({ t }: { t: Copy }) {
  const [form, setForm] = useState<MemeForm>(() => ({
    ...DEFAULT_FORM,
    ...loadJson('meme', DEFAULT_FORM),
  }))

  useEffect(() => {
    saveJson('meme', form)
  }, [form])

  const patch = (partial: Partial<MemeForm>) =>
    setForm((current) => ({ ...current, ...partial }))

  const positionUsd = memePositionUsd(
    parseNum(form.size),
    form.unit,
    parseNum(form.solPrice),
  )
  const buyFeeRate = parseNum(form.buyFee) / 100
  const sellFeeRate = parseNum(form.sellFee) / 100
  const entryValue = form.mode === 'mc' ? form.entryMc : form.entry
  const ladder = useMemo(
    () =>
      calcMemeLadder({
        entry: parseNum(entryValue),
        positionUsd,
        buyFeeRate,
        sellFeeRate,
      }),
    [entryValue, positionUsd, buyFeeRate, sellFeeRate],
  )
  const take = useMemo(
    () =>
      calcTakeInitial({
        positionUsd,
        buyFeeRate,
        sellFeeRate,
        multiplier: parseNum(form.sellMultiple),
      }),
    [positionUsd, buyFeeRate, sellFeeRate, form.sellMultiple],
  )

  return (
    <div className="space-y-3">
      <section className="card space-y-3">
        <Segmented
          value={form.mode}
          onChange={(mode) => patch({ mode })}
          options={[
            { id: 'price', label: t.tokenPrice },
            { id: 'mc', label: t.marketCap },
          ]}
        />
        <Field label={form.mode === 'price' ? t.entryPrice : t.entryMc}>
          <TextInput
            value={entryValue}
            onChange={(value) =>
              patch(form.mode === 'mc' ? { entryMc: value } : { entry: value })
            }
          />
        </Field>
        <Segmented
          value={form.unit}
          onChange={(unit) => patch({ unit })}
          options={[
            { id: 'usd', label: t.usd },
            { id: 'sol', label: t.sol },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.positionSizeUsd}>
            <TextInput value={form.size} onChange={(size) => patch({ size })} />
          </Field>
          <Field label={t.solPrice}>
            <TextInput
              value={form.solPrice}
              onChange={(solPrice) => patch({ solPrice })}
            />
          </Field>
        </div>
        <Field label={t.buyFees}>
          <TextInput value={form.buyFee} onChange={(buyFee) => patch({ buyFee })} />
        </Field>
        <Field label={t.sellFees}>
          <TextInput value={form.sellFee} onChange={(sellFee) => patch({ sellFee })} />
        </Field>
        {Number.isFinite(positionUsd) ? (
          <Stat label={t.positionSize} value={fmtUsd(positionUsd)} />
        ) : null}
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-bold text-slate-200">{t.tpLadder}</h2>
        {!ladder ? (
          <p className="text-sm text-slate-400">{t.invalid}</p>
        ) : (
          <div className="table-wrap">
            <table className="ladder">
              <thead>
                <tr>
                  <th>{t.multiplier}</th>
                  <th>{t.target}</th>
                  <th>{t.gross}</th>
                  <th>{t.netProfit}</th>
                  <th>{t.roi}</th>
                </tr>
              </thead>
              <tbody>
                {ladder.rungs.map((rung) => (
                  <tr key={rung.multiplier}>
                    <td className="num font-bold text-teal-300">{fmtX(rung.multiplier, 1)}</td>
                    <td className="num">
                      {form.mode === 'mc' ? fmtMc(rung.target) : fmtPrice(rung.target)}
                    </td>
                    <td className="num">{fmtUsd(rung.grossValue)}</td>
                    <td className={`num ${pnlClass(rung.netProfit)}`}>
                      {fmtUsd(rung.netProfit)}
                    </td>
                    <td className={`num ${pnlClass(rung.roiPct)}`}>{fmtPct(rung.roiPct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="text-sm font-bold text-slate-200">{t.takeInitial}</h2>
        <p className="text-[12px] leading-5 text-slate-400">{t.takeInitialHelp}</p>
        <Field label={t.sellAt}>
          <TextInput
            value={form.sellMultiple}
            onChange={(sellMultiple) => patch({ sellMultiple })}
          />
        </Field>
        {!take ? (
          <p className="text-sm text-slate-400">{t.invalid}</p>
        ) : (
          <>
            <Stat
              label={t.beMultiple}
              value={fmtX(take.fullExitBreakEvenMultiplier, 3)}
            />
            {take.canRecover ? (
              <div className="grid grid-cols-2 gap-2">
                <Stat
                  label={t.sellFraction}
                  value={fmtPct((take.sellFraction ?? 0) * 100)}
                />
                <Stat
                  label={t.moonbag}
                  value={fmtPct((take.moonbagFraction ?? 0) * 100)}
                  tone="text-emerald-300"
                />
              </div>
            ) : (
              <p className="text-sm text-amber-300">{t.cannotRecover}</p>
            )}
          </>
        )}
      </section>
    </div>
  )
}
