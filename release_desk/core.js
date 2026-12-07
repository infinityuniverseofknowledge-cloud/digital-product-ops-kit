(function (root) {
  'use strict';

  const SCHEMA_VERSION = 1;
  const STORAGE_KEY = 'infinity-knowledge.release-desk.v1';
  const CHECKS = Object.freeze([
    { id: 'rights', label: 'Confirmar direitos e atribuições dos arquivos e materiais' },
    { id: 'deliverables', label: 'Conferir páginas, conteúdo e entregáveis descritos' },
    { id: 'links', label: 'Testar links locais e âncoras' },
    { id: 'assets', label: 'Conferir imagens, recursos locais e texto alternativo' },
    { id: 'layout', label: 'Testar layout em telas estreitas e largas' },
    { id: 'interactions', label: 'Testar controles, JavaScript e erros no console' },
    { id: 'requests', label: 'Revisar solicitações externas e formulários com dados fictícios' },
    { id: 'accessibility', label: 'Revisar teclado, foco, rótulos e legibilidade' },
    { id: 'privacy', label: 'Remover dados privados e arquivos de teste' }
  ]);
  const VALID_STATES = new Set(['not_reviewed', 'pass', 'fail', 'na']);

  function cleanText(value, maxLength) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
  }

  function emptyState() {
    return { schemaVersion: SCHEMA_VERSION, projects: [] };
  }

  function createProject(fields, id) {
    const name = cleanText(fields && fields.name, 120);
    if (!name) throw new Error('Informe o nome do projeto.');
    const projectId = id || (root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID() : `p-${Date.now()}-${Math.random().toString(16).slice(2)}`);
    return normalizeProject({
      id: projectId,
      name,
      version: cleanText(fields.version, 80),
      reviewDate: cleanText(fields.reviewDate, 40),
      source: cleanText(fields.source, 240),
      notes: '',
      checks: {}
    });
  }

  function normalizeProject(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Registro de projeto inválido.');
    const id = cleanText(raw.id, 100);
    const name = cleanText(raw.name, 120);
    if (!id || !name) throw new Error('Projeto sem identificador ou nome.');
    const incoming = raw.checks && typeof raw.checks === 'object' && !Array.isArray(raw.checks) ? raw.checks : {};
    const checks = {};
    for (const check of CHECKS) checks[check.id] = VALID_STATES.has(incoming[check.id]) ? incoming[check.id] : 'not_reviewed';
    return {
      id,
      name,
      version: cleanText(raw.version, 80),
      reviewDate: cleanText(raw.reviewDate, 40),
      source: cleanText(raw.source, 240),
      notes: cleanText(raw.notes, 3000),
      checks
    };
  }

  function parseBackup(text) {
    let parsed;
    try { parsed = JSON.parse(text); } catch (_) { throw new Error('O arquivo não contém JSON válido.'); }
    if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION || !Array.isArray(parsed.projects)) {
      throw new Error('Formato de backup incompatível.');
    }
    if (parsed.projects.length > 500) throw new Error('O backup excede o limite de 500 projetos.');
    const projects = parsed.projects.map(normalizeProject);
    const ids = new Set(projects.map((project) => project.id));
    if (ids.size !== projects.length) throw new Error('O backup contém identificadores duplicados.');
    return { schemaVersion: SCHEMA_VERSION, projects };
  }

  function filterProjects(projects, query) {
    const needle = cleanText(query, 120).toLowerCase();
    if (!needle) return projects.slice();
    return projects.filter((project) => [project.name, project.version, project.reviewDate, project.source, project.notes]
      .some((value) => String(value || '').toLowerCase().includes(needle)));
  }

  function evaluateProject(project) {
    const checks = project && project.checks && typeof project.checks === 'object' ? project.checks : {};
    const failedCheckIds = [];
    const pendingCheckIds = [];
    const counts = { pass: 0, fail: 0, na: 0, not_reviewed: 0 };
    for (const check of CHECKS) {
      const state = VALID_STATES.has(checks[check.id]) ? checks[check.id] : 'not_reviewed';
      counts[state] += 1;
      if (state === 'fail') failedCheckIds.push(check.id);
      if (state === 'not_reviewed') pendingCheckIds.push(check.id);
    }
    const status = failedCheckIds.length ? 'hold' : pendingCheckIds.length ? 'incomplete' : 'human_review_required';
    return {
      status,
      checklistComplete: pendingCheckIds.length === 0,
      releaseAuthorized: false,
      counts,
      failedCheckIds,
      pendingCheckIds
    };
  }

  function summarize(projects) {
    return projects.reduce((totals, project) => {
      totals.projects += 1;
      const evaluation = evaluateProject(project);
      if (evaluation.status === 'hold') totals.hold += 1;
      else if (evaluation.checklistComplete) totals.reviewed += 1;
      else totals.open += 1;
      return totals;
    }, { projects: 0, reviewed: 0, open: 0, hold: 0 });
  }

  function buildReport(projects, generatedAt) {
    if (!Array.isArray(projects) || projects.length > 500) throw new Error('Lista de projetos inválida para relatório.');
    const timestamp = generatedAt || new Date().toISOString();
    if (typeof timestamp !== 'string' || Number.isNaN(Date.parse(timestamp))) throw new Error('Data de geração inválida.');
    return {
      reportType: 'infinity-knowledge-release-desk-evaluation',
      schemaVersion: SCHEMA_VERSION,
      generatedAt: timestamp,
      timestampNote: 'Horário informado pelo relógio deste dispositivo; não é carimbo certificado.',
      decisionPolicy: 'Este relatório resume somente o checklist informado. Não comprova testes nem direitos, não aprova venda/publicação e nunca autoriza release.',
      summary: summarize(projects),
      projects: projects.map((raw) => {
        const project = normalizeProject(raw);
        return {
          id: project.id,
          name: project.name,
          version: project.version,
          reviewDate: project.reviewDate,
          source: project.source,
          notes: project.notes,
          evaluation: evaluateProject(project),
          checks: CHECKS.map((check) => ({ id: check.id, label: check.label, state: project.checks[check.id] }))
        };
      })
    };
  }

  const api = Object.freeze({ SCHEMA_VERSION, STORAGE_KEY, CHECKS, emptyState, createProject, normalizeProject, parseBackup, filterProjects, evaluateProject, summarize, buildReport });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ReleaseDeskCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
