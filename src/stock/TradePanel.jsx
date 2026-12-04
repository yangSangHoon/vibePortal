import { useEffect, useState } from 'react'
import { api } from './api'
import { koreanName, searchLocal } from './stocks'
import { pct, price, tone, won } from './format'
import PriceChart from './PriceChart'

const RANGES = [
  ['1d', '1일'],
  ['1mo', '1개월'],
  ['6mo', '6개월'],
  ['1y', '1년'],
]

function StockSearch({ onSelect }) {
  const [query, setQuery] = useState('')
  const [remote, setRemote] = useState([])
  const [searching, setSearching] = useState(false)
  const local = searchLocal(query)

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setRemote([])
      return
    }
    let alive = true
    const id = setTimeout(async () => {
      setSearching(true)
      try {
        const results = await api.search(q)
        if (alive) setRemote(results)
      } catch {
        if (alive) setRemote([])
      } finally {
        if (alive) setSearching(false)
      }
    }, 400)
    return () => {
      alive = false
      clearTimeout(id)
    }
  }, [query])

  const localSymbols = new Set(local.map((s) => s.symbol))
  const extra = remote.filter((s) => !localSymbols.has(s.symbol))
  const looksLikeTicker = /^[A-Za-z0-9.^=-]{1,12}$/.test(query.trim())

  return (
    <div className="sb-stack">
      <input
        className="sb-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="종목명 또는 코드 검색 (삼성전자, 005930, AAPL…)"
        autoFocus
      />
      {!query && <h3 className="sb-section-title">인기 종목</h3>}
      <ul className="sb-results">
        {local.map((s) => (
          <li key={s.symbol}>
            <button onClick={() => onSelect(s)}>
              <strong>{s.name}</strong>
              <small>
                {s.symbol} · {s.market}
              </small>
            </button>
          </li>
        ))}
        {extra.map((s) => (
          <li key={s.symbol}>
            <button onClick={() => onSelect(s)}>
              <strong>{s.name}</strong>
              <small>
                {s.symbol} · {s.exchange}
              </small>
            </button>
          </li>
        ))}
      </ul>
      {searching && <p className="sb-muted sb-center">검색 중…</p>}
      {query && !searching && local.length + extra.length === 0 && looksLikeTicker && (
        <button className="sb-secondary" onClick={() => onSelect({ symbol: query.trim().toUpperCase() })}>
          &quot;{query.trim().toUpperCase()}&quot; 코드로 바로 조회하기
        </button>
      )}
    </div>
  )
}

