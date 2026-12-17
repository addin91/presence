import { useMemo, useState } from 'react'

export default function Suivi({ data, onOpen }) {
  const [fg, setFg] = useState('all')
  const gname = (id) => data.groups.find((g) => g.id === id)?.name ?? '?'

  const stats = useMemo(() => {
    const m = {}
    Object.values(data.att).forEach((r) => {
      const s = (m[r.athlete_id] ??= { present: 0, late: 0, absent: 0, min: 0, just: 0 })
      s[r.status]++
      if (r.status === 'late') s.min += r.late_minutes || 0
      if (r.status === 'absent' && r.justified) s.just++
    })
    return m
  }, [data.att])

  const rows = data.athletes
    .filter((a) => a.active && (fg === 'all' || a.group_id === fg))
    .sort((a, b) => a.first_name.localeCompare(b.first_name, 'fr'))
    .map((a) => {
      const s = stats[a.id] || { present: 0, late: 0, absent: 0, min: 0, just: 0 }
      const t = s.present + s.late + s.absent
      return { a, s, t, pct: t ? Math.round(((s.present + s.late) / t) * 100) : 0 }
    })

  return (
    <>
      <div className="card"><label style={{ maxWidth: 240 }}>Groupe
        <select value={fg} onChange={(e) => setFg(e.target.value)}>
          <option value="all">Tous les groupes</option>
          {data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </label></div>
      <div className="card tw"><table>
        <thead><tr><th>Athlète</th><th>Groupe</th><th>Séances</th><th>Assiduité</th><th>Retards</th><th>Absences</th></tr></thead>
        <tbody>
          {rows.map(({ a, s, t, pct }) => (
            <tr key={a.id} className="click" onClick={() => onOpen(a.id)}>
              <td><b>{a.first_name}</b></td><td>{gname(a.group_id)}</td><td>{t}</td>
              <td><div className="bar"><i style={{ width: pct + '%' }} /></div>{pct}%</td>
              <td>{s.late}{s.min ? ` (${s.min} min)` : ''}</td>
              <td>{s.absent}{s.absent ? ` (${s.just} justifiée${s.just > 1 ? 's' : ''})` : ''}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan="6" className="empty">Aucun athlète.</td></tr>}
        </tbody>
      </table></div>
    </>
  )
}
