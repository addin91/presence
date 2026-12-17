import { useState } from 'react'
import { DAYS, hhmm } from '../lib'

export default function Seances({ data, act }) {
  const [g, setG] = useState('')
  const [d, setD] = useState('1')
  const [t, setT] = useState('18:00')
  const gid = g || data.groups[0]?.id

  return (
    <>
      <div className="card"><h2>Nouvelle séance</h2>
        <div className="row" style={{ marginTop: 8 }}>
          <label>Groupe<select value={gid || ''} onChange={(e) => setG(e.target.value)}>{data.groups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label>Jour<select value={d} onChange={(e) => setD(e.target.value)}>{[1, 2, 3, 4, 5, 6, 0].map((n) => <option key={n} value={n}>{DAYS[n]}</option>)}</select></label>
          <label>Heure<input type="time" value={t} onChange={(e) => setT(e.target.value)} /></label>
          <button className="b red" disabled={!gid || !t} onClick={() => act.addSession(gid, +d, t)}>Ajouter</button>
        </div>
      </div>
      {data.groups.map((gr) => {
        const l = data.sessions.filter((s) => s.group_id === gr.id && s.active).sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7) || (a.start_time < b.start_time ? -1 : 1))
        return (
          <div className="card" key={gr.id}><h3>{gr.name}</h3>
            {l.length ? l.map((s) => (
              <span className="chip" key={s.id} style={{ margin: '8px 6px 0 0' }}>{DAYS[s.weekday]} {hhmm(s.start_time)}
                <button aria-label="Supprimer" onClick={() => window.confirm('Retirer ce créneau ? L’historique est conservé.') && act.updateSession(s.id, { active: false })}>×</button>
              </span>
            )) : <p className="mute">Aucune séance affectée.</p>}
          </div>
        )
      })}
    </>
  )
}
