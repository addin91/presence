export const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
export const STATUS = { present: 'Présent', late: 'Retard', absent: 'Absent' }
export const CLS = { present: 'p', late: 'l', absent: 'a' }
export const MINS = [5, 10, 15, 20, 30]

// Date du jour au format AAAA-MM-JJ, fuseau Europe/Paris (même règle que le SQL)
export const todayParis = () => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date())
export const weekday = (d) => new Date(d + 'T12:00:00').getDay()
export const fmtDate = (d) =>
  new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
export const hhmm = (t) => String(t).slice(0, 5)
export const akey = (sid, date, aid) => `${sid}|${date}|${aid}`
