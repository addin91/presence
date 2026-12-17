import { useMemo, useState } from 'react'
import { MINS, STATUS, CLS, DAYS, todayParis, weekday, hhmm, akey } from '../lib'

function NoteInput({ value, disabled, placeholder, onSave }) {
  const [v, setV] = useState(value)
  return <input value={v} disabled={disabled} placeholder={placeholder} maxLength={300}
    onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && onSave(v)} />
}

export default function Pointage({ data, act }) {
  const today = todayParis()
  const [date, setDate] = useState(today)
  const [sid, setSid] = useState(null)
  const ro = date !== today // seule la séance du jour est modifiable
  const dow = weekday(date)
  const dayName = DAYS[dow].toLowerCase()
  const gname = (id) => data.groups.find((g) => g.id === id)?.name ?? '?'

  const list = useMemo(
    () => data.sessions.filter((s) => s.weekday === dow && (s.active || ro)).sort((a, b) => (a.start_time < b.start_time ? -1 : 1)),
    [data.sessions, dow, ro]
  )
  const se = list.find((s) => s.id === sid) || list[0]

  const ath = se
    ? data.athletes
        .filter((a) => a.group_id === se.group_id && (a.active || data.att[akey(se.id, date, a.id)]))
        .sort((a, b) => a.first_name.localeCompare(b.first_name, 'fr'))
    : []
  const rec = (a) => data.att[akey(se.id, date, a.id)]
  const c = { present: 0, late: 0, absent: 0, none: 0 }
  ath.forEach((a) => { const r = rec(a); r ? c[r.status]++ : c.none++ })

  return (
    <>
      <div className="card"><div className="row">
        <label>Date<input type="date" max={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
        <label>Séance du {dayName}
          <select value={se?.id || ''} disabled={!list.length} onChange={(e) => setSid(e.target.value)}>
            {list.map((s) => <option key={s.id} value={s.id}>{gname(s.group_id)} – {hhmm(s.start_time)}</option>)}
          </select>
        </label>
      </div></div>

      {ro && <div className="card ro">Consultation seule : seules les séances d’aujourd’hui sont modifiables.</div>}
      {!se && <div className="empty">Aucune séance prévue ce {dayName}.</div>}

      {se && (
        <>
          <div className="sum">
            <span className="pill p">{c.present} présents</span>
            <span className="pill l">{c.late} en retard</span>
            <span className="pill a">{c.absent} absents</span>
            {c.none > 0 && <span className="pill">{c.none} à pointer</span>}
            {!ro && <button className="b" style={{ marginLeft: 'auto' }} onClick={() => act.markAllPresent(se.id, date, ath)}>Tout le monde présent</button>}
          </div>

          {ath.map((a) => {
            const r = rec(a); const st = r?.status
            return (
              <div key={a.id} className={`card ath ${st ? CLS[st] : ''}`}>
                <div className="top">
                  <h3>{a.first_name}</h3>
                  <div className="seg">
                    {Object.entries(STATUS).map(([k, l]) => (
                      <button key={k} className={`${CLS[k]} ${st === k ? 'on' : ''}`} disabled={ro}
                        onClick={() => act.setAtt(se.id, date, a.id, { status: k })}>{l}</button>
                    ))}
                  </div>
                </div>
                {st === 'late' && (
                  <div className="mins">Retard de {MINS.map((m) => (
                    <button key={m} className={r.late_minutes === m ? 'on' : ''} disabled={ro}
                      onClick={() => act.setAtt(se.id, date, a.id, { late_minutes: m })}>{m} min</button>
                  ))}</div>
                )}
                {st === 'absent' && (
                  <div className="mins ab">Absence {[[true, 'Justifiée'], [false, 'Non justifiée']].map(([v, l]) => (
                    <button key={l} className={r.justified === v ? 'on' : ''} disabled={ro}
                      onClick={() => act.setAtt(se.id, date, a.id, { justified: v })}>{l}</button>
                  ))}</div>
                )}
                <NoteInput value={r?.note || ''} disabled={ro || !st}
                  placeholder={!st ? 'Choisissez d’abord un statut' : ro ? 'Aucune remarque' : 'Remarque (sans information de santé)'}
                  onSave={(v) => act.setAtt(se.id, date, a.id, { note: v })} />
              </div>
            )
          })}

          <div className="card"><label>Remarques sur la séance
            <textarea key={se.id + date} defaultValue={data.occ[`${se.id}|${date}`]?.note || ''} readOnly={ro} maxLength={1000}
              placeholder="Contenu travaillé, ambiance, points à revoir…"
              onBlur={(e) => e.target.value !== (data.occ[`${se.id}|${date}`]?.note || '') && act.setSessionNote(se.id, date, e.target.value)} />
          </label></div>
        </>
      )}
    </>
  )
}