export default function TradePanel({ session, me, preset, ended, onTraded }) {
  const [stock, setStock] = useState(preset?.symbol ? preset : null)
  const [quote, setQuote] = useState(null)
  const [range, setRange] = useState('1mo')
  const [chart, setChart] = useState(null)
  const [side, setSide] = useState('buy')
  const [qty, setQty] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const symbol = stock?.symbol

  useEffect(() => {
    if (!symbol) return
    let alive = true
    setQuote(null)
    setError('')
    api
      .quote([symbol])
      .then((q) => {
        if (!alive) return
        const found = q[symbol]
        if (found) setQuote(found)
        else setError('시세를 가져올 수 없는 종목입니다')
      })
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [symbol])

  useEffect(() => {
    // 6자리 숫자만 입력한 경우 서버가 정한 실제 심볼(.KS/.KQ)로 차트 조회
    const chartSymbol = quote?.symbol
    if (!chartSymbol) return
    let alive = true
    setChart(null)
    api
      .history(chartSymbol, range)
      .then((h) => alive && setChart(h.points))
      .catch(() => alive && setChart([]))
    return () => {
      alive = false
    }
  }, [quote?.symbol, range])

  if (!stock) return <StockSearch onSelect={(s) => { setStock(s); setNotice('') }} />

  const realSymbol = quote?.symbol ?? symbol
  const name = koreanName(realSymbol, stock.name || quote?.name)
  const holding = me.holdings.find((h) => h.symbol === realSymbol)
  const held = holding ? Number(holding.qty) : 0
  const maxBuy = quote ? Math.floor(me.cash / quote.priceKrw) : 0
  const max = side === 'buy' ? maxBuy : held
  const n = Number(qty) || 0
  const total = quote ? n * quote.priceKrw : 0
  const change = quote ? quote.price / quote.prevClose - 1 : null

  const setRatio = (ratio) => setQty(String(Math.max(0, Math.floor(max * ratio))))

  const submit = async () => {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const res = await api.trade({ token: session.token, symbol: realSymbol, side, qty: n, name })
      setQuote(res.quote)
      setNotice(
        `${name} ${n.toLocaleString()}주 ${side === 'buy' ? '매수' : '매도'} 완료 · ${price(res.quote.price, res.quote.currency)}`,
      )
      setQty('')
      onTraded(res.quote)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sb-stack">
      <button className="sb-link sb-back" onClick={() => setStock(null)}>
        ← 종목 검색
      </button>

      <section className="sb-quote">
        <p className="sb-muted">
          {realSymbol}
          {quote?.exchange && ` · ${quote.exchange}`}
        </p>
        <h2>{name}</h2>
        {quote ? (
          <>
            <div className="sb-quote-price">
              <strong className={tone(change)}>{price(quote.price, quote.currency)}</strong>
              <span className={tone(change)}>
                {change > 0 ? '▲' : change < 0 ? '▼' : ''} {pct(change)}
              </span>
            </div>
            {quote.currency !== 'KRW' && (
              <p className="sb-muted">
                ≈ {won(quote.priceKrw)} (환율 {quote.fx.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}원)
              </p>
            )}
            {quote.marketTime && (
              <p className="sb-muted">
                {new Date(quote.marketTime).toLocaleString('ko-KR', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                기준
              </p>
            )}
          </>
        ) : (
          !error && <p className="sb-muted">시세 불러오는 중…</p>
        )}
      </section>

      {quote && (
        <section className="sb-card tight">
          <PriceChart points={chart} up={change >= 0} />
          <div className="sb-segment small">
            {RANGES.map(([k, l]) => (
              <button key={k} className={range === k ? 'active' : ''} onClick={() => setRange(k)}>
                {l}
              </button>
            ))}
          </div>
        </section>
      )}

      {quote && (
        <section className="sb-card">
          <div className="sb-segment order">
            <button className={side === 'buy' ? 'active buy' : ''} onClick={() => { setSide('buy'); setQty('') }}>
              매수
            </button>
            <button className={side === 'sell' ? 'active sell' : ''} onClick={() => { setSide('sell'); setQty('') }}>
              매도
            </button>
          </div>

          <div className="sb-kv">
            <span>{side === 'buy' ? '주문 가능 현금' : '보유 수량'}</span>
            <span>{side === 'buy' ? won(me.cash) : `${held.toLocaleString()}주`}</span>
          </div>
          <div className="sb-kv">
            <span>최대 {side === 'buy' ? '매수' : '매도'} 가능</span>
            <span>{max.toLocaleString()}주</span>
          </div>

          <label className="sb-qty">
            수량
            <input
              value={qty}
              onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              placeholder="0"
            />
            <span>주</span>
          </label>
          <div className="sb-chips">
            {[
              [0.1, '10%'],
              [0.25, '25%'],
              [0.5, '50%'],
              [1, '최대'],
            ].map(([r, l]) => (
              <button key={l} onClick={() => setRatio(r)}>
                {l}
              </button>
            ))}
          </div>

          <div className="sb-kv total">
            <span>예상 주문 금액</span>
            <strong>{won(total)}</strong>
          </div>

          {error && <p className="sb-error">{error}</p>}
          {notice && <p className="sb-notice">{notice}</p>}

          <button
            className={`sb-primary ${side}`}
            disabled={busy || ended || n <= 0 || n > max}
            onClick={submit}
          >
            {ended
              ? '게임 종료'
              : busy
                ? '주문 중…'
                : n > max
                  ? side === 'buy'
                    ? '현금이 부족해요'
                    : '보유 수량이 부족해요'
                  : `${side === 'buy' ? '매수' : '매도'}하기`}
          </button>
          <p className="sb-hint">주문은 서버가 조회한 실제 현재가로 체결됩니다.</p>
        </section>
      )}

      {!quote && error && <p className="sb-error">{error}</p>}
    </div>
  )
}
