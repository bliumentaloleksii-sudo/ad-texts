import { useState } from 'react'
import { TemplateGenerator, type AdRequest, type TextGenerator } from '../domain/generator'
import { scoreAd, type AdText } from '../domain/score'
import { AdCard } from './AdCard'
import { RequestForm } from './RequestForm'
import './styles.css'

interface Result { request: AdRequest; round: number; ads: AdText[] }

const byScore = (benefit: string) => (a: AdText, b: AdText) =>
  scoreAd(b, benefit).total - scoreAd(a, benefit).total

export function App({ generator = new TemplateGenerator() }: { generator?: TextGenerator }) {
  const [result, setResult] = useState<Result>()

  async function generate(request: AdRequest, round = 0) {
    const ads = await generator.generate(request, round)
    setResult({ request, round, ads: ads.sort(byScore(request.benefit)) })
  }

  return (
    <div className="page">
      <header className="masthead"><h1>Рекламні тексти</h1></header>
      <main className="workspace">
        <RequestForm onSubmit={(request) => generate(request)} />
        {result && (
          <section aria-label="Варіанти">
            <div className="results-head">
              <h2>{result.ads.length} варіантів, найкращі згори</h2>
              <button className="secondary" onClick={() => generate(result.request, result.round + 1)}>Інші варіанти</button>
            </div>
            <ul className="ads">
              {result.ads.map((ad) => (
                <AdCard key={ad.title} ad={ad} benefit={result.request.benefit} tone={result.request.tone} />
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  )
}
