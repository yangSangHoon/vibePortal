import { supabase } from '../lib/supabase'

async function call(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke('stock-game', {
    body: { action, ...payload },
  })
  if (error) {
    let message = error.message
    try {
      const body = await error.context?.json?.()
      if (body?.error) message = body.error
    } catch {
      /* 응답 본문이 JSON 이 아님 */
    }
    throw new Error(message)
  }
  if (data?.error) throw new Error(data.error)
  return data
}

export const api = {
  quote: async (symbols) => (await call('quote', { symbols })).quotes,
  search: async (query) => (await call('search', { query })).results,
  history: (symbol, range) => call('history', { symbol, range }),
  createRoom: (params) => call('createRoom', params),
  joinRoom: (params) => call('joinRoom', params),
  trade: (params) => call('trade', params),
}

function unwrap({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

export const db = {
  room: async (code) =>
    unwrap(await supabase.from('sg_rooms').select('*').eq('code', code).maybeSingle()),
  players: async (roomId) =>
    unwrap(
      await supabase
        .from('sg_players')
        .select('id, nickname, cash, created_at')
        .eq('room_id', roomId),
    ),
  holdings: async (roomId) =>
    unwrap(await supabase.from('sg_holdings').select('*').eq('room_id', roomId)),
  trades: async (roomId) =>
    unwrap(
      await supabase
        .from('sg_trades')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(100),
    ),
}

// 이 기기에 저장된 참가 정보
const SESSIONS_KEY = 'stock-battle-sessions'

export const sessions = {
  list() {
    try {
      return JSON.parse(localStorage.getItem(SESSIONS_KEY)) || []
    } catch {
      return []
    }
  },
  save(session) {
    const rest = sessions.list().filter((s) => s.code !== session.code)
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([session, ...rest].slice(0, 10)))
  },
  remove(code) {
    localStorage.setItem(
      SESSIONS_KEY,
      JSON.stringify(sessions.list().filter((s) => s.code !== code)),
    )
  },
}
