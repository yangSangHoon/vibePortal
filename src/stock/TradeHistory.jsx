import { useState } from 'react'
import { koreanName } from './stocks'
import { price, signed, timeAgo, tone, won } from './format'

export default function TradeHistory({ trades, players, me }) {
  const [onlyMine, setOnlyMine] = useState(false)
  const names = Object.fromEntries(players.map((p) => [p.id, p.nickname]))
  const list = onlyMine ? trades.filter((t) => t.player_id === me) : trades

  return (
    <div className="sb-stack">
      <div className="sb-segment small">
        <button className={!onlyMine ? 'active' : ''} onClick={() => setOnlyMine(false)}>
          전체
        </button>
        <button className={onlyMine ? 'active' : ''} onClick={() => setOnlyMine(true)}>
          내 거래
        </button>
      </div>
      {list.length === 0 ? (
        <p className="sb-empty">아직 거래가 없어요</p>
      ) : (
        <ul className="sb-feed">
          {list.map((t) => (
            <li key={t.id}>
              <span className={`sb-side ${t.side}`}>{t.side === 'buy' ? '매수' : '매도'}</span>
              <div className="sb-feed-body">
                <p>
                  <strong>{names[t.player_id] ?? '?'}</strong> · {koreanName(t.symbol, t.name)}{' '}
                  {Number(t.qty).toLocaleString()}주
                </p>
                <small>
                  {price(Number(t.price), t.currency)} · {won(Number(t.amount_krw))}
                  {t.realized_krw != null && (
                    <span className={tone(Number(t.realized_krw))}> · 실현 {signed(Number(t.realized_krw))}</span>
                  )}
                </small>
              </div>
              <time>{timeAgo(t.created_at)}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
