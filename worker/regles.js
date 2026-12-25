// Règles d'accès du serveur de secours : copie fidèle des politiques Supabase (voir supabase/migrations).
// Tout part de « qui es-tu » (uid) ; sans appartenance à l'équipe, rien n'est visible.
const TABLES = ["teams", "members", "events", "convocations", "messages", "message_reactions", "competitions", "comp_teams", "comp_matches"];
export const vide = () => ({ ...Object.fromEntries(TABLES.map((t) => [t, []])), classements: {}, consentements: {} });
export const STATUTS = ["presente", "absente", "incertaine", "en_attente"];

export function lisCanal(role, canal) {
  if (canal === "annonces" || canal === "equipe") return !!role;
  if (canal === "joueuses") return ["coach", "arbitre", "joueuse"].includes(role);
  if (canal === "staff") return ["coach", "arbitre"].includes(role);
  return false;
}
export const ecrisCanal = (role, canal) => (canal === "annonces" ? role === "coach" : lisCanal(role, canal));

/** Vue de la base pour une personne. */
export function vue(b, uid) {
  const moi = uid ? b.members.filter((m) => m.user_id === uid) : [];
  const role = (team) => moi.find((m) => m.team_id === team)?.role ?? null;
  const membre = (team) => moi.find((m) => m.team_id === team)?.id ?? null;
  const equipeEv = (id) => b.events.find((e) => e.id === id)?.team_id;
  const equipeComp = (id) => b.competitions.find((c) => c.id === id)?.team_id;
  const messages = () => b.messages.filter((m) => !m.deleted_at && lisCanal(role(m.team_id), m.channel));
  const tables = {
    teams: () => b.teams.filter((t) => role(t.id)),
    members_public: () => b.members.filter((m) => role(m.team_id)).map(({ email, ...m }) => m),
    events: () => b.events.filter((e) => role(e.team_id)),
    convocations: () => b.convocations.filter((c) => role(equipeEv(c.event_id))),
    messages, message_reactions: () => { const v = new Set(messages().map((m) => m.id)); return b.message_reactions.filter((r) => v.has(r.message_id)); },
    competitions: () => b.competitions.filter((c) => role(c.team_id)),
    comp_teams: () => b.comp_teams.filter((t) => role(equipeComp(t.competition_id))),
    comp_matches: () => b.comp_matches.filter((m) => role(equipeComp(m.competition_id))),
  };
  return { role, membre, equipeEv, equipeComp, tables };
}

/** Vérifie une écriture. Renvoie l'opération à garder, ou null si elle est interdite. */
export function verifier(b, uid, op, maintenant = Date.now()) {
  const v = vue(b, uid);
  if (op.type === "message") {
    const body = String(op.body ?? "").trim();
    if (!body || body.length > 4000 || !ecrisCanal(v.role(op.team_id), op.channel)) return null;
    return { type: "message", id: op.id, team_id: op.team_id, channel: op.channel, body, membre: v.membre(op.team_id) };
  }
  if (op.type === "retrait") {
    const m = b.messages.find((x) => x.id === op.id); if (!m || m.deleted_at || !lisCanal(v.role(m.team_id), m.channel)) return null;
    return m.author_member_id === v.membre(m.team_id) || v.role(m.team_id) === "coach" ? { type: "retrait", id: m.id } : null;
  }
  if (op.type === "reaction" || op.type === "dereaction") {
    const m = v.tables.messages().find((x) => x.id === op.message_id), emoji = String(op.emoji ?? "").slice(0, 8);
    return m && emoji ? { type: op.type, message_id: m.id, emoji, membre: v.membre(m.team_id) } : null;
  }
  if (op.type === "reponse") {
    const c = b.convocations.find((x) => x.id === op.id), e = c && b.events.find((x) => x.id === c.event_id);
    if (!e || !STATUTS.includes(op.status)) return null;
    const coach = v.role(e.team_id) === "coach";
    if (!coach && (c.member_id !== v.membre(e.team_id) || maintenant >= +new Date(e.starts_at))) return null;
    return { type: "reponse", id: c.id, status: op.status };
  }
  return null;
}

