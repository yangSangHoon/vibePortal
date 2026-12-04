export const won = (n) =>
  n == null || Number.isNaN(n) ? '-' : `${Math.round(n).toLocaleString('ko-KR')}원`

// 억/만 단위 축약 (예: 1억 2,345만원)
export function wonShort(n) {
  if (n == null || Number.isNaN(n)) return '-'
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(Math.round(n))
  const eok = Math.floor(abs / 1e8)
  const man = Math.floor((abs % 1e8) / 1e4)
  if (eok > 0) return `${sign}${eok.toLocaleString('ko-KR')}억${man ? ` ${man.toLocaleString('ko-KR')}만` : ''}원`
  if (man > 0) return `${sign}${man.toLocaleString('ko-KR')}만원`
  return `${sign}${abs.toLocaleString('ko-KR')}원`
}

export function price(n, currency) {
  if (n == null || Number.isNaN(n)) return '-'
  if (currency === 'KRW') return `${Math.round(n).toLocaleString('ko-KR')}원`
  const symbol = { USD: '$', JPY: '¥', EUR: '€', GBP: '£', HKD: 'HK$', CNY: '¥' }[currency]
  const digits = currency === 'JPY' ? 0 : 2
  const text = n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return symbol ? `${symbol}${text}` : `${text} ${currency}`
}

export const pct = (r) =>
  r == null || Number.isNaN(r) ? '-' : `${r > 0 ? '+' : ''}${(r * 100).toFixed(2)}%`

export const signed = (n) => (n > 0 ? `+${won(n)}` : won(n))

// 한국식: 상승 빨강 / 하락 파랑
export const tone = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : 'flat')

export function timeAgo(iso) {
  const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (sec < 60) return '방금'
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`
  if (sec < 86400) return `${Math.floor(sec / 3600)}시간 전`
  return new Date(iso).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

export function remaining(endsAt) {
  if (!endsAt) return '기간 무제한'
  const ms = new Date(endsAt).getTime() - Date.now()
  if (ms <= 0) return '게임 종료'
  const d = Math.floor(ms / 86400000)
  const h = Math.floor((ms % 86400000) / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  if (d > 0) return `${d}일 ${h}시간 남음`
  if (h > 0) return `${h}시간 ${m}분 남음`
  return `${m}분 남음`
}
