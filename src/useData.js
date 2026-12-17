import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { akey } from './lib'

// Données en cache local + file d'attente d'écritures : l'appli reste utilisable hors ligne.
const CACHE = 'tkd-cache-v1'
const QUEUE = 'tkd-queue-v1'
const EMPTY = { groups: [], athletes: [], sessions: [], att: {}, occ: {} }

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* quota */ } }

async function fetchAll(table, order) {
  const out = []
  for (let from = 0; ; from += 1000) {
    let q = supabase.from(table).select('*')
    order.forEach((c) => { q = q.order(c) })
    const { data, error } = await q.range(from, from + 999)
    if (error) throw error
    out.push(...data)
    if (data.length < 1000) break
  }
  return out
}

const run = (op) => {
  const t = supabase.from(op.table)
  if (op.kind === 'update') return t.update(op.row).eq('id', op.id)
  return t.upsert(op.row, { onConflict: op.onConflict, ignoreDuplicates: !!op.ignore })
}
const isNetwork = (e) => !navigator.onLine || /fetch|network|load failed/i.test(e.message || '')

const normalize = (r) => ({
  session_id: r.session_id,
  date: r.date,
  athlete_id: r.athlete_id,
  status: r.status,
  late_minutes: r.status === 'late' ? r.late_minutes || 10 : null,
  justified: r.status === 'absent' ? r.justified ?? false : null,
  note: r.note || null
})

export function useData() {
  const [data, setData] = useState(() => ({ ...EMPTY, ...load(CACHE, {}) }))
  const [pending, setPending] = useState(() => load(QUEUE, []).length)
  const [online, setOnline] = useState(navigator.onLine)
  const [error, setError] = useState(null)
  const ref = useRef(data)
  ref.current = data
  const flushing = useRef(false)

  const apply = useCallback((fn) => setData((d) => {
    const n = { ...d, ...fn(d) }
    store(CACHE, n)
    return n
  }), [])

  const flush = useCallback(async () => {
    if (flushing.current) return
    flushing.current = true
    try {
      for (;;) {
        const q = load(QUEUE, [])
        if (!q.length) break
        const { error: err } = await run(q[0])
        if (err && isNetwork(err)) break // on réessaiera au retour du réseau
        if (err) setError('Enregistrement refusé : ' + err.message)
        const cur = load(QUEUE, [])
        cur.shift()
        store(QUEUE, cur)
        setPending(cur.length)
      }
    } finally { flushing.current = false }
  }, [])

  const refresh = useCallback(async () => {
    await flush()
    if (load(QUEUE, []).length) return // des écritures sont en attente : ne pas écraser le local
    try {
      const [groups, athletes, sessions, att, occ] = await Promise.all([
        fetchAll('groups', ['position']),
        fetchAll('athletes', ['created_at', 'id']),
        fetchAll('sessions', ['weekday', 'start_time', 'id']),
        fetchAll('attendance', ['date', 'session_id', 'athlete_id']),
        fetchAll('session_occurrences', ['date', 'session_id'])
      ])
      if (load(QUEUE, []).length) return
      const n = {
        groups, athletes, sessions,
        att: Object.fromEntries(att.map((r) => [akey(r.session_id, r.date, r.athlete_id), r])),
        occ: Object.fromEntries(occ.map((r) => [`${r.session_id}|${r.date}`, r]))
      }
      store(CACHE, n)
      setData(n)
    } catch { /* hors ligne : on garde le cache */ }
  }, [flush])

  useEffect(() => {
    refresh()
    const on = () => { setOnline(true); refresh() }
    const off = () => setOnline(false)
    const vis = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [refresh])

  const enqueue = (op) => {
    const q = load(QUEUE, [])
    q.push(op)
    store(QUEUE, q)
    setPending(q.length)
    flush()
  }

  const ensureOcc = (sid, date) => {
    const k = `${sid}|${date}`
    if (ref.current.occ[k]) return
    apply((d) => ({ occ: { ...d.occ, [k]: { session_id: sid, date, note: null } } }))
    enqueue({ kind: 'upsert', table: 'session_occurrences', row: { session_id: sid, date }, onConflict: 'session_id,date', ignore: true })
  }

  const setAtt = (sid, date, aid, patch) => {
    ensureOcc(sid, date)
    const k = akey(sid, date, aid)
    const row = normalize({ ...(ref.current.att[k] || {}), ...patch, session_id: sid, date, athlete_id: aid })
    apply((d) => ({ att: { ...d.att, [k]: row } }))
    enqueue({ kind: 'upsert', table: 'attendance', row, onConflict: 'session_id,date,athlete_id' })
  }

  const act = {
    setAtt,
    markAllPresent: (sid, date, athletes) =>
      athletes.forEach((a) => { if (!ref.current.att[akey(sid, date, a.id)]) setAtt(sid, date, a.id, { status: 'present' }) }),
    setSessionNote: (sid, date, note) => {
      ensureOcc(sid, date)
      const k = `${sid}|${date}`
      apply((d) => ({ occ: { ...d.occ, [k]: { ...d.occ[k], session_id: sid, date, note } } }))
      enqueue({ kind: 'upsert', table: 'session_occurrences', row: { session_id: sid, date, note: note || null }, onConflict: 'session_id,date' })
    },
    addAthlete: (first_name, group_id) => {
      const row = { id: crypto.randomUUID(), first_name: first_name.trim(), group_id, active: true }
      apply((d) => ({ athletes: [...d.athletes, row] }))
      enqueue({ kind: 'upsert', table: 'athletes', row, onConflict: 'id' })
    },
    updateAthlete: (id, patch) => {
      apply((d) => ({ athletes: d.athletes.map((a) => (a.id === id ? { ...a, ...patch } : a)) }))
      enqueue({ kind: 'update', table: 'athletes', id, row: patch })
    },
    addSession: (group_id, weekday, start_time) => {
      const row = { id: crypto.randomUUID(), group_id, weekday, start_time, active: true }
      apply((d) => ({ sessions: [...d.sessions, row] }))
      enqueue({ kind: 'upsert', table: 'sessions', row, onConflict: 'id' })
    },
    updateSession: (id, patch) => {
      apply((d) => ({ sessions: d.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))
      enqueue({ kind: 'update', table: 'sessions', id, row: patch })
    }
  }

  return { ...data, pending, online, error, clearError: () => setError(null), act }
}
