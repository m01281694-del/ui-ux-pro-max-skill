// API REST v1 (/api/v1) : surface publique stable pour les applications externes (serveur MCP, intégrations).
// Chaque route v1 RÉUTILISE le handler de la route interne correspondante : mêmes contrôles de droits
// (requirePermission), même base (RLS, fonctions, quotas). Seule l'authentification change (clé d'API)
// et une portée minimale est exigée : read < write < admin.
// Volontairement exclus : inscription/connexion/session, paiement (pages Stripe), administration RELANCEO.

const S = (type, extra = {}) => ({ type, ...extra });
const ID = { name: 'id', in: 'path', required: true, schema: S('string', { format: 'uuid' }) };
const IDEM = { name: 'Idempotency-Key', in: 'header', required: false, schema: S('string', { maxLength: 200 }), description: 'Rejouer la même clé renvoie le même résultat sans double création ni double consommation de quota.' };
const PRIORITY = S('string', { enum: ['low', 'normal', 'high', 'urgent'], description: '« low » et « urgent » exigent la permission priorities.advanced (offre).' });
const STATUS = S('string', { enum: ['new', 'in_progress', 'waiting_customer', 'closed'] });

export const V1_ROUTES = [
  // ------------------------------------------------------------ compte
  { method: 'GET', path: '/me', native: 'me', scope: 'read', tag: 'Compte', summary: 'Clé utilisée, entreprise et portée effective' },
  { method: 'GET', path: '/entitlements', target: '/api/entitlements', scope: 'read', tag: 'Compte', summary: 'Offre, droits, quotas et consommation de l\'entreprise' },
  { method: 'GET', path: '/usage', target: '/api/usage', scope: 'read', tag: 'Compte', summary: 'Consommation actuelle et historique des quotas' },
  { method: 'GET', path: '/notifications', target: '/api/notifications', scope: 'read', tag: 'Compte', summary: '100 dernières notifications' },
  { method: 'GET', path: '/billing', target: '/api/billing', scope: 'read', tag: 'Compte', summary: 'Abonnement en cours (lecture seule)' },

  // ------------------------------------------------------------ clients
  { method: 'GET', path: '/customers', target: '/api/customers', scope: 'read', tag: 'Clients', summary: 'Lister les clients (500 max., triés par nom)' },
  { method: 'POST', path: '/customers', target: '/api/customers', scope: 'write', tag: 'Clients', summary: 'Créer un client', status: 201,
    body: { required: ['name'], properties: { name: S('string', { maxLength: 200 }), email: S('string', { maxLength: 254 }), phone: S('string', { maxLength: 40 }), notes: S('string', { maxLength: 5000 }) } } },
  { method: 'POST', path: '/customers/import', target: '/api/customers/import', scope: 'write', tag: 'Clients', summary: 'Importer des clients depuis un CSV (nom, e-mail, téléphone)',
    body: { required: ['csv'], properties: { csv: S('string', { description: 'Contenu CSV, 1,5 Mo max.' }) } } },
  { method: 'GET', path: '/customers/:id', target: '/api/customers/:id', scope: 'read', tag: 'Clients', summary: 'Détail d\'un client et de ses demandes' },
  { method: 'PATCH', path: '/customers/:id', target: '/api/customers/:id', scope: 'write', tag: 'Clients', summary: 'Modifier un client',
    body: { properties: { name: S('string'), email: S('string'), phone: S('string'), notes: S('string') } } },

  // ------------------------------------------------------------ demandes
  { method: 'GET', path: '/requests', target: '/api/requests', scope: 'read', tag: 'Demandes', summary: 'Lister les demandes (500 max.)',
    query: [{ name: 'status', in: 'query', required: false, schema: STATUS }] },
  { method: 'POST', path: '/requests', target: '/api/requests', scope: 'write', tag: 'Demandes', summary: 'Créer une demande (consomme le quota de demandes)', status: 201, headers: [IDEM],
    body: { required: ['subject'], properties: { subject: S('string', { maxLength: 300 }), body: S('string', { maxLength: 20000 }), customer_id: S('string', { format: 'uuid' }), priority: PRIORITY, channel: S('string'), due_at: S('string', { format: 'date-time' }) } } },
  { method: 'GET', path: '/requests/:id', target: '/api/requests/:id', scope: 'read', tag: 'Demandes', summary: 'Détail d\'une demande, échanges et rappels' },
  { method: 'GET', path: '/requests/:id/history', target: '/api/requests/:id/history', scope: 'read', tag: 'Demandes', summary: 'Historique des changements d\'une demande' },
  { method: 'PATCH', path: '/requests/:id', target: '/api/requests/:id', scope: 'write', tag: 'Demandes', summary: 'Modifier une demande (statut, priorité, échéance…)',
    body: { properties: { status: STATUS, priority: PRIORITY, due_at: S('string', { format: 'date-time' }), category: S('string'), subject: S('string'), body: S('string'), customer_id: S('string', { format: 'uuid' }) } } },
  { method: 'POST', path: '/requests/:id/messages', target: '/api/requests/:id/messages', scope: 'write', tag: 'Demandes', summary: 'Journaliser un échange (appel, e-mail envoyé ou reçu)', status: 201,
    body: { properties: { direction: S('string', { enum: ['outbound', 'inbound'] }), subject: S('string'), body: S('string', { maxLength: 20000 }) } } },

  // ------------------------------------------------------------ rappels
  { method: 'POST', path: '/requests/:id/reminders', target: '/api/requests/:id/reminders', scope: 'write', tag: 'Rappels', summary: 'Programmer un rappel sur une demande', status: 201,
    body: { required: ['due_at'], properties: { due_at: S('string', { format: 'date-time' }), note: S('string', { maxLength: 2000 }) } } },
  { method: 'GET', path: '/reminders', target: '/api/reminders', scope: 'read', tag: 'Rappels', summary: 'Rappels non traités',
    query: [{ name: 'due', in: 'query', required: false, schema: S('string', { enum: ['1'] }), description: '1 = seulement ceux arrivés à échéance' }] },
  { method: 'PATCH', path: '/reminders/:id', target: '/api/reminders/:id', scope: 'write', tag: 'Rappels', summary: 'Marquer un rappel comme fait ou le reprogrammer',
    body: { properties: { done: S('boolean'), note: S('string'), due_at: S('string', { format: 'date-time' }) } } },

  // ------------------------------------------------------------ statistiques
  { method: 'GET', path: '/stats/basic', target: '/api/stats/basic', scope: 'read', tag: 'Statistiques', summary: 'Statistiques de base' },
  { method: 'GET', path: '/stats/advanced', target: '/api/stats/advanced', scope: 'read', tag: 'Statistiques', summary: 'Statistiques avancées (selon l\'offre)' },

  // ------------------------------------------------------------ IA (selon l'offre, consomme le quota IA)
  { method: 'POST', path: '/requests/:id/ai/summary', target: '/api/requests/:id/ai/summary', scope: 'write', tag: 'Assistance IA', summary: 'Résumer une demande', headers: [IDEM] },
  { method: 'POST', path: '/requests/:id/ai/classify', target: '/api/requests/:id/ai/classify', scope: 'write', tag: 'Assistance IA', summary: 'Classer une demande', headers: [IDEM] },
  { method: 'POST', path: '/requests/:id/ai/suggest-reply', target: '/api/requests/:id/ai/suggest-reply', scope: 'write', tag: 'Assistance IA', summary: 'Proposer une réponse', headers: [IDEM] },

  // ------------------------------------------------------------ modèles
  { method: 'GET', path: '/templates', target: '/api/templates', scope: 'read', tag: 'Modèles', summary: 'Lister les modèles de messages' },
  { method: 'POST', path: '/templates', target: '/api/templates', scope: 'write', tag: 'Modèles', summary: 'Créer un modèle (brouillon, à valider)', status: 201,
    body: { required: ['name', 'body'], properties: { name: S('string'), subject: S('string'), body: S('string') } } },
  { method: 'PATCH', path: '/templates/:id', target: '/api/templates/:id', scope: 'write', tag: 'Modèles', summary: 'Modifier ou archiver un modèle',
    body: { properties: { name: S('string'), subject: S('string'), body: S('string'), archived: S('boolean') } } },
  { method: 'POST', path: '/templates/:id/approve', target: '/api/templates/:id/approve', scope: 'admin', tag: 'Modèles', summary: 'Valider un modèle (requis avant usage en relance automatique)' },

  // ------------------------------------------------------------ automatisations
  { method: 'GET', path: '/automations', target: '/api/automations', scope: 'read', tag: 'Automatisations', summary: 'Règles de relance et réglages' },
  { method: 'GET', path: '/automations/jobs', target: '/api/automations/jobs', scope: 'read', tag: 'Automatisations', summary: 'Historique des relances automatiques' },
  { method: 'POST', path: '/automations', target: '/api/automations', scope: 'admin', tag: 'Automatisations', summary: 'Créer une règle (brouillon)', status: 201,
    body: { properties: { name: S('string', { maxLength: 120 }), template_id: S('string', { format: 'uuid', description: 'Modèle validé' }), delay_hours: S('integer'), max_attempts: S('integer'), conditions: S('object', { properties: { statuses: S('array', { items: STATUS }), priorities: S('array', { items: PRIORITY }) } }) } } },
  { method: 'PATCH', path: '/automations/:id', target: '/api/automations/:id', scope: 'admin', tag: 'Automatisations', summary: 'Modifier une règle (une règle active repasse en pause)',
    body: { properties: { name: S('string', { maxLength: 120 }), template_id: S('string', { format: 'uuid', description: 'Modèle validé' }), delay_hours: S('integer'), max_attempts: S('integer'), conditions: S('object', { properties: { statuses: S('array', { items: STATUS }), priorities: S('array', { items: PRIORITY }) } }) } } },
  { method: 'POST', path: '/automations/:id/activate', target: '/api/automations/:id/activate', scope: 'admin', tag: 'Automatisations', summary: 'Activer une règle (autorisation d\'envoi explicite requise)',
    body: { required: ['confirm_authorization'], properties: { confirm_authorization: S('boolean') } } },
  { method: 'POST', path: '/automations/:id/pause', target: '/api/automations/:id/pause', scope: 'admin', tag: 'Automatisations', summary: 'Mettre une règle en pause' },
  { method: 'POST', path: '/automations/pause-all', target: '/api/automations/pause-all', scope: 'admin', tag: 'Automatisations', summary: 'Tout mettre en pause / reprendre',
    body: { required: ['paused'], properties: { paused: S('boolean') } } },

  // ------------------------------------------------------------ équipe
  { method: 'GET', path: '/team', target: '/api/team', scope: 'read', tag: 'Équipe', summary: 'Membres, invitations et places' },
  { method: 'POST', path: '/team/invitations', target: '/api/team/invitations', scope: 'admin', tag: 'Équipe', summary: 'Inviter une personne', status: 201,
    body: { required: ['email', 'role'], properties: { email: S('string'), role: S('string', { enum: ['admin', 'member'] }) } } },
  { method: 'POST', path: '/team/invitations/:id/revoke', target: '/api/team/invitations/:id/revoke', scope: 'admin', tag: 'Équipe', summary: 'Annuler une invitation' },
  { method: 'PATCH', path: '/team/:id', target: '/api/team/:id', scope: 'admin', tag: 'Équipe', summary: 'Changer le rôle d\'un membre ou le retirer',
    body: { properties: { role: S('string', { enum: ['admin', 'member'] }), status: S('string', { enum: ['removed'] }) } } },
  { method: 'POST', path: '/team/:id/reactivate', target: '/api/team/:id/reactivate', scope: 'admin', tag: 'Équipe', summary: 'Réintégrer un membre' },

  // ------------------------------------------------------------ données
  { method: 'GET', path: '/export', target: '/api/export', scope: 'admin', tag: 'Données', summary: 'Exporter toutes les données de l\'entreprise' },
];

