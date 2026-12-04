import { useState } from 'react'
import Lobby from './Lobby'
import Game from './Game'
import { sessions } from './api'

export default function StockApp() {
  const [session, setSession] = useState(() => {
    const code = new URLSearchParams(location.search).get('room')?.toUpperCase()
    return code ? sessions.list().find((s) => s.code === code) || null : null
  })

  const enter = (s) => {
    sessions.save(s)
    setSession(s)
    const url = new URL(location.href)
    url.searchParams.set('room', s.code)
    history.replaceState(null, '', url)
  }

  const leave = () => {
    setSession(null)
    const url = new URL(location.href)
    url.searchParams.delete('room')
    history.replaceState(null, '', url)
  }

  return session ? (
    <Game key={session.code} session={session} onLeave={leave} />
  ) : (
    <Lobby onEnter={enter} />
  )
}
