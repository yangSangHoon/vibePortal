// Stock Battle — 실시간 시세 프록시 + 게임 서버
// actions: quote | search | history | createRoom | joinRoom | trade
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'

const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
)

class UserError extends Error {}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

// ---------- 시세 (Yahoo Finance) ----------

const cache = new Map<string, { at: number; data: unknown }>()
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < ttlMs) return hit.data as T
  const data = await fn()
  cache.set(key, { at: Date.now(), data })
  return data
}

type Quote = {
  symbol: string
  name: string
  price: number
  prevClose: number
  currency: string
  exchange: string
  marketTime: number | null
  fx: number
  priceKrw: number
  prevCloseKrw: number
}

async function fetchChart(symbol: string, range: string, interval: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } })
  if (res.status === 404) throw new UserError(`종목을 찾을 수 없습니다: ${symbol}`)
  if (!res.ok) throw new Error(`시세 조회 실패 (${res.status})`)
  const body = await res.json()
  const result = body?.chart?.result?.[0]
  if (!result?.meta?.regularMarketPrice) throw new UserError(`종목을 찾을 수 없습니다: ${symbol}`)
  return result
}

function normalizeSymbol(raw: string) {
  const s = String(raw ?? '').trim().toUpperCase()
  if (!/^[A-Z0-9.^=\-]{1,20}$/.test(s)) throw new UserError('잘못된 종목 코드입니다')
  return s
}

async function rawQuote(symbol: string) {
  return cached(`q:${symbol}`, 15_000, async () => {
    const m = (await fetchChart(symbol, '1d', '1d')).meta
    let price = Number(m.regularMarketPrice)
    let prevClose = Number(m.chartPreviousClose ?? m.previousClose ?? price)
    let currency = String(m.currency || 'USD')
    if (currency === 'GBp') {
      price /= 100
      prevClose /= 100
      currency = 'GBP'
    }
    return {
      symbol: String(m.symbol || symbol),
      name: String(m.longName || m.shortName || symbol),
      price,
      prevClose,
      currency,
      exchange: String(m.fullExchangeName || m.exchangeName || ''),
      marketTime: m.regularMarketTime ? Number(m.regularMarketTime) * 1000 : null,
    }
  })
}

async function fxToKrw(currency: string) {
  if (currency === 'KRW') return 1
  const q = await rawQuote(`${currency}KRW=X`)
  return q.price
}

async function getQuote(input: string): Promise<Quote> {
  let symbol = normalizeSymbol(input)
  let q
  if (/^\d{6}$/.test(symbol)) {
    // 6자리 숫자만 입력하면 코스피 → 코스닥 순으로 시도
    try {
      q = await rawQuote(`${symbol}.KS`)
      symbol = `${symbol}.KS`
    } catch {
      q = await rawQuote(`${symbol}.KQ`)
      symbol = `${symbol}.KQ`
    }
  } else {
    q = await rawQuote(symbol)
  }
  const fx = await fxToKrw(q.currency)
  return { ...q, symbol, fx, priceKrw: q.price * fx, prevCloseKrw: q.prevClose * fx }
}

