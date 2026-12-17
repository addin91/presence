import { useEffect, useState } from 'react'
import { STATUS, CLS, fmtDate } from '../lib'

export default function AthleteModal({ id, data, act, onClose }) {
  const a = data.athletes.find((x) => x.id === id)
  const [name, setName] = useState(a?.first_name || '')
  const [grp, setGrp] = useState(a?.group_id || '')
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onClose])
  if (!a) return null

  const gname = (gid) => data.groups.find((g) => g.id === gid)?.name ?? '?'
  const hist = Object.values(data.att).filter((r) => r.athlete_id === id).sort((x, y) => (x.date < y.date ? 1 : -1))
  const c = { present: 0, late: 0, absent: 0, min: 0 }
  hist.forEach((r) => { c[r.status]++; if (r.status === 'late') c.min += r.late_minutes || 0 })
  const pct = hist.length ? Math.round(((c.present + c.late) / hist.length) * 100) : 0

  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Détail de ${a.first_name}`}>
        <div className="mhead"><div><h2 style={{ fontSize: 32 }}>{a.first_name}</h2><span className="mute">{gname(a.group_id)}</span></div>
          <button className="b" onClick={onClose}>Fermer</button></div>

        <div className="row" style={{ margin: '14px 0 4px' }}>
          <label>Prénom<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
          <label>Groupe<select value={grp} onChange={(e) => setGrp(e.target.value)}>{data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
          <button className="b red" disabled={!name.trim()} onClick={() => act.updateAthlete(id, { first_name: name.trim(), group_id: grp })}>Enregistrer</button>
        </div>

        <div className="sum">
          <span className="pill">{pct}% d’assiduité</span>
          <span className="pill p">{c.present} présences</span>
          <span className="pill l">{c.late} retards{c.min ? ` (${c.min} min)` : ''}</span>
          <span className="pill a">{c.absent} absences</span>
        </div>

        {hist.map((r) => (
          <div className="hist" key={r.session_id + r.date}>
            <div><b>{fmtDate(r.date)}</b>
              <small>{gname(data.sessions.find((s) => s.id === r.session_id)?.group_id)}</small>
              {r.note && <small>Remarque : {r.note}</small>}</div>
            <span className={`pill ${CLS[r.status]}`}>{STATUS[r.status]}
              {r.status === 'late' && ` ${r.late_minutes} min`}
              {r.status === 'absent' && (r.justified ? ' justifiée' : ' non justifiée')}</span>
          </div>
        ))}
        {!hist.length && <div className="empty">Aucune séance pointée pour le moment.</div>}

        <p className="foot"><button className="b" onClick={() => {
          if (window.confirm(`Retirer ${a.first_name} de l’équipe ? Son historique de la saison reste consultable jusqu’à la purge de fin de saison.`)) { act.updateAthlete(id, { active: false }); onClose() }
        }}>Retirer l’athlète de l’équipe</button></p>
      </div>
    </div>
  )
}
