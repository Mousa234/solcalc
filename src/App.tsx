import { useEffect, useMemo, useState } from 'react'
import { dict, type Lang } from './i18n'
import { loadJson, saveJson } from './lib/storage'
import { FuturesTab } from './tabs/FuturesTab'
import { MemecoinTab } from './tabs/MemecoinTab'
import { TaxTab } from './tabs/TaxTab'
import { PrivacyView, TrackerTab } from './tabs/TrackerTab'

type Tab = 'futures' | 'meme' | 'tax' | 'tracker' | 'privacy'

function readRoute(): Tab {
  const hash = window.location.hash.replace(/^#/, '')
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/privacy' || hash === '/privacy') return 'privacy'
  if (hash === '/meme') return 'meme'
  if (hash === '/tax') return 'tax'
  if (hash === '/tracker') return 'tracker'
  return 'futures'
}

function writeRoute(tab: Tab) {
  const next = tab === 'futures' ? '#/' : `#/${tab}`
  if (window.location.hash !== next) {
    window.location.hash = next
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => loadJson<Lang>('lang', 'en'))
  const [tab, setTab] = useState<Tab>(() =>
    typeof window === 'undefined' ? 'futures' : readRoute(),
  )
  const t = dict[lang]

  useEffect(() => {
    saveJson('lang', lang)
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  useEffect(() => {
    const sync = () => setTab(readRoute())
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    if (!window.location.hash && window.location.pathname !== '/privacy') {
      writeRoute('futures')
    }
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])

  const go = (next: Tab) => {
    setTab(next)
    writeRoute(next)
  }

  const nav = useMemo(
    () =>
      [
        ['futures', t.futures],
        ['meme', t.memecoin],
        ['tax', t.tax],
        ['tracker', t.tracker],
      ] as const,
    [t],
  )

  return (
    <div className="app-shell">
      <header className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <img src="/icon-192.png" alt="" className="h-9 w-9 rounded-xl" />
            <div>
              <div className="text-lg font-extrabold tracking-tight">{t.appName}</div>
              <div className="text-[11px] font-semibold text-slate-400">{t.tagline}</div>
            </div>
          </div>
        </div>
        <button
          type="button"
          className="chip min-h-10 px-3 text-xs"
          onClick={() => setLang((current) => (current === 'en' ? 'ar' : 'en'))}
        >
          {t.langToggle}
        </button>
      </header>

      {tab === 'futures' ? <FuturesTab t={t} /> : null}
      {tab === 'meme' ? <MemecoinTab t={t} /> : null}
      {tab === 'tax' ? <TaxTab t={t} /> : null}
      {tab === 'tracker' ? (
        <TrackerTab t={t} onPrivacy={() => go('privacy')} />
      ) : null}
      {tab === 'privacy' ? (
        <PrivacyView t={t} onBack={() => go('tracker')} />
      ) : null}

      <p className="mt-4 px-1 text-center text-[11px] leading-5 text-slate-500">
        {t.disclaimer}
      </p>
      {tab === 'privacy' ? null : (
        <button
          type="button"
          className="mx-auto mt-2 block text-[11px] font-semibold text-slate-400"
          onClick={() => go('privacy')}
        >
          {t.privacy}
        </button>
      )}

      <nav className="bottom-nav" aria-label="Primary">
        {nav.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'active' : ''}
            onClick={() => go(id)}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}
