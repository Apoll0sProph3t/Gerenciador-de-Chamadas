const storeKey = "chamados.store";
const roleEl = document.getElementById("role");
const tipoEl = document.getElementById("tipo");
const escalaEl = document.getElementById("escala");
const formEl = document.getElementById("create-form");
const tituloEl = document.getElementById("titulo");
const descricaoEl = document.getElementById("descricao");
const ticketsBody = document.getElementById("tickets-body");
const poBody = document.getElementById("po-body");
// filtros e contador removidos para simplificar a interface

let state = {
  role: "Central",
  tickets: []
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function load() {
  const raw = localStorage.getItem(storeKey);
  if (raw) {
    try {
      const data = JSON.parse(raw);
      if (Array.isArray(data)) state.tickets = data;
    } catch {}
  }
}

function save() {
  localStorage.setItem(storeKey, JSON.stringify(state.tickets));
}

function applyTipoRules() {
  const isMelhoria = tipoEl.value === "MELHORIA";
  escalaEl.disabled = !isMelhoria;
}

function createTicket(e) {
  e.preventDefault();
  const titulo = tituloEl.value.trim();
  const descricao = descricaoEl.value.trim();
  const tipo = tipoEl.value;
  const grande = tipo === "MELHORIA" && escalaEl.value === "Grande";
  if (!titulo || !descricao) return;
  let time = "Sustentação";
  let status = "Aberto";
  if (tipo === "MELHORIA" && grande) {
    time = "Projetos";
    status = "Aguardando Prioridade";
  } else if (tipo === "BUG") {
    time = "Sustentação";
    status = "Aberto";
  } else {
    time = "Sustentação";
    status = "Aberto";
  }
  const ticket = {
    id: uid(),
    titulo,
    descricao,
    tipo,
    grande,
    time,
    status,
    prioridade: null,
    criadoEm: Date.now()
  };
  state.tickets.unshift(ticket);
  save();
  formEl.reset();
  applyTipoRules();
  render();
}

function canAttend(t) {
  if (state.role === "Sustentação" && t.time === "Sustentação") {
    return t.status === "Aberto";
  }
  if (state.role === "Projetos" && t.time === "Projetos") {
    if (t.grande) return t.prioridade && (t.status === "Aguardando Prioridade" || t.status === "Aberto");
    return t.status === "Aberto";
  }
  return false;
}

function canClose(t) {
  if (state.role === "Sustentação" && t.time === "Sustentação") return t.status === "Em atendimento";
  if (state.role === "Projetos" && t.time === "Projetos") return t.status === "Em atendimento";
  return false;
}

function attend(id) {
  const t = state.tickets.find(x => x.id === id);
  if (!t) return;
  if (!canAttend(t)) return;
  t.status = "Em atendimento";
  save();
  render();
}

function closeTicket(id) {
  const t = state.tickets.find(x => x.id === id);
  if (!t) return;
  if (!canClose(t)) return;
  t.status = "Fechado";
  save();
  render();
}

function setPrioridade(id, prio) {
  const t = state.tickets.find(x => x.id === id);
  if (!t) return;
  if (state.role !== "PO") return;
  if (!(t.time === "Projetos" && t.grande)) return;
  t.prioridade = prio || null;
  if (t.status === "Aguardando Prioridade" && t.prioridade) t.status = "Aberto";
  save();
  render();
}

function badgeTipo(tipo) {
  const cls = tipo === "BUG" ? "bug" : "melhoria";
  return `<span class="badge ${cls}">${tipo}</span>`;
}

function badgeTime(time) {
  const cls = time === "Sustentação" ? "time-sus" : "time-proj";
  return `<span class="badge ${cls}">${time}</span>`;
}

function badgeStatus(status) {
  let cls = "status-aberto";
  if (status === "Aguardando Prioridade") cls = "status-prio";
  if (status === "Em atendimento") cls = "status-atend";
  if (status === "Fechado") cls = "status-fechado";
  return `<span class="badge ${cls}">${status}</span>`;
}

// função de filtros removida

function renderTickets() {
  ticketsBody.innerHTML = "";
  const items = state.tickets;
  for (const t of items) {
    const tr = document.createElement("tr");
    const actions = [];
    if (canAttend(t)) actions.push(`<button class="success" data-act="attend" data-id="${t.id}">Atender</button>`);
    if (canClose(t)) actions.push(`<button class="danger" data-act="close" data-id="${t.id}">Fechar</button>`);
    tr.innerHTML = `
      <td>${t.id.slice(0,6)}</td>
      <td>${t.titulo}</td>
      <td>${badgeTipo(t.tipo)}${t.grande ? " • Grande" : ""}</td>
      <td>${badgeTime(t.time)}</td>
      <td>${badgeStatus(t.status)}</td>
      <td>${t.prioridade || ""}</td>
      <td>${actions.join(" ")}</td>
    `;
    ticketsBody.appendChild(tr);
  }
}

function renderPO() {
  poBody.innerHTML = "";
  const items = state.tickets.filter(t => t.time === "Projetos" && t.grande);
  for (const t of items) {
    const tr = document.createElement("tr");
    const disabled = state.role !== "PO" ? "disabled" : "";
    tr.innerHTML = `
      <td>${t.id.slice(0,6)}</td>
      <td>${t.titulo}</td>
      <td>${badgeTipo(t.tipo)}</td>
      <td>${badgeStatus(t.status)}</td>
      <td>
        <select ${disabled} data-act="prio" data-id="${t.id}">
          <option value="">Sem prioridade</option>
          <option value="Alta" ${t.prioridade === "Alta" ? "selected" : ""}>Alta</option>
          <option value="Média" ${t.prioridade === "Média" ? "selected" : ""}>Média</option>
          <option value="Baixa" ${t.prioridade === "Baixa" ? "selected" : ""}>Baixa</option>
        </select>
      </td>
    `;
    poBody.appendChild(tr);
  }
}

// estatísticas no rodapé removidas

function render() {
  renderTickets();
  renderPO();
}

function onTableClick(e) {
  const el = e.target;
  if (!(el instanceof HTMLElement)) return;
  const act = el.getAttribute("data-act");
  const id = el.getAttribute("data-id");
  if (!act || !id) return;
  if (act === "attend") attend(id);
  if (act === "close") closeTicket(id);
}

function onPOChange(e) {
  const el = e.target;
  if (!(el instanceof HTMLElement)) return;
  const act = el.getAttribute("data-act");
  const id = el.getAttribute("data-id");
  if (act !== "prio" || !id) return;
  if (el.tagName === "SELECT") setPrioridade(id, el.value);
}

function init() {
  load();
  applyTipoRules();
  render();
}

tipoEl.addEventListener("change", applyTipoRules);
formEl.addEventListener("submit", createTicket);
ticketsBody.addEventListener("click", onTableClick);
poBody.addEventListener("change", onPOChange);
roleEl.addEventListener("change", () => {
  state.role = roleEl.value;
  render();
});
// listeners de filtros removidos

init();
