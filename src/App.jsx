import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useData } from './useData'
import Login from './pages/Login'
import Pointage from './pages/Pointage'
import Suivi from './pages/Suivi'
import Seances from './pages/Seances'
import Groupes from './pages/Groupes'
import Legal from './pages/Legal'
import AthleteModal from './components/AthleteModal'

const TABS = { pointage: ['Pointage', Pointage], suivi: ['Suivi', Suivi], seances: ['Séances', Seances], groupes: ['Groupes', Groupes] }

function useHash() {
  const [h, setH] = useState(location.hash)
  useEffect(() => {
    const f = () => setH(location.hash)
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return h
}

function Shell({ children, nav, right }) {
  return (
    <>
      <header>
        <div className="wrap">
          <div className="hrow"><div><h1>Feuille de présence</h1><p>Équipe compétition taekwondo</p></div>{right}</div>
          {nav}
        </div>
      </header>
      <main><div className="wrap">{children}</div></main>
    </>
  )
}

const LegalLink = () => <p className="foot"><a href="#legal">Mentions légales et informations d’utilisation</a></p>

function Main() {
  const d = useData()
  const [tab, setTab] = useState('pointage')
  const [open, setOpen] = useState(null)
  const View = TABS[tab][1]
  return (
    <Shell
      right={<button className="b" onClick={() => supabase.auth.signOut()}>Déconnexion</button>}
      nav={<nav>{Object.entries(TABS).map(([k, [l]]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</nav>}
    >
      {(!d.online || d.pending > 0) && (
        <div className="sync">{d.online ? 'Synchronisation…' : 'Hors ligne'} {d.pending > 0 && `– ${d.pending} modification(s) en attente`}</div>
      )}
      {d.error && <div className="toast" onClick={d.clearError}>{d.error} (toucher pour fermer)</div>}
      <View data={d} act={d.act} onOpen={setOpen} />
      <LegalLink />
      {open && <AthleteModal id={open} data={d} act={d.act} onClose={() => setOpen(null)} />}
    </Shell>
  )
}

export default function App() {
  const hash = useHash()
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(() => { try { return JSON.parse(localStorage.getItem('tkd-profile')) } catch { return null } })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    supabase.from('profiles').select('id,approved,role,full_name').eq('id', session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (error) return // hors ligne : on garde le profil en cache
        const p = data || { id: session.user.id, approved: false }
        localStorage.setItem('tkd-profile', JSON.stringify(p))
        setProfile(p)
      })
  }, [session])

  if (hash === '#legal') return <Legal />
  if (session === undefined) return <p className="empty">Chargement…</p>
  if (!session) return <Login />
  if (!profile || profile.id !== session.user.id || !profile.approved) {
    return (
      <Shell right={<button className="b" onClick={() => supabase.auth.signOut()}>Déconnexion</button>}>
        <div className="card"><h2>Compte en attente de validation</h2>
          <p>Votre compte doit être validé par l’administrateur avant de pouvoir accéder aux données.</p></div>
        <LegalLink />
      </Shell>
    )
  }
  return <Main />
}
