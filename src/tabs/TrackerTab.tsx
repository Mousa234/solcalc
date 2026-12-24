import type { Copy } from '../i18n'

export function TrackerTab({
  t,
  onPrivacy,
}: {
  t: Copy
  onPrivacy: () => void
}) {
  return (
    <div className="space-y-3">
      <section className="card space-y-3">
        <div className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
          {t.trackerMeta}
        </div>
        <h2 className="text-lg font-extrabold leading-6">{t.trackerTitle}</h2>
        <p className="text-sm leading-6 text-slate-300">{t.trackerBody}</p>
        <a
          className="flex min-h-12 items-center justify-center rounded-2xl bg-emerald-500 px-4 text-center text-sm font-extrabold text-[#062016]"
          href="https://mousaelderin.gumroad.com/l/dyyawq"
          target="_blank"
          rel="noopener"
        >
          {t.getTracker}
        </a>
        <a
          className="block text-center text-sm font-semibold text-slate-400 underline-offset-4 hover:underline"
          href="https://payhip.com/b/3Ek2a"
          target="_blank"
          rel="noopener"
        >
          {t.alsoPayhip}
        </a>
      </section>

      <section className="card space-y-2">
        <h2 className="text-sm font-bold text-slate-200">{t.installTitle}</h2>
        <p className="text-sm leading-6 text-slate-300">{t.installBody}</p>
      </section>

      <section className="card space-y-2">
        <h2 className="text-sm font-bold text-slate-200">{t.privacyTitle}</h2>
        <p className="text-sm leading-6 text-slate-300">{t.privacyLead}</p>
        <button
          type="button"
          className="chip active w-full"
          onClick={onPrivacy}
        >
          {t.privacyTitle}
        </button>
      </section>
    </div>
  )
}

export function PrivacyView({ t, onBack }: { t: Copy; onBack: () => void }) {
  return (
    <div className="space-y-3">
      <button type="button" className="text-sm font-bold text-emerald-300" onClick={onBack}>
        ← {t.back}
      </button>
      <section className="card space-y-3">
        <h1 className="text-xl font-extrabold">{t.privacyTitle}</h1>
        <p className="text-sm leading-6 text-slate-300">{t.privacyLead}</p>
        <ul className="space-y-2 text-sm leading-6 text-slate-200">
          {t.privacyPoints.map((point) => (
            <li key={point} className="rounded-xl bg-[#0b1220] px-3 py-2">
              {point}
            </li>
          ))}
        </ul>
        <p className="text-[12px] leading-5 text-slate-400">{t.privacyContact}</p>
      </section>
    </div>
  )
}
