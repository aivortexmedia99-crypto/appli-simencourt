// Serveur de secours de l'appli Simencourt (Cloudflare), adresses /secours/...
// Il ne sert que lorsque Supabase refuse de répondre. Il garde l'essentiel (agenda, convocations, salons, classement),
// hébergé en Europe. Jamais de santé, signalements, contacts d'urgence, absences, licences ni argent.
// La base Supabase lui envoie une copie, puis reprend et revérifie elle-même les écritures faites pendant la panne.
import { DurableObject } from "cloudflare:workers";
import { appliquer, interroger, verifier, vide, vue } from "./regles.js";

const json = (b, s = 200, h = {}) => new Response(s === 204 ? null : JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...h } });
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (t) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
const b64 = (o) => btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const brut = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const lire = (s) => JSON.parse(new TextDecoder().decode(brut(s)));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/secours/")) return env.ASSETS.fetch(req);
    if (+(req.headers.get("content-length") || 0) > 4e6) return json({ message: "Trop lourd." }, 413);
    const espace = env.CLUB.jurisdiction ? env.CLUB.jurisdiction("eu") : env.CLUB;
    try { return await espace.get(espace.idFromName("club")).fetch(req); }
    catch (e) { console.error(e); return json({ message: "Secours indisponible." }, 503); }
  },
};

