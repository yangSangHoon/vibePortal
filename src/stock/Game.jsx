import { useCallback, useEffect, useMemo, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { api, db } from './api'
import { remaining } from './format'
import Leaderboard from './Leaderboard'
import Portfolio from './Portfolio'
import TradePanel from './TradePanel'
import TradeHistory from './TradeHistory'

const REFRESH_MS = 30_000
const WEB_URL = 'https://yangsanghoon.github.io/vibePortal/stock/'
const TABS = [
  ['rank', '🏆 랭킹'],
  ['me', '💼 내 계좌'],
  ['trade', '🛒 주문'],
  ['feed', '📜 거래내역'],
]

export default function Game({ session, onLeave }) {
  const [room, setRoom] = useState(null)
  const [players, setPlayers] = useState([])
  const [holdings, setHoldings] = useState([])
  const [trades, setTrades] = useState([])
  const [quotes, setQuotes] = useState({})
  const [updatedAt, setUpdatedAt] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('rank')
  const [preset, setPreset] = useState(null) // 주문 탭으로 넘길 종목
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    try {
      const r = await db.room(session.code)
      if (!r) throw new Error('방을 찾을 수 없습니다')
      const [p, h, t] = await Promise.all([db.players(r.id), db.holdings(r.id), db.trades(r.id)])
      setRoom(r)
      setPlayers(p)
      setHoldings(h)
      setTrades(t)
      const symbols = [...new Set(h.map((x) => x.symbol))]
      if (symbols.length) {
        const q = await api.quote(symbols)
        setQuotes((prev) => ({ ...prev, ...q }))
      }
      setUpdatedAt(new Date())
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [session.code])

  useEffect(() => {
    load()
    const id = setInterval(load, REFRESH_MS)
    return () => clearInterval(id)
  }, [load])

  const rankings = useMemo(() => {
    if (!room) return []
    const start = Number(room.starting_cash)
    return players
      .map((p) => {
        const mine = holdings.filter((h) => h.player_id === p.id)
        const stockValue = mine.reduce((sum, h) => {
          const px = quotes[h.symbol]?.priceKrw ?? Number(h.avg_cost_krw)
          return sum + px * Number(h.qty)
        }, 0)
        const total = Number(p.cash) + stockValue
        return {
          ...p,
          cash: Number(p.cash),
          holdings: mine,
          stockValue,
          total,
          profit: total - start,
          rate: total / start - 1,
        }
      })
      .sort((a, b) => b.total - a.total)
      .map((p, i) => ({ ...p, rank: i + 1 }))
  }, [room, players, holdings, quotes])

  const me = rankings.find((p) => p.id === session.playerId)
  const ended = room?.ends_at && new Date(room.ends_at) < new Date()

  const shareLink = async () => {
    const native = Capacitor.isNativePlatform()
    // 앱 안에서는 location 이 https://localhost 이므로 웹 주소로 초대
    const url = new URL(native ? WEB_URL : location.href)
    url.search = `?room=${session.code}`
    const text = `📈 주식 배틀 "${room?.name}"에 초대합니다!\n방 코드: ${session.code}\n${url}`
    if (native) {
      await Share.share({ title: '주식 배틀', text }).catch(() => {})
    } else if (navigator.share) {
      navigator.share({ title: '주식 배틀', text }).catch(() => {})
    } else {
      navigator.clipboard?.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  const openTrade = (stock) => {
    setPreset({ ...stock, at: Date.now() })
    setTab('trade')
  }

  if (!room) {
    return (
      <div className="sb-game">
        <div className="sb-loading">
          {error ? (
            <>
              <p className="sb-error">{error}</p>
              <button className="sb-secondary" onClick={onLeave}>
                로비로
              </button>
            </>
          ) : (
            '불러오는 중…'
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="sb-game">
      <header className="sb-topbar">
        <button className="sb-icon-btn" onClick={onLeave} title="로비로">
          ←
        </button>
        <div className="sb-topbar-title">
          <h1>{room.name}</h1>
          <span className={ended ? 'sb-badge ended' : 'sb-badge'}>{remaining(room.ends_at)}</span>
        </div>
        <button className="sb-code-btn" onClick={shareLink} title="초대하기">
          {copied ? '복사됨!' : `초대 ${session.code}`}
        </button>
      </header>

      {error && <p className="sb-error sb-banner">{error}</p>}

      <main className="sb-content">
        {tab === 'rank' && (
          <Leaderboard rankings={rankings} me={session.playerId} room={room} quotes={quotes} ended={ended} />
        )}
        {tab === 'me' && me && <Portfolio me={me} room={room} quotes={quotes} onTrade={openTrade} />}
        {tab === 'trade' && me && (
          <TradePanel
            key={preset?.at ?? 'trade'}
            session={session}
            me={me}
            preset={preset}
            ended={ended}
            onTraded={(quote) => {
              setQuotes((prev) => ({ ...prev, [quote.symbol]: quote }))
              load()
            }}
          />
        )}
        {tab === 'feed' && <TradeHistory trades={trades} players={players} me={session.playerId} />}
        {(tab === 'me' || tab === 'trade') && !me && (
          <p className="sb-empty">이 방의 참가자 정보를 찾을 수 없습니다. 로비에서 다시 참가해주세요.</p>
        )}
        {updatedAt && (
          <p className="sb-updated">
            {updatedAt.toLocaleTimeString('ko-KR')} 기준 · 30초마다 자동 갱신{' '}
            <button className="sb-link" onClick={load}>
              지금 새로고침
            </button>
          </p>
        )}
      </main>

      <nav className="sb-tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}