const err = (description) => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } });

export function openApiDocument(appUrl) {
  const paths = {};
  for (const r of V1_ROUTES) {
    const p = `/api/v1${r.path.replace(/:([a-z_]+)/g, '{$1}')}`;
    const params = [...(r.path.includes(':id') ? [ID] : []), ...(r.query ?? []), ...(r.headers ?? [])];
    const op = {
      tags: [r.tag], summary: r.summary, operationId: `${r.method.toLowerCase()}${r.path.replace(/[/:-](\w)/g, (_, c) => c.toUpperCase())}`,
      description: `Portée minimale de la clé : **${r.scope}**. Les droits de l'offre et du rôle du créateur de la clé s'appliquent aussi.`,
      'x-scope': r.scope,
      ...(params.length ? { parameters: params } : {}),
      ...(r.body ? { requestBody: { required: Boolean(r.body.required?.length), content: { 'application/json': { schema: { type: 'object', additionalProperties: true, ...r.body } } } } } : {}),
      responses: {
        [String(r.status ?? 200)]: { description: 'Succès (objet ou liste JSON)', content: { 'application/json': { schema: {} } } },
        400: err('Données invalides'), 401: err('Clé absente, invalide, révoquée ou expirée'),
        403: err('Portée de la clé insuffisante (insufficient_scope), offre ou rôle insuffisant'),
        404: err('Ressource introuvable (ou appartenant à une autre entreprise)'), 429: err('Limite de requêtes ou quota atteint'),
      },
    };
    (paths[p] ??= {})[r.method.toLowerCase()] = op;
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'API RELANCEO', version: '1.0.0',
      description: 'API REST de RELANCEO. Authentification : `Authorization: Bearer rk_live_…` (clé créée dans le menu « Clés d\'API » de RELANCEO). ' +
        'Portées : read (lecture), write (lecture + création/modification), admin (tout, y compris équipe, automatisations, export). ' +
        'Limite : en-têtes X-RateLimit-Limit / X-RateLimit-Remaining / X-RateLimit-Reset ; au-delà, 429 avec Retry-After. ' +
        'Erreurs : { "error": { "code", "message", … } }.',
    },
    servers: [{ url: String(appUrl ?? '').replace(/\/$/, '') || '/' }],
    security: [{ apiKey: [] }],
    tags: [...new Set(V1_ROUTES.map((r) => r.tag))].map((name) => ({ name })),
    components: {
      securitySchemes: { apiKey: { type: 'http', scheme: 'bearer', bearerFormat: 'rk_live_…', description: 'Clé d\'API RELANCEO' } },
      schemas: { Error: { type: 'object', properties: { error: { type: 'object', required: ['code'], properties: { code: { type: 'string' }, message: { type: 'string' } } } } } },
    },
    paths,
  };
}