/** Applique une écriture acceptée sur la copie. */
export function appliquer(b, o, at) {
  if (o.type === "message" && !b.messages.some((m) => m.id === o.id)) b.messages.push({ id: o.id, team_id: o.team_id, channel: o.channel, author_member_id: o.membre, body: o.body, created_at: at, deleted_at: null });
  if (o.type === "retrait") for (const m of b.messages) if (m.id === o.id) m.deleted_at = at;
  if (o.type === "reaction" && !b.message_reactions.some((r) => r.message_id === o.message_id && r.member_id === o.membre && r.emoji === o.emoji)) b.message_reactions.push({ message_id: o.message_id, member_id: o.membre, emoji: o.emoji });
  if (o.type === "dereaction") b.message_reactions = b.message_reactions.filter((r) => !(r.message_id === o.message_id && r.member_id === o.membre && r.emoji === o.emoji));
  if (o.type === "reponse") for (const c of b.convocations) if (c.id === o.id) { c.status = o.status; c.responded_at = at; }
}

const LIENS = { home_id: "comp_teams", away_id: "comp_teams" };
function morceaux(s) { const l = []; let n = 0, d = 0; for (let i = 0; i < s.length; i++) { if (s[i] === "(") n++; if (s[i] === ")") n--; if (s[i] === "," && !n) { l.push(s.slice(d, i)); d = i + 1; } } l.push(s.slice(d)); return l.map((x) => x.trim()).filter(Boolean); }
const cmp = (a, b) => (typeof a === "number" && !isNaN(+b) ? a - +b : /^\d{4}-\d\d-\d\dT/.test(String(a)) ? +new Date(a) - +new Date(b) : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0);
function filtre(ligne, champ, expr) {
  const m = expr.match(/^(not\.)?(eq|neq|gt|gte|lt|lte|is|in)\.(.*)$/s); if (!m) throw new Error("filtre inconnu");
  const v = ligne[champ], x = m[3]; let r;
  if (m[2] === "is") r = x === "null" ? v == null : String(v) === x;
  else if (m[2] === "in") r = x.replace(/^\(|\)$/g, "").split(",").map((y) => y.replace(/^"|"$/g, "")).includes(String(v));
  else if (v == null) return false;
  else { const c = m[2] === "eq" || m[2] === "neq" ? (String(v) === x ? 0 : 1) : cmp(v, x); r = { eq: c === 0, neq: c !== 0, gt: c > 0, gte: c >= 0, lt: c < 0, lte: c <= 0 }[m[2]]; }
  return m[1] ? !r : r;
}
/** Sous-ensemble de PostgREST utilisé par l'appli. Une demande non comprise lève une erreur plutôt que de trop montrer. */
export function interroger(v, table, params) {
  if (!v.tables[table]) throw new Error("table inconnue");
  let l = v.tables[table]();
  for (const [k, x] of params) {
    if (["select", "order", "limit", "offset", "columns"].includes(k)) continue;
    if (k === "competitions.team_id" && table === "comp_matches") { l = l.filter((r) => filtre({ t: v.equipeComp(r.competition_id) }, "t", x)); continue; }
    if (!/^[a-z_]+$/.test(k)) throw new Error("filtre inconnu");
    l = l.filter((r) => filtre(r, k, x));
  }
  for (const o of (params.get("order") ?? "").split(",").filter(Boolean).reverse()) { const [c, s] = o.split("."); l = [...l].sort((a, b) => (a[c] == null ? 1 : b[c] == null ? -1 : cmp(a[c], b[c]) * (s === "desc" ? -1 : 1))); }
  l = l.slice(+(params.get("offset") ?? 0), +(params.get("offset") ?? 0) + Math.min(1000, +(params.get("limit") ?? 1000)));
  const cols = morceaux((params.get("select") ?? "*").replace(/\s/g, ""));
  return l.map((r) => {
    const s = {};
    for (const c of cols) {
      if (c === "*") { Object.assign(s, r); continue; }
      const e = c.match(/^(?:([a-z_]+):)?([a-z_]+)(?:!inner)?\((.*)\)$/s);
      if (!e) { if (!/^[a-z_]+$/.test(c)) throw new Error("colonne inconnue"); s[c] = r[c] ?? null; continue; }
      const [, alias, cible, sous] = e, champs = sous.split(",");
      const pris = (x) => (x ? Object.fromEntries(champs.map((k) => [k, x[k] ?? null])) : null);
      if (table === "messages" && cible === "message_reactions") s[alias ?? cible] = v.tables.message_reactions().filter((y) => y.message_id === r.id).map(pris);
      else if (LIENS[cible] && table === "comp_matches") s[alias ?? cible] = pris(v.tables.comp_teams().find((y) => y.id === r[cible]));
      else if (cible === "competitions" && table === "comp_matches") s[alias ?? cible] = pris(v.tables.competitions().find((y) => y.id === r.competition_id));
      else throw new Error("jointure inconnue");
    }
    return s;
  });
}
