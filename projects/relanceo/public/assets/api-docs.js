// Documentation lisible de l'API, générée depuis /api/v1/openapi.json (source unique).
(async function () {
  const root = document.getElementById('docs');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let doc;
  try { doc = await (await fetch('/api/v1/openapi.json')).json(); } catch {
    root.innerHTML = '<h1>API RELANCEO</h1><p>Documentation indisponible.</p>';
    return;
  }
  const origin = location.origin;
  const byTag = {};
  for (const [p, ops] of Object.entries(doc.paths)) {
    for (const [m, op] of Object.entries(ops)) (byTag[op.tags[0]] ??= []).push({ p, m: m.toUpperCase(), op });
  }
  const props = (schema) => Object.entries(schema?.properties ?? {}).map(([k, v]) =>
    `<li><code>${esc(k)}</code> <small class="muted">${esc(v.type ?? '')}${v.enum ? ` : ${esc(v.enum.join(' | '))}` : ''}${(schema.required ?? []).includes(k) ? ' — obligatoire' : ''}</small>${v.description ? ` — ${esc(v.description)}` : ''}</li>`).join('');
  root.innerHTML = `<h1>API RELANCEO <small class="muted">v${esc(doc.info.version)}</small></h1>
    <p>${esc(doc.info.description)}</p>
    <section class="panel"><header><h2>Démarrer</h2></header><div class="body">
      <ol><li>Dans RELANCEO : <strong>Clés d'API → Créer une clé</strong> (propriétaire ou administrateur). Copiez-la : elle n'est affichée qu'une fois.</li>
      <li>Envoyez-la dans chaque requête : <code>Authorization: Bearer rk_live_…</code></li>
      <li>Vérifiez : <code>curl -H "Authorization: Bearer VOTRE_CLÉ" ${esc(origin)}/api/v1/me</code></li></ol>
      <p class="small muted">Spécification OpenAPI 3.1 : <a href="/api/v1/openapi.json">/api/v1/openapi.json</a> (importable dans Postman, Insomnia, ou un générateur de serveur MCP).</p>
    </div></section>
    ${Object.entries(byTag).map(([tag, ops]) => `<h2 class="section" style="margin-top:28px">${esc(tag)}</h2>
      ${ops.map(({ p, m, op }) => `<section class="panel"><header><h2><code>${m} ${esc(p)}</code></h2><span class="chip ${op['x-scope'] === 'admin' ? 'red' : op['x-scope'] === 'write' ? 'amber' : 'green'}">${esc(op['x-scope'])}</span></header>
        <div class="body"><p>${esc(op.summary)}</p>
        ${(op.parameters ?? []).length ? `<p class="small"><strong>Paramètres</strong></p><ul class="small">${op.parameters.map((x) => `<li><code>${esc(x.name)}</code> <small class="muted">(${esc(x.in)})</small>${x.description ? ` — ${esc(x.description)}` : ''}</li>`).join('')}</ul>` : ''}
        ${op.requestBody ? `<p class="small"><strong>Corps JSON</strong></p><ul class="small">${props(op.requestBody.content['application/json'].schema) || '<li>Objet JSON</li>'}</ul>` : ''}
        </div></section>`).join('')}`).join('')}
    <section class="panel"><header><h2>Erreurs</h2></header><div class="body small">
      <p><code>401 invalid_api_key</code> clé absente, invalide, révoquée, expirée ou dont le créateur a quitté l'entreprise · <code>403 insufficient_scope</code> portée insuffisante · <code>403 plan_required</code> / <code>forbidden_role</code> offre ou rôle insuffisant · <code>404</code> ressource introuvable (y compris d'une autre entreprise) · <code>429 rate_limited</code> limite par minute (voir <code>Retry-After</code>) · <code>429 quota_exceeded</code> quota de l'offre atteint.</p>
    </div></section>`;
})();
