import { useState } from 'react'

function AddAthlete({ onAdd }) {
  const [v, setV] = useState('')
  const go = () => { if (v.trim()) { onAdd(v); setV('') } }
  return (
    <div className="row"><label><input value={v} maxLength={40} placeholder="Prénom (sans nom de famille)" onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && go()} /></label><button className="b" onClick={go}>Ajouter</button></div>
  )
}

export default function Groupes({ data, act, onOpen }) {
  return data.groups.map((g) => {
    const l = data.athletes.filter((a) => a.group_id === g.id && a.active).sort((a, b) => a.first_name.localeCompare(b.first_name, 'fr'))
    return (
      <div className="card" key={g.id}>
        <h2>{g.name} <span className="mute small">{l.length} athlètes</span></h2>
        <div className="chips">{l.map((a) => <button key={a.id} className="chip" onClick={() => onOpen(a.id)}>{a.first_name}</button>)}</div>
        <AddAthlete onAdd={(n) => act.addAthlete(n, g.id)} />
      </div>
    )
  })
}
