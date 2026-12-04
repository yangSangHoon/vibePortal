import { useState } from 'react'
import { api, sessions } from './api'

const CASH_OPTIONS = [
  [10_000_000, '1,000만원'],
  [100_000_000, '1억원'],
  [1_000_000_000, '10억원'],
]
const DURATION_OPTIONS = [
  [7, '1주일'],
  [14, '2주일'],
  [30, '1개월'],
  [90, '3개월'],
  [0, '무제한'],
]

function toSession({ room, player, token }) {
  return { code: room.code, roomName: room.name, playerId: player.id, nickname: player.nickname, token }
}

export default function Lobby({ onEnter }) {
  const inviteCode = new URLSearchParams(location.search).get('room')?.toUpperCase() || ''
  const [mode, setMode] = useState(inviteCode ? 'join' : 'create')
  const [form, setForm] = useState({
    name: '',
    startingCash: 100_000_000,
    durationDays: 14,
    code: inviteCode,
    nickname: '',
    pin: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(() => sessions.list())

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res =
        mode === 'create'
          ? await api.createRoom({
              name: form.name,
              startingCash: Number(form.startingCash),
              durationDays: Number(form.durationDays),
              nickname: form.nickname,
              pin: form.pin,
            })
          : await api.joinRoom({ code: form.code, nickname: form.nickname, pin: form.pin })
      onEnter(toSession(res))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sb-lobby">
      <div className="sb-hero">
        <div className="sb-logo">📈</div>
        <h1>주식 배틀</h1>
        <p>실제 시세로 가상 투자하고, 친구들과 수익률로 승부하세요</p>
      </div>

      {saved.length > 0 && (
        <section className="sb-card">
          <h2>참가 중인 방</h2>
          <ul className="sb-saved">
            {saved.map((s) => (
              <li key={s.code}>
                <button className="sb-saved-enter" onClick={() => onEnter(s)}>
                  <strong>{s.roomName}</strong>
                  <span>
                    {s.nickname} · {s.code}
                  </span>
                </button>
                <button
                  className="sb-icon-btn"
                  title="목록에서 지우기"
                  onClick={() => {
                    sessions.remove(s.code)
                    setSaved(sessions.list())
                  }}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="sb-card">
        <div className="sb-segment">
          <button className={mode === 'create' ? 'active' : ''} onClick={() => setMode('create')}>
            방 만들기
          </button>
          <button className={mode === 'join' ? 'active' : ''} onClick={() => setMode('join')}>
            참가하기
          </button>
        </div>

        <form onSubmit={submit} className="sb-form">
          {mode === 'create' ? (
            <>
              <label>
                방 이름
                <input value={form.name} onChange={set('name')} placeholder="예) 우리 팀 투자왕" maxLength={30} />
              </label>
              <div className="sb-row">
                <label>
                  시작 자금
                  <select value={form.startingCash} onChange={set('startingCash')}>
                    {CASH_OPTIONS.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  게임 기간
                  <select value={form.durationDays} onChange={set('durationDays')}>
                    {DURATION_OPTIONS.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          ) : (
            <label>
              방 코드
              <input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="6자리 코드"
                maxLength={6}
                required
                className="sb-code-input"
              />
            </label>
          )}

          <div className="sb-row">
            <label>
              닉네임
              <input value={form.nickname} onChange={set('nickname')} maxLength={12} required placeholder="최대 12자" />
            </label>
            <label>
              PIN (숫자 4자리)
              <input
                value={form.pin}
                onChange={(e) => setForm((f) => ({ ...f, pin: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                inputMode="numeric"
                type="password"
                required
                pattern="\d{4}"
                placeholder="••••"
              />
            </label>
          </div>
          <p className="sb-hint">같은 닉네임 + PIN으로 다른 기기에서도 이어서 할 수 있어요.</p>

          {error && <p className="sb-error">{error}</p>}

          <button className="sb-primary" disabled={busy}>
            {busy ? '잠시만요…' : mode === 'create' ? '방 만들고 시작하기' : '참가하기'}
          </button>
        </form>
      </section>

      <footer className="sb-footer">
        시세: Yahoo Finance (거래소에 따라 지연될 수 있음) · 가상 투자 게임이며 실제 거래가 아닙니다
      </footer>
    </div>
  )
}