export class Club extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.base = null;
    this.sql.exec(`create table if not exists copie(cle text primary key, v text);
      create table if not exists ecr(id text primary key, uid text, op text, at text, n integer);
      create table if not exists codes(mail text primary key, code text, fin integer, essais integer);
      create table if not exists sessions(jeton text primary key, uid text, fin integer);
      create table if not exists limites(cle text primary key, n integer, fin integer);`);
  }
  tout(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  cle(k) { const r = this.tout("select v from copie where cle=?", k)[0]; return r ? JSON.parse(r.v) : null; }
  poser(k, v) { this.sql.exec("insert or replace into copie values(?,?)", k, JSON.stringify(v)); }
  donnees() {
    if (this.base) return this.base;
    const b = vide(); for (const k of Object.keys(b)) b[k] = this.cle("t:" + k) ?? b[k];
    for (const e of this.tout("select op, at from ecr order by n")) appliquer(b, JSON.parse(e.op), e.at);
    return (this.base = b);
  }
  /** Compteur glissant ; vrai si la limite est dépassée. */
  trop(cle, max, duree) {
    const r = this.tout("select * from limites where cle=?", cle)[0], t = Date.now();
    if (!r || r.fin < t) { this.sql.exec("insert or replace into limites values(?,?,?)", cle, 1, t + duree); return false; }
    this.sql.exec("update limites set n=n+1 where cle=?", cle); return r.n + 1 > max;
  }
  /** Identité : session ouverte ici par code, ou vraie session Supabase dont la signature est vérifiée (jusqu'à 7 jours après expiration). */
  async qui(req) {
    const p = (req.headers.get("Authorization") || "").replace(/^Bearer /, "").split("."); if (p.length !== 3) return null;
    try {
      const c = lire(p[1]);
      if (c.iss === "secours") { const s = this.tout("select uid from sessions where jeton=? and fin>?", await sha(p[2]), Date.now())[0]; return s?.uid ?? null; }
      const h = lire(p[0]); if (h.alg !== "ES256" || c.role !== "authenticated" || !UUID.test(c.sub ?? "") || !(c.exp * 1000 > Date.now() - 7 * 864e5)) return null;
      const k = (this.cle("jwks") ?? []).find((x) => x.kid === h.kid && x.kty === "EC"); if (!k) return null;
      const cl = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: k.x, y: k.y }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
      return (await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, cl, brut(p[2]), new TextEncoder().encode(p[0] + "." + p[1]))) ? c.sub : null;
    } catch { return null; }
  }
  async code(req, b) {
    const mail = String(b.email || "").trim().toLowerCase(); if (!/^[^\s@]{1,64}@[^\s@]{1,190}$/.test(mail)) return json({ message: "Adresse invalide." }, 400);
    if (!this.env.BREVO_API_KEY) return json({ message: "La connexion de secours n'est pas encore activée." }, 503);
    const ip = req.headers.get("CF-Connecting-IP") || "?", h = await sha(mail);
    if (this.trop("ip:" + (await sha(ip)), 10, 3600e3) || this.trop("m:" + h, 3, 900e3) || this.trop("jour", 100, 864e5)) return json({ message: "Trop de demandes. Réessaie dans un quart d'heure." }, 429);
    if (this.donnees().members.some((m) => m.email === h)) {
      const n = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
      this.sql.exec("insert or replace into codes values(?,?,?,0)", h, await sha(h + n), Date.now() + 600e3);
      const r = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": this.env.BREVO_API_KEY, "content-type": "application/json" }, body: JSON.stringify({
        sender: { name: "Simencourt Féminin FC", email: this.env.EXPEDITEUR }, to: [{ email: mail }], subject: `${n} : ton code de connexion`,
        textContent: `Ton code pour l'appli Simencourt Féminin FC : ${n}\nIl marche 10 minutes. Ne le donne à personne.\nSi tu n'as rien demandé, ignore cet e-mail.` }) });
      if (!r.ok) { console.error("brevo", r.status); return json({ message: "L'e-mail n'est pas parti. Réessaie plus tard." }, 502); }
    }
    return json({ ok: true }); // même réponse si l'adresse est inconnue
  }
  async entrer(b) {
    const mail = String(b.email || "").trim().toLowerCase(), h = await sha(mail), c = this.tout("select * from codes where mail=?", h)[0], non = json({ message: "Code faux ou expiré." }, 400);
    if (!c || c.fin < Date.now() || c.essais >= 5) return non;
    this.sql.exec("update codes set essais=essais+1 where mail=?", h);
    if ((await sha(h + String(b.code || "").trim())) !== c.code) return non;
    this.sql.exec("delete from codes where mail=?", h); this.sql.exec("delete from sessions where fin<?", Date.now());
    const m = this.donnees().members.find((x) => x.email === h); if (!m) return non;
    const s = hex(crypto.getRandomValues(new Uint8Array(32))), t = Math.floor(Date.now() / 1000);
    this.sql.exec("insert into sessions values(?,?,?)", await sha(s), m.user_id, Date.now() + 30 * 864e5);
    return json({ access_token: `${b64({ alg: "none", typ: "JWT" })}.${b64({ iss: "secours", sub: m.user_id, role: "authenticated", exp: t })}.${s}`, refresh_token: "secours-" + s.slice(0, 16), token_type: "bearer", expires_in: 600, expires_at: t + 600, user: { id: m.user_id, email: mail, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: m.created_at } });
  }
  /** Appelé par la base Supabase seulement : dépose la copie, reprend les écritures en attente. */
  async synchro(req) {
    const jeton = req.headers.get("X-Secours") || ""; if (!jeton || (await sha(jeton)) !== this.env.EMPREINTE_SYNCHRO) return json({ message: "Interdit" }, 403);
    const b = await req.json();
    this.ctx.storage.transactionSync(() => {
      for (const i of b.repris ?? []) this.sql.exec("delete from ecr where id=?", String(i));
      if (b.copie) { for (const k of Object.keys(vide())) this.poser("t:" + k, b.copie[k] ?? vide()[k]); this.poser("quand", new Date().toISOString()); }
    });
    this.base = null;
    if (b.jwks !== false) try { const r = await fetch(`${this.env.SUPABASE}/auth/v1/.well-known/jwks.json`, { signal: AbortSignal.timeout(4000) }); if (r.ok) { const k = (await r.json()).keys; if (Array.isArray(k)) this.poser("jwks", k); } } catch { /* prochaine fois */ }
    return json({ ecritures: this.tout("select id, uid, op, at from ecr order by n limit 200").map((e) => ({ ...e, op: JSON.parse(e.op) })) });
  }
  ecrire(uid, op) {
    const o = verifier(this.donnees(), uid, op); if (!o) return false;
    if (this.trop("e:" + uid, 200, 3600e3)) return false;
    const at = new Date().toISOString(), id = crypto.randomUUID();
    if (o.type === "message" && this.tout("select 1 from ecr where json_extract(op,'$.type')='message' and json_extract(op,'$.id')=?", o.id).length) return true; // même envoi répété
    this.sql.exec("insert into ecr values(?,?,?,?,(select coalesce(max(n),0)+1 from ecr))", id, uid, JSON.stringify(o), at); appliquer(this.base, o, at); return true;
  }
  async fetch(req) {
    const u = new URL(req.url), q = u.searchParams, chemin = u.pathname.slice("/secours".length), M = req.method;
    if (chemin === "/synchro" && M === "POST") return this.synchro(req);
    if (chemin === "/etat") return json({ copie: !!this.cle("quand"), connexion: !!this.env.BREVO_API_KEY });
    let b = {}; if (M === "POST" || M === "PATCH") { try { b = await req.json(); } catch { return json({ message: "Demande invalide." }, 400); } if (!b || typeof b !== "object") return json({ message: "Demande invalide." }, 400); }
    if (chemin === "/code" && M === "POST") return this.code(req, b);
    if (chemin === "/entrer" && M === "POST") return this.entrer(b);
    const uid = await this.qui(req); if (!uid) return json({ message: "Session inconnue du secours." }, 401);
    if (chemin === "/sortir") { const p = (req.headers.get("Authorization") || "").split("."); this.sql.exec("delete from sessions where jeton=?", await sha(p[2] ?? "")); return json(null, 204); }
    const d = this.donnees(), v = vue(d, uid), t = chemin.match(/^\/rest\/v1\/([a-z_]+)$/)?.[1], r = chemin.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/)?.[1];
    const eq = (k) => { const x = q.get(k); return x?.startsWith("eq.") ? x.slice(3) : null; };
    if (r === "ma_version_confidentialite") return json(d.consentements[uid] ?? null);
    if (r === "classement") return v.equipeComp(b.p_competition) && v.role(v.equipeComp(b.p_competition)) ? json(d.classements[b.p_competition] ?? []) : json([]);
    if (r === "unread_counts") return json([]);
    if (r === "mark_read") return json(null, 204);
    if (!t) return json({ message: "Pas disponible sur le serveur de secours." }, 501);
    if (M === "GET") {
      let l; try { l = interroger(v, t, q); } catch { return json({ message: "Pas disponible sur le serveur de secours." }, 501); }
      if ((req.headers.get("Accept") || "").includes("vnd.pgrst.object")) return l.length === 1 ? json(l[0]) : json({ code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${l.length} rows` }, 406);
      return json(l, 200, { "Content-Range": l.length ? `0-${l.length - 1}/*` : "*/*" });
    }
    let op = null;
    if (t === "messages" && M === "POST") op = { type: "message", id: UUID.test(req.headers.get("X-Envoi") || "") ? req.headers.get("X-Envoi") : crypto.randomUUID(), team_id: b.team_id, channel: b.channel, body: b.body };
    if (t === "messages" && M === "PATCH" && b.deleted_at) op = { type: "retrait", id: eq("id") };
    if (t === "message_reactions" && M === "POST") op = { type: "reaction", message_id: b.message_id, emoji: b.emoji };
    if (t === "message_reactions" && M === "DELETE") op = { type: "dereaction", message_id: eq("message_id"), emoji: eq("emoji") };
    if (t === "convocations" && M === "PATCH") op = { type: "reponse", id: eq("id"), status: b.status };
    if (!op) return json({ message: "Pas disponible sur le serveur de secours." }, 501);
    return this.ecrire(uid, op) ? json(null, 204) : json({ message: "Refusé." }, 403);
  }
}
