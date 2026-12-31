import { useState, type KeyboardEvent } from 'react'
import { TemplateGenerator, type AdRequest, type TextGenerator } from '../domain/generator'
import { scoreAd, type AdText } from '../domain/score'
import {
  addToHistory, FAVORITES_KEY, HISTORY_KEY, isFavorite, isHistoryEntry, sameFavorite, type Favorite,
} from '../storage/library'
import { loadList, saveList } from '../storage/listStore'
import { AdCard } from './AdCard'
import { DamageNotice } from './DamageNotice'
import { EMPTY_REQUEST, RequestForm } from './RequestForm'
import './styles.css'

interface Result { request: AdRequest; round: number; ads: AdText[] }

const TABS = { generator: 'Генератор', favorites: 'Обране', history: 'Історія' } as const
type Tab = keyof typeof TABS
const TAB_KEYS = Object.keys(TABS) as Tab[]

const byScore = <T extends AdText>(benefitOf: (ad: T) => string) => (a: T, b: T) =>
  scoreAd(b, benefitOf(b)).total - scoreAd(a, benefitOf(a)).total

const formatTime = (at: number) =>
  new Date(at).toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

export function App({ generator = new TemplateGenerator() }: { generator?: TextGenerator }) {
  const [saved] = useState(() => ({
    favorites: loadList(FAVORITES_KEY, isFavorite),
    history: loadList(HISTORY_KEY, isHistoryEntry),
  }))
  const [tab, setTab] = useState<Tab>('generator')
  const [result, setResult] = useState<Result>()
  const [favorites, setFavorites] = useState(saved.favorites.items)
  const [history, setHistory] = useState(saved.history.items)
  const [problem, setProblem] = useState('')
  // Чернетка живе тут, а не у формі, щоб не зникати під час переходу між вкладками.
  const [draft, setDraft] = useState(EMPTY_REQUEST)

  const report = (ok: boolean) =>
    setProblem(ok ? '' : 'Браузер не зберіг зміни: бракує місця або сховище вимкнено. Після перезавантаження вони зникнуть.')

  function updateHistory(next: typeof history) {
    setHistory(next)
    report(saveList(HISTORY_KEY, next))
  }

  async function generate(request: AdRequest, round = 0) {
    try {
      const ads = await generator.generate(request, round)
      setResult({ request, round, ads: [...ads].sort(byScore(() => request.benefit)) })
    } catch {
      return setProblem('Не вдалося скласти тексти. Спробуйте ще раз.')
    }
    if (round === 0) updateHistory(addToHistory(history, { request, at: Date.now() }))
  }

  function repeat(request: AdRequest) {
    setDraft(request)
    setTab('generator')
    void generate(request)
  }

  const isSaved = (item: Favorite) => favorites.some((f) => sameFavorite(f, item))

  function toggleFavorite(item: Favorite) {
    const next = isSaved(item) ? favorites.filter((f) => !sameFavorite(f, item)) : [item, ...favorites]
    setFavorites(next)
    report(saveList(FAVORITES_KEY, next))
  }

  function moveTab(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    const next = TAB_KEYS[(TAB_KEYS.indexOf(tab) + step + TAB_KEYS.length) % TAB_KEYS.length]!
    setTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }

  const card = (item: Favorite) => (
    <AdCard key={`${item.title}\n${item.description}\n${item.benefit}`} ad={item} benefit={item.benefit} tone={item.tone}
      favorite={isSaved(item)} onToggleFavorite={() => toggleFavorite(item)} />
  )

  return (
    <div className="page">
      <header className="masthead"><h1>Рекламні тексти</h1></header>
      <div className="tabs" role="tablist" aria-label="Розділи" onKeyDown={moveTab}>
        {TAB_KEYS.map((key) => (
          <button key={key} id={`tab-${key}`} role="tab" aria-selected={tab === key} aria-controls="panel"
            tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>
            {TABS[key]}{key === 'favorites' && favorites.length > 0 && ` ${favorites.length}`}
          </button>
        ))}
      </div>
      <DamageNotice name="Обране" damage={saved.favorites.damage} />
      <DamageNotice name="Історія" damage={saved.history.damage} />
      {problem && <div className="notice" role="alert"><p>{problem}</p></div>}

      <main id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'generator' && (
          <div className="workspace">
            <RequestForm request={draft} onChange={setDraft} onSubmit={() => generate(draft)} />
            {result ? (
              <section aria-label="Варіанти">
                <div className="results-head">
                  <h2>{result.ads.length} варіантів, найкращі згори</h2>
                  <button className="secondary" onClick={() => generate(result.request, result.round + 1)}>Інші варіанти</button>
                </div>
                <ul className="ads">
                  {result.ads.map((ad) => card({ ...ad, benefit: result.request.benefit, tone: result.request.tone }))}
                </ul>
              </section>
            ) : (
              <div className="empty">
                <h2>Тут з'являться 10 варіантів</h2>
                <p>Заповніть товар і вигоду. Кожен текст отримає оцінку за шістьма правилами, і буде видно, що саме варто виправити.</p>
              </div>
            )}
          </div>
        )}
        {tab === 'favorites' && (favorites.length > 0
          ? <ul className="ads">{[...favorites].sort(byScore((f) => f.benefit)).map(card)}</ul>
          : <div className="empty"><h2>Обраних текстів ще немає</h2><p>Натисніть «В обране» під текстом, який сподобався. Він збережеться в цьому браузері.</p></div>)}
        {tab === 'history' && (history.length > 0 ? (
          <section className="plain" aria-label="Останні запити">
            <div className="results-head">
              <h2>Останні запити</h2>
              <button className="secondary" onClick={() => updateHistory([])}>Очистити історію</button>
            </div>
            <ul className="history">
              {history.map(({ request, at }) => (
                <li key={JSON.stringify(request)}>
                  <button onClick={() => repeat(request)}>
                    <span>
                      <strong>{request.product}</strong>, {request.benefit}
                      <small>Тон {request.tone}{request.audience && `, для кого: ${request.audience}`}{request.promo && `, акція: ${request.promo}`}</small>
                    </span>
                    <time dateTime={new Date(at).toISOString()}>{formatTime(at)}</time>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : <div className="empty"><h2>Історія порожня</h2><p>Тут зберігаються 20 останніх запитів. Клік повторює запит.</p></div>)}
      </main>
    </div>
  )
}
