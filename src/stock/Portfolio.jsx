import { koreanName } from './stocks'
import { pct, price, signed, tone, won } from './format'

export default function Portfolio({ me, room, quotes, onTrade }) {
  const invested = me.holdings.reduce((s, h) => s + Number(h.avg_cost_krw) * Number(h.qty), 0)
  const unrealized = me.stockValue - invested

  return (
    <div className="sb-stack">
      <section className="sb-account">
        <p className="sb-muted">
          {me.nickname} · {me.rank}위
        </p>
        <h2>{won(me.total)}</h2>
        <p className={tone(me.profit)}>
          {signed(me.profit)} ({pct(me.rate)})
        </p>
        <div className="sb-account-grid">
          <div>
            <span>주문 가능 현금</span>
            <strong>{won(me.cash)}</strong>
          </div>
          <div>
            <span>주식 평가액</span>
            <strong>{won(me.stockValue)}</strong>
          </div>
          <div>
            <span>평가 손익</span>
            <strong className={tone(unrealized)}>{signed(unrealized)}</strong>
          </div>
          <div>
            <span>시작 자금</span>
            <strong>{won(Number(room.starting_cash))}</strong>
          </div>
        </div>
      </section>

      <h3 className="sb-section-title">보유 종목</h3>
      {me.holdings.length === 0 ? (
        <p className="sb-empty">
          아직 보유한 주식이 없어요.
          <br />
          <button className="sb-link" onClick={() => onTrade(null)}>
            주문하러 가기 →
          </button>
        </p>
      ) : (
        <ul className="sb-holdings">
          {me.holdings.map((h) => {
            const q = quotes[h.symbol]
            const qty = Number(h.qty)
            const avg = Number(h.avg_cost_krw)
            const value = (q?.priceKrw ?? avg) * qty
            const pl = value - avg * qty
            const r = q ? q.priceKrw / avg - 1 : null
            const name = koreanName(h.symbol, h.name)
            return (
              <li key={h.symbol}>
                <button className="sb-holding" onClick={() => onTrade({ symbol: h.symbol, name })}>
                  <div>
                    <strong>{name}</strong>
                    <small>
                      {qty.toLocaleString()}주 · 평단 {won(avg)}
                    </small>
                  </div>
                  <div className="sb-right">
                    <strong>{won(value)}</strong>
                    <small className={tone(pl)}>
                      {signed(pl)} ({pct(r)})
                    </small>
                    {q && (
                      <small className="sb-muted">
                        현재가 {price(q.price, q.currency)}
                      </small>
                    )}
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
