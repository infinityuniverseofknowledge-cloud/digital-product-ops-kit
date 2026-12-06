'use strict';

const { CHECKS, STORAGE_KEY, emptyState, createProject, normalizeProject, parseBackup, filterProjects, summarize } = ReleaseDeskCore;
const form = document.querySelector('#new-project');
const list = document.querySelector('#projects');
const totals = document.querySelector('#totals');
const projectFilter = document.querySelector('#project-filter');
const notice = document.querySelector('#notice');
const importInput = document.querySelector('#import-file');
let state = emptyState();
let storageBlocked = false;

function showNotice(message, isError) {
  notice.textContent = message;
  notice.className = isError ? 'notice error' : 'notice';
  notice.hidden = !message;
}

function load() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return;
  try { state = parseBackup(stored); }
  catch (error) {
    storageBlocked = true;
    showNotice(`Dados locais não puderam ser lidos: ${error.message} Não serão sobrescritos. Exporte ou recupere o armazenamento do navegador antes de redefinir.`, true);
    document.querySelector('#reset-invalid').hidden = false;
  }
}

function save() {
  if (storageBlocked) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    showNotice('Salvo neste navegador. Nenhum dado foi enviado.', false);
    return true;
  } catch (_) {
    showNotice('Falha ao salvar no navegador; exporte um backup antes de fechar.', true);
    return false;
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function labeledInput(label, key, value, projectId) {
  const wrapper = element('label', 'field', label);
  const input = document.createElement('input');
  input.value = value || '';
  input.maxLength = key === 'source' ? 240 : 120;
  input.dataset.field = key;
  input.dataset.projectId = projectId;
  wrapper.append(input);
  return wrapper;
}

function render() {
  const summary = summarize(state.projects);
  const visibleProjects = filterProjects(state.projects, projectFilter.value);
  totals.textContent = `${summary.projects} projeto(s) · ${visibleProjects.length} exibido(s) · ${summary.reviewed} revisado(s) · ${summary.open} em aberto · ${summary.hold} em HOLD`;
  list.replaceChildren();
  if (!state.projects.length) {
    list.append(element('p', 'empty', 'Nenhum projeto ainda. Crie um registro para iniciar a revisão.'));
    return;
  }
  if (!visibleProjects.length) {
    list.append(element('p', 'empty', 'Nenhum projeto corresponde à busca.'));
    return;
  }
  for (const project of visibleProjects) {
    const card = element('article', 'project');
    card.dataset.projectId = project.id;
    const heading = element('div', 'project-heading');
    const title = element('h2', '', project.name);
    const remove = element('button', 'danger', 'Excluir');
    remove.type = 'button'; remove.dataset.action = 'delete'; remove.dataset.projectId = project.id;
    heading.append(title, remove);
    card.append(heading);

    const metadata = element('div', 'metadata');
    metadata.append(
      labeledInput('Projeto', 'name', project.name, project.id),
      labeledInput('Versão', 'version', project.version, project.id),
      labeledInput('Data de revisão', 'reviewDate', project.reviewDate, project.id),
      labeledInput('Origem / commit revisado', 'source', project.source, project.id)
    );
    card.append(metadata);

    const checklist = element('div', 'checklist');
    for (const check of CHECKS) {
      const row = element('label', 'check-row', check.label);
      const select = document.createElement('select');
      select.dataset.check = check.id;
      select.dataset.projectId = project.id;
      for (const [value, caption] of [['not_reviewed', 'Não revisado'], ['pass', 'Passou'], ['fail', 'Falhou'], ['na', 'N/A']]) {
        const option = document.createElement('option'); option.value = value; option.textContent = caption;
        if (project.checks[check.id] === value) option.selected = true;
        select.append(option);
      }
      row.append(select); checklist.append(row);
    }
    card.append(checklist);

    const notesLabel = element('label', 'field', 'Falhas, limitações aceitas e próximos passos');
    const notes = document.createElement('textarea'); notes.rows = 3; notes.maxLength = 3000;
    notes.value = project.notes; notes.dataset.field = 'notes'; notes.dataset.projectId = project.id;
    notesLabel.append(notes); card.append(notesLabel);
    const decision = element('p', 'decision');
    const values = Object.values(project.checks);
    decision.textContent = values.includes('fail') ? 'Decisão: HOLD — resolver ou registrar aceitação humana.' :
      values.every((v) => v === 'pass' || v === 'na') ? 'Decisão: checklist concluído — ainda exige decisão e aprovação humana.' :
      'Decisão: NÃO REVISADO — itens pendentes.';
    card.append(decision);
    if (storageBlocked) card.querySelectorAll('input, textarea, select, button').forEach((node) => { node.disabled = true; });
    list.append(card);
  }
}

projectFilter.addEventListener('input', render);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (storageBlocked) return;
  const data = new FormData(form);
  try {
    state.projects.unshift(createProject({ name: data.get('name'), version: data.get('version'), reviewDate: data.get('reviewDate'), source: data.get('source') }));
    save(); render(); form.reset();
  } catch (error) { showNotice(error.message, true); }
});

list.addEventListener('input', (event) => {
  const target = event.target;
  if (!target.dataset.field || storageBlocked) return;
  const project = state.projects.find((item) => item.id === target.dataset.projectId);
  if (!project) return;
  project[target.dataset.field] = target.value;
  if (target.dataset.field === 'name') target.closest('.project').querySelector('h2').textContent = target.value;
  save();
});

list.addEventListener('change', (event) => {
  const target = event.target;
  if (!target.dataset.check || storageBlocked) return;
  const project = state.projects.find((item) => item.id === target.dataset.projectId);
  if (!project) return;
  project.checks[target.dataset.check] = target.value;
  save(); render();
});

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action="delete"]');
  if (!button || storageBlocked) return;
  if (!confirm('Excluir este registro salvo neste navegador?')) return;
  state.projects = state.projects.filter((item) => item.id !== button.dataset.projectId);
  save(); render();
});

document.querySelector('#export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'release-desk-backup.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
});

importInput.addEventListener('change', async () => {
  const file = importInput.files && importInput.files[0];
  importInput.value = '';
  if (!file || storageBlocked) return;
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('Backup maior que 2 MiB.');
    const restored = parseBackup(await file.text());
    if (!confirm(`Substituir os registros locais por ${restored.projects.length} projeto(s) do backup?`)) return;
    state = restored; save(); render();
  } catch (error) { showNotice(error.message, true); }
});

document.querySelector('#reset-invalid').addEventListener('click', () => {
  if (!confirm('Substituir o conteúdo local inválido por uma lista vazia?')) return;
  localStorage.removeItem(STORAGE_KEY); state = emptyState(); storageBlocked = false;
  document.querySelector('#reset-invalid').hidden = true; showNotice('', false); render();
});

load();
form.querySelectorAll('input,button').forEach((node) => { node.disabled = storageBlocked; });
document.querySelector('#export').disabled = storageBlocked;
importInput.disabled = storageBlocked;
render();
