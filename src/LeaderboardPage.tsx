import { t } from './i18n'
import { useEffect, useRef, useState } from 'react'
import { loadBoard, type Board, type BoardRow } from './leaderboard'
import { BASE_LANGS, CODE_LANGS, EXTRA_LANGS, LANGS, isCode, type Lang } from './words'

type Props = {
  uid?: string; hasUsername: boolean; lang: Lang; duration: number; pool: number // your current test settings: the board opens on them
  onOpenProfile: (username: string) => void; onOpenFriends: () => void; onStartTest: (b: Board) => void
}

// All-time / weekly leaderboard for 15, 30 and 60 s tests. Your own row is always included, even outside the top 50.
export default function LeaderboardPage({ uid, hasUsername, lang, duration, pool, onOpenProfile, onOpenFriends, onStartTest }: Props) {
  const [b, setB] = useState<Board>({
    lang, week: false, friends: false,
    value: ([15, 30, 60].includes(duration) ? duration : 30) as Board['value'], // the board opens on the test you usually do
    pool: (pool === 1000 ? null : [200, 5000, 10000].includes(pool) ? pool : 200) as Board['pool'], // 1k is stored as no pool
  })
  const [rows, setRows] = useState<BoardRow[] | null | 'error'>(null)
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    let alive = true
    setRows(null)
    loadBoard(b).then(r => alive && setRows(r)).catch(() => alive && setRows('error'))
    return () => { alive = false }
  }, [b, uid])

  const me = Array.isArray(rows) ? rows.find(r => r.is_me) : undefined
  // the friends board shows only you when nobody you added has a result here yet
  const alone = b.friends && Array.isArray(rows) && rows.every(r => r.is_me)
  const chip = <K extends keyof Board>(k: K, v: Board[K], label: string) =>
    <button key={String(v)} className={b[k] === v ? 'on' : ''} onClick={() => setB({ ...b, [k]: v })}>{label}</button>
  const jumpToMe = () => list.current?.querySelector('.me')?.scrollIntoView({ block: 'center', behavior: 'smooth' })

  return (
    <section className="result board">
      <div className="card">
        <div className="board-head">
          <h2>{t('ranking')}</h2>
          {me && <button className="on" onClick={jumpToMe}>{t('mi lugar')} · #{me.place}</button>}
        </div>
        <p className="hint rk-sub">{t('solo cuentan los tests de tiempo de 15, 30 y 60 s, no los de palabras ni el reto diario')}</p>
        <div className="board-filters">
          <div className="seg">{chip('value', 15, '15 s')}{chip('value', 30, '30 s')}{chip('value', 60, '60 s')}</div>
          <div className="seg">
            {BASE_LANGS.map(l => <button key={l} className={(l === 'code' ? isCode(b.lang) : b.lang === l) ? 'on' : ''} onClick={() => setB({ ...b, lang: l })}>{t(LANGS[l])}</button>)}
          </div>
          <select className={`code-select ${b.lang in EXTRA_LANGS ? 'on' : ''}`} value={b.lang in EXTRA_LANGS ? b.lang : ''} aria-label={t('más idiomas')}
            onChange={e => e.target.value && setB({ ...b, lang: e.target.value as Lang })}>
            <option value="" disabled>{t('más')}</option>
            {Object.entries(EXTRA_LANGS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          {isCode(b.lang) && (
            <select className="code-select" value={b.lang} aria-label={t('lenguaje de programación')} onChange={e => setB({ ...b, lang: e.target.value as Lang })}>
              {Object.entries(CODE_LANGS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          )}
          {!isCode(b.lang) && <div className="seg">{chip('pool', 200, '200')}{chip('pool', null, '1k')}{chip('pool', 5000, '5k')}{chip('pool', 10000, '10k')}</div>}
          <div className="seg">{chip('week', false, t('siempre'))}{chip('week', true, t('esta semana'))}</div>
          {uid && <div className="seg">{chip('friends', false, t('todos'))}{chip('friends', true, t('amigos'))}</div>}
        </div>

        <div className="ranking">
          {rows === null && <p className="hint">{t('cargando ranking…')}</p>}
          {rows === 'error' && <p className="hint">{t(b.friends ? 'no se pudo cargar el ranking de amigos. Inténtalo más tarde.' : 'sin conexión: el ranking se verá cuando vuelvas a estar en línea')}</p>}
          {alone && (
            <p className="hint">{t('ninguno de tus amigos tiene un resultado en este ranking todavía.')} <button className="inline-btn" onClick={onOpenFriends}>{t('buscar amigos')}</button></p>
          )}
          {Array.isArray(rows) && !rows.length && !b.friends && (
            <p className="hint">{t('aún nadie en este ranking. ¡haz un test de {n} s y sé el primero!', { n: b.value })} <button className="on" onClick={() => onStartTest(b)}>{t('hacer un test de {n} s', { n: b.value })}</button></p>
          )}
          {Array.isArray(rows) && rows.length > 0 && (
            <ol ref={list}>
              {rows.map((r, i) => (
                <li key={r.username} className={`${r.is_me ? 'me' : ''} ${i > 0 && r.place > rows[i - 1].place + 1 ? 'gap' : ''}`}>
                  <span className="rk-place">{r.place <= 3 ? ['①', '②', '③'][r.place - 1] : r.place}</span>
                  {r.avatar_url
                    ? <img className="rk-avatar" src={r.avatar_url} alt="" referrerPolicy="no-referrer" />
                    : <span className="rk-avatar avatar">{r.username[0]}</span>}
                  <button className="rk-name" onClick={() => onOpenProfile(r.username)}>
                    {r.display_name || r.username}<small>@{r.username}</small>
                  </button>
                  <span className="rk-wpm">{r.wpm}<small> wpm</small></span>
                  <span className="rk-acc">{r.acc}%</span>
                  <span className="rk-extra" title={t('raw · consistencia · fecha')}>raw {r.raw} · {r.cons}% · {new Date(r.date).toLocaleDateString()}</span>
                </li>
              ))}
            </ol>
          )}
          {!uid && <p className="hint rk-note">{t('inicia sesión y elige un @usuario para aparecer en el ranking')}</p>}
          {uid && !hasUsername && <p className="hint rk-note">{t('elige un @usuario en tu perfil para aparecer en el ranking')}</p>}
        </div>
        <p className="hint rk-note">{t('cuentan los tests de tiempo sin puntuación, números, reglas ni «sin acentos». El servidor descarta resultados imposibles.')}</p>
      </div>
    </section>
  )
}
