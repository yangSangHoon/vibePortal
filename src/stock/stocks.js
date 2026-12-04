// 한글 이름으로 바로 찾을 수 있는 인기 종목 (야후 파이낸스 심볼)
export const POPULAR_STOCKS = [
  { symbol: '005930.KS', name: '삼성전자', market: 'KOSPI' },
  { symbol: '000660.KS', name: 'SK하이닉스', market: 'KOSPI' },
  { symbol: '373220.KS', name: 'LG에너지솔루션', market: 'KOSPI' },
  { symbol: '207940.KS', name: '삼성바이오로직스', market: 'KOSPI' },
  { symbol: '005380.KS', name: '현대차', market: 'KOSPI' },
  { symbol: '000270.KS', name: '기아', market: 'KOSPI' },
  { symbol: '012450.KS', name: '한화에어로스페이스', market: 'KOSPI' },
  { symbol: '329180.KS', name: 'HD현대중공업', market: 'KOSPI' },
  { symbol: '042660.KS', name: '한화오션', market: 'KOSPI' },
  { symbol: '034020.KS', name: '두산에너빌리티', market: 'KOSPI' },
  { symbol: '068270.KS', name: '셀트리온', market: 'KOSPI' },
  { symbol: '035420.KS', name: 'NAVER', market: 'KOSPI' },
  { symbol: '035720.KS', name: '카카오', market: 'KOSPI' },
  { symbol: '105560.KS', name: 'KB금융', market: 'KOSPI' },
  { symbol: '055550.KS', name: '신한지주', market: 'KOSPI' },
  { symbol: '005490.KS', name: 'POSCO홀딩스', market: 'KOSPI' },
  { symbol: '051910.KS', name: 'LG화학', market: 'KOSPI' },
  { symbol: '006400.KS', name: '삼성SDI', market: 'KOSPI' },
  { symbol: '066570.KS', name: 'LG전자', market: 'KOSPI' },
  { symbol: '012330.KS', name: '현대모비스', market: 'KOSPI' },
  { symbol: '028260.KS', name: '삼성물산', market: 'KOSPI' },
  { symbol: '017670.KS', name: 'SK텔레콤', market: 'KOSPI' },
  { symbol: '030200.KS', name: 'KT', market: 'KOSPI' },
  { symbol: '323410.KS', name: '카카오뱅크', market: 'KOSPI' },
  { symbol: '259960.KS', name: '크래프톤', market: 'KOSPI' },
  { symbol: '352820.KS', name: '하이브', market: 'KOSPI' },
  { symbol: '196170.KQ', name: '알테오젠', market: 'KOSDAQ' },
  { symbol: '247540.KQ', name: '에코프로비엠', market: 'KOSDAQ' },
  { symbol: '086520.KQ', name: '에코프로', market: 'KOSDAQ' },
  { symbol: '069500.KS', name: 'KODEX 200', market: 'ETF' },
  { symbol: 'AAPL', name: '애플', market: 'NASDAQ' },
  { symbol: 'MSFT', name: '마이크로소프트', market: 'NASDAQ' },
  { symbol: 'NVDA', name: '엔비디아', market: 'NASDAQ' },
  { symbol: 'GOOGL', name: '알파벳 (구글)', market: 'NASDAQ' },
  { symbol: 'AMZN', name: '아마존', market: 'NASDAQ' },
  { symbol: 'META', name: '메타', market: 'NASDAQ' },
  { symbol: 'TSLA', name: '테슬라', market: 'NASDAQ' },
  { symbol: 'NFLX', name: '넷플릭스', market: 'NASDAQ' },
  { symbol: 'AMD', name: 'AMD', market: 'NASDAQ' },
  { symbol: 'AVGO', name: '브로드컴', market: 'NASDAQ' },
  { symbol: 'PLTR', name: '팔란티어', market: 'NASDAQ' },
  { symbol: 'TSM', name: 'TSMC', market: 'NYSE' },
  { symbol: 'KO', name: '코카콜라', market: 'NYSE' },
  { symbol: 'DIS', name: '디즈니', market: 'NYSE' },
  { symbol: 'SPY', name: 'S&P500 ETF', market: 'ETF' },
  { symbol: 'QQQ', name: '나스닥100 ETF', market: 'ETF' },
]

const KOREAN_NAMES = Object.fromEntries(POPULAR_STOCKS.map((s) => [s.symbol, s.name]))
export const koreanName = (symbol, fallback) => KOREAN_NAMES[symbol] || fallback || symbol

export function searchLocal(query) {
  const q = query.trim().toLowerCase()
  if (!q) return POPULAR_STOCKS.slice(0, 12)
  return POPULAR_STOCKS.filter(
    (s) => s.name.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q),
  )
}
