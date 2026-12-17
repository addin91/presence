import { useState } from 'react'
import { supabase } from '../supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setErr('Identifiants incorrects.')
    setBusy(false)
  }

  return (
    <>
      <header><div className="wrap"><div className="hrow"><div><h1>Feuille de présence</h1><p>Équipe compétition taekwondo</p></div></div></div></header>
      <main><div className="wrap">
        <form className="card login" onSubmit={submit}>
          <h2>Connexion entraîneur</h2>
          <label>E-mail<input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label>Mot de passe<input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          {err && <p className="err">{err}</p>}
          <button className="b red" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        </form>
        <p className="foot"><a href="#legal">Mentions légales et informations d’utilisation</a></p>
      </div></main>
    </>
  )
}
