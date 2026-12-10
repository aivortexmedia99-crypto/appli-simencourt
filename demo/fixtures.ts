const T = '5f000000-0000-0000-0000-000000000001'
const names = ['Sandrine Lefebvre', 'Chloé Martin', 'Manon Dupuis', 'Léa Caron', 'Inès Delattre', 'Camille Petit', 'Océane Roussel', 'Julie Lemaire', 'Emma Vasseur', 'Sarah Bocquet', 'Laura Fontaine', 'Pauline Hennebelle', 'Marc Lefebvre (arbitre)']
const roles = ['coach', 'joueuse', 'joueuse', 'joueuse', 'joueuse', 'joueuse', 'joueuse', 'joueuse', 'joueuse', 'joueuse', 'joueuse', 'parent', 'arbitre']
export const members = names.map((n, i) => ({ id: 'm' + i, team_id: T, user_id: i === 0 ? 'u1' : 'u' + (i + 1), role: roles[i], display_name: n, bureau: i === 0 ? 'president' : i === 3 ? 'tresoriere' : null }))
const day = (d: number, h = 10) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, 0, 0, 0); return x.toISOString() }
const events = [
  { id: 'fc6a5369-681f-4fdc-8a66-a323f418161e', team_id: T, kind: 'match', competition: 'championnat', opponent: 'Haillicourt ES', is_home: false, meet_at: day(4, 9), starts_at: day(4, 10), location: 'Stade de Haillicourt', maps_url: 'https://maps.google.com', format: 'a8', fff_match_id: null },
  { id: 'e2', team_id: T, kind: 'entrainement', competition: null, opponent: null, is_home: null, meet_at: null, starts_at: day(7, 19), location: 'Stade de Simencourt', maps_url: null, format: 'a8', fff_match_id: null },
  { id: '2c59136c-ce15-4286-8ce9-dd66041e0a83', team_id: T, kind: 'match', competition: 'championnat', opponent: 'Barlin AS', is_home: true, meet_at: day(39, 9), starts_at: day(39, 10), location: 'Simencourt', maps_url: null, format: 'a8', fff_match_id: null },
  { id: 'e4', team_id: T, kind: 'match', competition: 'amical', opponent: 'Duisans US', is_home: true, meet_at: day(11, 13), starts_at: day(11, 14), location: 'Simencourt', maps_url: null, format: 'a8', fff_match_id: null },
  { id: '7c473894-c7be-421f-9341-b0ff4725eae7', team_id: T, kind: 'match', competition: 'coupe', opponent: 'Bonnières Houvin AS', is_home: false, meet_at: day(46, 9), starts_at: day(46, 10), location: 'Bonnières', maps_url: null, format: 'a8', fff_match_id: null },
]
const st = ['presente', 'presente', 'absente', 'presente', 'incertaine', 'en_attente', 'presente', 'presente', 'en_attente', 'presente']
export const db = {
  members_public: members, members,
  licences: [{ member_id: 'm1', numero: '2547896321', validee: true, certificat_jusquau: '2027-09-01' }, { member_id: 'm2', numero: '2547896322', validee: false, certificat_jusquau: '2026-12-28' }, { member_id: 'm3', numero: null, validee: false, certificat_jusquau: '2026-11-30' }],
  materiel: [
    { id: 'x1', team_id: T, nom: 'Jeu de maillots domicile', categorie: 'maillots', detenteur: 'm0', depuis: '2026-12-06', note: null },
    { id: 'x2', team_id: T, nom: '10 chasubles orange', categorie: 'chasubles', detenteur: 'm4', depuis: '2026-12-02', note: null },
    { id: 'x3', team_id: T, nom: 'Sac de 8 ballons', categorie: 'ballons', detenteur: null, depuis: '2026-11-01', note: null },
    { id: 'x4', team_id: T, nom: 'Trousse de soins', categorie: 'soins', detenteur: null, depuis: '2026-11-01', note: null },
  ],
  tenue_campagnes: [{ id: 'k1', team_id: T, titre: 'Survêtements 2027', date_limite: '2027-01-15', articles: [{ id: 'a1', nom: 'Survêtement complet', prix_cents: 4500 }, { id: 'a2', nom: 'Sweat à capuche', prix_cents: 3000 }] }],
  defis: [{ id: 'd1', team_id: T, titre: '30 buts cette saison', type: 'manuel', objectif: 30, valeur: 11 }],
  sponsors: [{ id: 's1', team_id: T, nom: 'Boulangerie Dupont', url: 'https://boulangerie-dupont.fr', logo_path: null, ordre: 0 }],
  candidatures: [{ id: 'c1', team_id: T, prenom: 'Camille', nom: 'Petit', contact: '06 12 34 56 78', poste: 'Milieu', message: 'J’ai joué 2 ans à Arras, je cherche un club près de chez moi.', traitee: false, created_at: day(-1) }],
  tenue_commandes: [{ id: 'c1', article_id: 'a1', member_id: 'm0', taille: 'M', quantite: 1, flocage: 'SANDRINE' }, { id: 'c2', article_id: 'a1', member_id: 'm2', taille: 'S', quantite: 1, flocage: null }, { id: 'c3', article_id: 'a2', member_id: 'm5', taille: 'L', quantite: 2, flocage: null }],
  events,
  convocations: events.flatMap((e) => st.map((s, i) => ({ id: `c-${e.id}-${i}`, event_id: e.id, member_id: 'm' + (i + 1), status: s })))
    .concat(events.map((e) => ({ id: `c-${e.id}-coach`, event_id: e.id, member_id: 'm0', status: 'presente' }))),
  competitions: [{ id: 'c0000000-0000-0000-0000-00000000000c', team_id: T, name: 'FEMININES SENIORS A 8', poule: 'C', fff_url: null, base_date: '2026-12-09' }],
  comp_matches: [
    { id: 'p1', journee: 5, starts_at: '2026-11-22T09:00:00Z', home_score: 2, away_score: 2, forfait: null, home: { name: 'SFFC' }, away: { name: 'HESDIGNEUL US' } },
    { id: 'p2', journee: 6, starts_at: '2026-11-29T09:00:00Z', home_score: 3, away_score: 1, forfait: null, home: { name: 'BARLIN AS' }, away: { name: 'SFFC' } },
    { id: 'ee01', journee: 11, starts_at: '2026-12-13T09:00:00Z', home_score: null, away_score: null, forfait: null, home: { name: 'HAILLICOURT ES' }, away: { name: 'SFFC' } },
    { id: 'x2', journee: 11, starts_at: '2026-12-13T09:00:00Z', home_score: null, away_score: null, forfait: null, home: { name: 'VERDREL AEP' }, away: { name: 'HERSIN FC 3' } },
    { id: 'x3', journee: 8, starts_at: '2027-01-17T09:00:00Z', home_score: null, away_score: null, forfait: null, home: { name: 'SFFC' }, away: { name: 'BARLIN AS' } },
  ],
  messages: [
    { id: 'a1', channel: 'annonces', author_member_id: 'm0', body: "Dimanche RDV 9h au stade pour le départ en covoit vers Haillicourt. Pensez aux protège-tibias et à la gourde ! 💪", created_at: day(-1), deleted_at: null, reactions: [{ emoji: '👍', member_id: 'm1' }, { emoji: '👍', member_id: 'm2' }] },
    { id: 'a2', channel: 'equipe', author_member_id: 'm3', body: 'Qui a pris les chasubles mardi ?', created_at: day(0), deleted_at: null, reactions: [] },
    { id: 'a3', channel: 'equipe', author_member_id: 'm0', body: "C'est moi, je les ramène jeudi 😉", created_at: day(0), deleted_at: null, reactions: [{ emoji: '❤️', member_id: 'm3' }] },
  ],
  cotisation_settings: [{ team_id: T, saison: '2026-2027', montant_cents: 9000, helloasso_url: 'https://www.helloasso.com' }],
  payments: [],
  polls: [{ id: 'pl1', team_id: T, question: 'Repas de fin de saison : quelle date ?', multiple: false, closes_at: null, poll_votes: [] }],
  event_tasks: [{ id: 't1', event_id: 'fc6a5369-681f-4fdc-8a66-a323f418161e', label: 'Laver les maillots', member_id: 'm2', done: false }, { id: 't2', event_id: 'fc6a5369-681f-4fdc-8a66-a323f418161e', label: 'Apporter le goûter', member_id: null, done: false }],
  rides: [{ id: 'r1', event_id: 'fc6a5369-681f-4fdc-8a66-a323f418161e', driver_member_id: 'm4', seats: 4, depart: 'Parking de la mairie', ride_passengers: [{ member_id: 'm1' }] }],
  player_profiles: [{ member_id: 'm1', poste: 'Gardienne', numero: 1 }, { member_id: 'm2', poste: 'Défenseure', numero: 4 }, { member_id: 'm3', poste: 'Milieu', numero: 8 }, { member_id: 'm4', poste: 'Attaquante', numero: 9 }],
  member_prefs: [], push_subscriptions: [], match_sheets: [{ event_id: '2c59136c-ce15-4286-8ce9-dd66041e0a83', status: 'seconde', period_started_at: new Date(Date.now() - 22 * 60000).toISOString(), duree: 80, comp_match_id: null }],
  match_lineup: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => ({ event_id: '2c59136c-ce15-4286-8ce9-dd66041e0a83', member_id: 'm' + i, titulaire: i <= 8 })),
  match_actions: [
    { id: 'ac1', event_id: '2c59136c-ce15-4286-8ce9-dd66041e0a83', side: 'nous', kind: 'but', minute: 12, member_id: 'm4', assist_member_id: 'm3', member_out_id: null, opp_number: null, opp_name: null, created_at: '' },
    { id: 'ac2', event_id: '2c59136c-ce15-4286-8ce9-dd66041e0a83', side: 'adverse', kind: 'but', minute: 27, member_id: null, assist_member_id: null, member_out_id: null, opp_number: 9, opp_name: null, created_at: '' },
    { id: 'ac3', event_id: '2c59136c-ce15-4286-8ce9-dd66041e0a83', side: 'nous', kind: 'jaune', minute: 38, member_id: 'm2', assist_member_id: null, member_out_id: null, opp_number: null, opp_name: null, created_at: '' },
    { id: 'ac4', event_id: '2c59136c-ce15-4286-8ce9-dd66041e0a83', side: 'nous', kind: 'but', minute: 59, member_id: 'm7', assist_member_id: null, member_out_id: null, opp_number: null, opp_name: null, created_at: '' },
  ], compositions: [], invites: [], emergency_contacts: [{ member_id: 'm0', nom: 'Paul Sebille', tel: '06 11 22 33 44', lien: 'Frère', infos: null }, { member_id: 'm2', nom: 'Nadine D.', tel: '06 98 76 54 32', lien: 'Mère', infos: 'Asthme : Ventoline dans le sac' }],
  actus: [{ id: 'ac1', team_id: T, titre: 'Tournoi de Noël le 20 décembre', texte: 'Venez nombreux au stade : buvette, tombola et match des mamans !', publiee: true, created_at: day(-2) }],
  lettres: [{ id: 'le1', team_id: T, sujet: 'Les news de novembre', envoyee_le: day(-10), nb_envois: 38 }],
  objectifs: [{ id: 'o1', member_id: 'm1', texte: 'Réussir 20 jongles d’affilée', echeance: '2027-03-01', atteint: false, commentaire_coach: 'Super idée, travaille aussi le pied gauche', created_at: day(-5) }, { id: 'o2', member_id: 'm1', texte: 'Venir à 8 entraînements sur 10', echeance: null, atteint: true, commentaire_coach: null, created_at: day(-20) }],
  blessures: [{ id: 'b1', member_id: 'm3', zone: 'cheville', description: 'Entorse sur un appui à l’entraînement', debut: day(-6).slice(0, 10), etape: 'soins', retour_prevu: day(10).slice(0, 10) }], message_reactions: [],
}
export const rpcs = {
  ma_version_confidentialite: new URLSearchParams(globalThis.location?.search ?? '').get('accord') === '0' ? null : 1,
  nb_abonnes: 38,
  recu: { numero: 'R2026-3F9A21', club: 'Simencourt Féminin FC', joueuse: 'Sandrine S.', montant_cents: 9000, methode: 'cheque', paid_on: '2026-10-01', saison: '2026-2027', president: 'Sandrine Sebille', tresoriere: 'Manon Dupuis' },
  mon_parrainage: [{ accueillies: 1, en_attente: 1 }],
  marraines: [{ member_id: 'm2', n: 2 }, { member_id: 'm1', n: 1 }],
  blessees_actives: [{ member_id: 'm3', zone: 'cheville', etape: 'soins', retour_prevu: null }],
  mes_signalements_recus: [{ id: 'sg1', categorie: 'propos', message: 'Des remarques sur notre tenue de la part d’un dirigeant adverse, dimanche dernier.', auteur: null, traite: false, created_at: day(-2) }],
  page_publique: {
    equipe: 'Simencourt Féminin FC', poule: 'FEMININES SENIORS A 8 · Poule C',
    prochain: { opponent: 'Haillicourt ES', is_home: false, starts_at: day(4, 10), location: 'Stade municipal, rue Léon Blum, 62940 Haillicourt', competition: 'championnat' },
    a_venir: [{ opponent: 'Haillicourt ES', is_home: false, starts_at: day(4, 10), location: 'x', competition: 'championnat' }, { opponent: 'Duisans US', is_home: true, starts_at: day(11, 14), location: 'y', competition: 'amical' }, { opponent: 'Barlin AS', is_home: true, starts_at: day(39, 10), location: 'y', competition: 'championnat' }, { opponent: 'Bonnières Houvin AS', is_home: false, starts_at: day(46, 10), location: 'z', competition: 'coupe' }],
    resultats: [{ starts_at: day(-50), home: 'VERDREL AEP', away: 'SFFC', home_score: 1, away_score: 1 }],
    classement: [{ rang: 1, name: 'BONNIERES HOUVIN AS', is_us: false, pts: 13, j: 5, diff: 13 }, { rang: 6, name: 'SFFC', is_us: true, pts: 2, j: 4, diff: -5 }],
    sponsors: [{ nom: 'Boulangerie Dupont', url: 'https://example.org', logo_path: null }, { nom: 'Garage Martin', url: null, logo_path: null }],
    pronos: [{ nom: 'Papa de Léa', points: 7, exacts: 2 }, { nom: 'Chloé', points: 4, exacts: 1 }],
    videos: [{ titre: 'Le doublé de Léa contre Verdrel', url: 'https://youtu.be/abc', opponent: 'Verdrel AEP', starts_at: day(-50) }],
    livre_or: [{ pseudo: 'Mamie Jeanne', message: 'Allez les filles, on est tous fiers de vous ! 💪', created_at: day(-2) }],
    direct: { opponent: 'Barlin AS', is_home: true, statut: 'seconde', period_started_at: new Date(Date.now() - 12 * 60000).toISOString(), duree: 80, nous: 2, adverse: 1, buts: [{ minute: 12, nous: true, nom: 'Léa' }, { minute: 30, nous: false, nom: null }, { minute: 47, nous: true, nom: 'Inès' }] },
  },
  candidatures_dummy: null,
  total_cotisations: 54000,
  classement: [
    ['BONNIERES HOUVIN AS', 13, 5, 4, 1, 0, 13], ['HAILLICOURT ES', 13, 6, 4, 1, 1, 7], ['SERVINS VERDREL FC', 7, 5, 2, 1, 2, -1], ['HESDIGNEUL US', 6, 4, 2, 0, 2, -4],
    ['BARLIN AS', 3, 5, 1, 0, 4, -5], ['SFFC', 2, 4, 0, 2, 2, -5], ['VERDREL AEP', 1, 4, 1, 1, 2, -2], ['HERSIN FC 3', 0, 1, 0, 0, 1, -3], ['AUCHEL FC', 0, 0, 0, 0, 0, 0],
  ].map(([name, pts, j, g, n, p, diff], i) => ({ rang: i + 1, team_id: 't' + i, name, is_us: name === 'SFFC', forfait_general: name === 'AUCHEL FC', pts, j, g, n, p, bp: 0, bc: 0, diff })),
  unread_counts: [{ channel: 'equipe', n: 2 }, { channel: 'annonces', n: 1 }],
  task_counts: [],
  poll_results: [{ idx: 0, label: 'Samedi 13 juin', n: 6 }, { idx: 1, label: 'Samedi 20 juin', n: 3 }, { idx: 2, label: 'Dimanche 21 juin', n: 1 }],
  cotisations_bilan: members.filter((m) => m.role === 'joueuse').map((m, i) => ({ member_id: m.id, display_name: m.display_name, paye_cents: i % 3 ? 9000 : 0, reste_cents: i % 3 ? 0 : 9000 })),
  mon_vote: { voted_member_id: null, votantes: 0, ferme_le: null },
  resultats_vote: [],
  vapid_public_key: null,
}