async function search(query: string) {
  const q = String(query ?? '').trim().slice(0, 40)
  if (!q) return []
  return cached(`s:${q}`, 60_000, async () => {
    const url = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=12&newsCount=0`
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } })
    if (!res.ok) return []
    const body = await res.json()
    return (body?.quotes ?? [])
      .filter((x: { quoteType?: string }) => x.quoteType === 'EQUITY' || x.quoteType === 'ETF')
      .map((x: Record<string, string>) => ({
        symbol: x.symbol,
        name: x.longname || x.shortname || x.symbol,
        exchange: x.exchDisp || x.exchange || '',
      }))
  })
}

const HISTORY_RANGES: Record<string, [string, string]> = {
  '1d': ['1d', '5m'],
  '1mo': ['1mo', '1d'],
  '6mo': ['6mo', '1d'],
  '1y': ['1y', '1wk'],
}

async function history(symbolIn: string, rangeKey: string) {
  const symbol = normalizeSymbol(symbolIn)
  const [range, interval] = HISTORY_RANGES[rangeKey] ?? HISTORY_RANGES['1mo']
  return cached(`h:${symbol}:${range}`, range === '1d' ? 60_000 : 600_000, async () => {
    const r = await fetchChart(symbol, range, interval)
    const ts: number[] = r.timestamp ?? []
    const closes: (number | null)[] = r.indicators?.quote?.[0]?.close ?? []
    const points = ts
      .map((t, i) => ({ t: t * 1000, c: closes[i] }))
      .filter((p) => typeof p.c === 'number')
    return { symbol, points }
  })
}

// ---------- 게임 ----------

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('')

async function hashPin(playerId: string, pin: string) {
  const data = new TextEncoder().encode(`stock-battle:${playerId}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

function validateNickname(nickname: unknown) {
  const n = String(nickname ?? '').trim()
  if (n.length < 1 || n.length > 12) throw new UserError('닉네임은 1~12자로 입력하세요')
  return n
}

function validatePin(pin: unknown) {
  const p = String(pin ?? '')
  if (!/^\d{4}$/.test(p)) throw new UserError('PIN은 숫자 4자리입니다')
  return p
}

async function joinRoom({ code, nickname, pin }: Record<string, unknown>) {
  const nick = validateNickname(nickname)
  const p = validatePin(pin)
  const roomCode = String(code ?? '').trim().toUpperCase()

  const { data: room } = await admin.from('sg_rooms').select('*').eq('code', roomCode).maybeSingle()
  if (!room) throw new UserError('방을 찾을 수 없습니다. 코드를 확인하세요')

  const { data: existing } = await admin
    .from('sg_players')
    .select('*')
    .eq('room_id', room.id)
    .eq('nickname', nick)
    .maybeSingle()

  if (existing) {
    // 같은 닉네임 → PIN 이 맞으면 재로그인
    const { data: secret } = await admin
      .from('sg_player_secrets')
      .select('token, pin_hash')
      .eq('player_id', existing.id)
      .single()
    if (!secret || secret.pin_hash !== (await hashPin(existing.id, p))) {
      throw new UserError('이미 사용 중인 닉네임이거나 PIN이 틀렸습니다')
    }
    return { room, player: existing, token: secret.token }
  }

  if (room.ends_at && new Date(room.ends_at) < new Date()) {
    throw new UserError('이미 종료된 게임입니다')
  }

  const { data: player, error } = await admin
    .from('sg_players')
    .insert({ room_id: room.id, nickname: nick, cash: room.starting_cash })
    .select()
    .single()
  if (error) throw new UserError('참가에 실패했습니다. 다른 닉네임을 써보세요')

  const { data: secret, error: secretError } = await admin
    .from('sg_player_secrets')
    .insert({ player_id: player.id, pin_hash: await hashPin(player.id, p) })
    .select('token')
    .single()
  if (secretError) {
    await admin.from('sg_players').delete().eq('id', player.id)
    throw new Error(secretError.message)
  }
  return { room, player, token: secret.token }
}

async function createRoom(body: Record<string, unknown>) {
  const name = String(body.name ?? '').trim().slice(0, 30) || '모의투자 대결'
  const startingCash = Number(body.startingCash)
  if (!Number.isFinite(startingCash) || startingCash < 1_000_000 || startingCash > 10_000_000_000) {
    throw new UserError('시작 자금은 100만원 ~ 100억원 사이여야 합니다')
  }
  const days = Number(body.durationDays ?? 0)
  if (!Number.isFinite(days) || days < 0 || days > 365) throw new UserError('기간이 올바르지 않습니다')
  validateNickname(body.nickname)
  validatePin(body.pin)

  const endsAt = days > 0 ? new Date(Date.now() + days * 86_400_000).toISOString() : null
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode()
    const { error } = await admin
      .from('sg_rooms')
      .insert({ code, name, starting_cash: startingCash, ends_at: endsAt })
    if (!error) return joinRoom({ code, nickname: body.nickname, pin: body.pin })
    if (error.code !== '23505') throw new Error(error.message)
  }
  throw new Error('방 코드 생성 실패')
}

async function trade({ token, symbol, side, qty, name }: Record<string, unknown>) {
  if (side !== 'buy' && side !== 'sell') throw new UserError('잘못된 주문 유형입니다')
  const quantity = Number(qty)
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 100_000_000) {
    throw new UserError('수량은 1주 이상의 정수여야 합니다')
  }
  const { data: secret } = await admin
    .from('sg_player_secrets')
    .select('player_id')
    .eq('token', String(token ?? ''))
    .maybeSingle()
  if (!secret) throw new UserError('로그인 정보가 만료되었습니다. 다시 참가해주세요')

  const quote = await getQuote(String(symbol ?? ''))
  // 표시용 이름(한글명)은 클라이언트 값을 허용, 없으면 야후 이름
  const displayName = String(name ?? '').trim().slice(0, 40) || quote.name

  const { data, error } = await admin.rpc('sg_execute_trade', {
    p_player: secret.player_id,
    p_symbol: quote.symbol,
    p_name: displayName,
    p_currency: quote.currency,
    p_side: side,
    p_qty: quantity,
    p_price: quote.price,
    p_fx: quote.fx,
  })
  if (error) throw new UserError(error.message)
  return { result: data, quote }
}

// ---------- 라우터 ----------

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  try {
    const body = await req.json()
    switch (body.action) {
      case 'quote': {
        const symbols: string[] = Array.isArray(body.symbols) ? body.symbols.slice(0, 50) : []
        const settled = await Promise.allSettled(symbols.map((s) => getQuote(s)))
        const quotes: Record<string, Quote> = {}
        const errors: Record<string, string> = {}
        settled.forEach((r, i) => {
          if (r.status === 'fulfilled') quotes[symbols[i]] = r.value
          else errors[symbols[i]] = String(r.reason?.message ?? r.reason)
        })
        return json({ quotes, errors })
      }
      case 'search':
        return json({ results: await search(body.query) })
      case 'history':
        return json(await history(body.symbol, body.range))
      case 'createRoom':
        return json(await createRoom(body))
      case 'joinRoom':
        return json(await joinRoom(body))
      case 'trade':
        return json(await trade(body))
      default:
        return json({ error: '알 수 없는 요청입니다' }, 400)
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    return json({ error: message }, e instanceof UserError ? 400 : 500)
  }
})
