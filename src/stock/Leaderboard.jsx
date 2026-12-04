import { useState } from 'react'
import { koreanName } from './stocks'
import { pct, signed, tone, wonShort, won } from './format'

const MEDALS = ['🥇', '🥈', '🥉']

export default function Leaderboard({ rankings, me, room, quotes, ended }) {
  const [open, setOpen] = useState(null)
  const leader = rankings[0]

  return (
    <div className="sb-stack">
      {ended && leader && (
        <div className="sb-winner">
          <div className="sb-winner-crown">👑</div>
          <p>최종 우승</p>
          <h2>{leader.nickname}</h2>
          <span className={tone(leader.rate)}>{pct(leader.rate)}</span>
        </div>
      )}

      <div className="sb-summary">
        <div>
          <span>참가자</span>
          <strong>{rankings.length}명</strong>
        </div>
        <div>
          <span>시작 자금</span>
          <strong>{wonShort(Number(room.starting_cash))}</strong>
        </div>
        <div>
          <span>1등 수익률</span>
          <strong className={tone(leader?.rate)}>{leader ? pct(leader.rate) : '-'}</strong>
        </div>
      </div>

      <ol className="sb-ranking">
        {rankings.map((p) => (
          <li key={p.id} className={p.id === me ? 'mine' : ''}>
            <button className="sb-rank-row" onClick={() => setOpen(open === p.id ? null : p.id)}>
              <span className="sb-rank-no">{MEDALS[p.rank - 1] || p.rank}</span>
              <span className="sb-rank-name">
                <span>
                  {p.nickname}
                  {p.id === me && <em>나</em>}
                </span>
                <small>{wonShort(p.total)}</small>
              </span>
              <span className={`sb-rank-rate ${tone(p.rate)}`}>
                {pct(p.rate)}
                <small>{signed(p.profit)}</small>
              </span>
            </button>
            {open === p.id && (
              <div className="sb-rank-detail">
                <div className="sb-kv">
                  <span>현금</span>
                  <span>{won(p.cash)}</span>
                </div>
                {p.holdings.length === 0 && <p className="sb-muted">보유 종목 없음</p>}
                {p.holdings.map((h) => {
                  const q = quotes[h.symbol]
                  const value = (q?.priceKrw ?? Number(h.avg_cost_krw)) * Number(h.qty)
                  const r = q ? q.priceKrw / Number(h.avg_cost_krw) - 1 : null
                  return (
                    <div className="sb-kv" key={h.symbol}>
                      <span>
                        {koreanName(h.symbol, h.name)} <small>{Number(h.qty).toLocaleString()}주</small>
                      </span>
                      <span>
                        {wonShort(value)} <small className={tone(r)}>{pct(r)}</small>
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </li>
        ))}
      </ol>
      <p className="sb-muted sb-center">참가자를 누르면 보유 종목을 볼 수 있어요</p>
    </div>
  )
}
