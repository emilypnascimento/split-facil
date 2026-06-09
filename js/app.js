// js/app.js

// ─────────────────────────────────────────
//  SHARED HELPERS
// ─────────────────────────────────────────

function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function getInitials(name) {
  return name.trim().charAt(0).toUpperCase();
}

// ─────────────────────────────────────────
//  INDEX PAGE  (index.html)
// ─────────────────────────────────────────

function initIndexPage() {
  const createBtn = document.getElementById('btn-create');
  const joinBtn = document.getElementById('btn-join');
  const groupNameInput = document.getElementById('group-name');
  const joinLinkInput = document.getElementById('join-link');

  if (!createBtn) return; // not on this page

  createBtn.addEventListener('click', () => {
    const name = groupNameInput.value.trim();
    if (!name) {
      showToast('Digite o nome do grupo!');
      return;
    }

    const group = {
      id:           generateId(),
      name:         name,
      createdAt:    new Date().toISOString(),
      participants: [],
      items:        []
    };

    saveGroup(group);
    window.location.href = 'group.html?id=' + group.id;
  });

  // Allow pressing Enter to create
  groupNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') createBtn.click();
  });

  joinBtn.addEventListener('click', () => {
    const raw = joinLinkInput.value.trim();
    // Accept full URL or just the ID
    if (raw.includes('id=')) {
      const id = new URL(raw).searchParams.get('id');
      window.location.href = 'group.html?id=' + id;
    } else if (raw.length === 6) {
      window.location.href = 'group.html?id=' + raw.toUpperCase();
    } else {
      showToast('Link inválido. Tente novamente.');
    }
  });
}

// ─────────────────────────────────────────
//  GROUP PAGE  (group.html)
// ─────────────────────────────────────────

let currentGroup = null;

function initGroupPage() {
  const groupId = getGroupIdFromURL();
  if (!groupId) { window.location.href = 'index.html'; return; }

  currentGroup = loadGroup(groupId);
  if (!currentGroup) {
    showToast('Grupo não encontrado!');
    setTimeout(() => window.location.href = 'index.html', 1500);
    return;
  }

  // Show group name
  document.getElementById('group-title').textContent = currentGroup.name;
  document.getElementById('group-id-display').textContent = 'Código: ' + currentGroup.id;

  renderParticipants();
  renderItems();
  updateTotal();

  // ── Add participant ──
  document.getElementById('btn-add-participant').addEventListener('click', addParticipant);
  document.getElementById('participant-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addParticipant();
  });

  // ── Add item ──
  document.getElementById('btn-add-item').addEventListener('click', addItem);

  // ── Go to summary ──
  document.getElementById('btn-summary').addEventListener('click', () => {
    if (currentGroup.participants.length === 0) {
      showToast('Adicione pelo menos um participante!');
      return;
    }
    if (currentGroup.items.length === 0) {
      showToast('Adicione pelo menos um item!');
      return;
    }
    saveGroup(currentGroup);
    window.location.href = 'summary.html?id=' + currentGroup.id;
  });
}

function addParticipant() {
  const input = document.getElementById('participant-name');
  const name  = input.value.trim();
  if (!name) { showToast('Digite um nome!'); return; }

  const duplicate = currentGroup.participants.some(
    p => p.name.toLowerCase() === name.toLowerCase()
  );
  if (duplicate) { showToast('Participante já adicionado!'); return; }

  currentGroup.participants.push({
    id:   'p' + generateId(),
    name: name,
    pix:  ''
  });

  saveGroup(currentGroup);
  input.value = '';
  input.focus();
  renderParticipants();
  renderItems(); // refresh consumer chips
}

function removeParticipant(participantId) {
  currentGroup.participants = currentGroup.participants.filter(p => p.id !== participantId);
  // Remove from all items
  currentGroup.items.forEach(item => {
    item.consumers = item.consumers.filter(id => id !== participantId);
  });
  saveGroup(currentGroup);
  renderParticipants();
  renderItems();
  updateTotal();
}

function renderParticipants() {
  const list = document.getElementById('participant-list');
  if (currentGroup.participants.length === 0) {
    list.innerHTML = '<p class="empty-state">Nenhum participante ainda.</p>';
    return;
  }

  list.innerHTML = currentGroup.participants.map(p => `
    <div class="participant-item">
      <div class="participant-avatar">${getInitials(p.name)}</div>
      <span class="participant-name">${p.name}</span>
      <button class="btn btn-danger" onclick="removeParticipant('${p.id}')">Remover</button>
    </div>
  `).join('');
}

function addItem() {
  const descInput  = document.getElementById('item-desc');
  const valueInput = document.getElementById('item-value');

  const desc  = descInput.value.trim();
  const value = parseFloat(valueInput.value.replace(',', '.'));

  if (!desc)          { showToast('Digite a descrição do item!'); return; }
  if (isNaN(value) || value <= 0) { showToast('Digite um valor válido!'); return; }
  if (currentGroup.participants.length === 0) {
    showToast('Adicione participantes primeiro!');
    return;
  }

  currentGroup.items.push({
    id:        'i' + generateId(),
    description: desc,
    value:     value,
    consumers: currentGroup.participants.map(p => p.id) // default: everyone
  });

  saveGroup(currentGroup);
  descInput.value  = '';
  valueInput.value = '';
  descInput.focus();
  renderItems();
  updateTotal();
}

function removeItem(itemId) {
  currentGroup.items = currentGroup.items.filter(i => i.id !== itemId);
  saveGroup(currentGroup);
  renderItems();
  updateTotal();
}

function toggleConsumer(itemId, participantId) {
  const item = currentGroup.items.find(i => i.id === itemId);
  if (!item) return;

  const idx = item.consumers.indexOf(participantId);
  if (idx === -1) {
    item.consumers.push(participantId);
  } else {
    if (item.consumers.length === 1) {
      showToast('Pelo menos uma pessoa deve consumir o item!');
      return;
    }
    item.consumers.splice(idx, 1);
  }

  saveGroup(currentGroup);
  renderItems();
  updateTotal();
}

function renderItems() {
  const list = document.getElementById('item-list');
  if (currentGroup.items.length === 0) {
    list.innerHTML = '<p class="empty-state">Nenhum item ainda.</p>';
    return;
  }

  list.innerHTML = currentGroup.items.map(item => {
    const chips = currentGroup.participants.map(p => {
      const selected = item.consumers.includes(p.id) ? 'selected' : '';
      return `
        <div class="consumer-chip ${selected}"
             onclick="toggleConsumer('${item.id}', '${p.id}')">
          ${getInitials(p.name)} ${p.name}
        </div>
      `;
    }).join('');

    const perPerson = item.consumers.length > 0
      ? formatCurrency(item.value / item.consumers.length)
      : '—';

    return `
      <div class="item-card">
        <div class="item-header">
          <span class="item-desc">${item.description}</span>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="item-value">${formatCurrency(item.value)}</span>
            <button class="btn btn-danger" onclick="removeItem('${item.id}')">✕</button>
          </div>
        </div>
        <div class="item-consumers">${chips}</div>
        <p style="font-size:12px;color:var(--muted);margin-top:8px;">
          ${perPerson} por pessoa (${item.consumers.length} pessoas)
        </p>
      </div>
    `;
  }).join('');
}

function updateTotal() {
  const total = currentGroup.items.reduce((sum, item) => sum + item.value, 0);
  const el = document.getElementById('total-value');
  if (el) el.textContent = formatCurrency(total);
}

// ─────────────────────────────────────────
//  SUMMARY PAGE  (summary.html)
// ─────────────────────────────────────────

function initSummaryPage() {
  const groupId = getGroupIdFromURL();
  if (!groupId) { window.location.href = 'index.html'; return; }

  const group = loadGroup(groupId);
  if (!group) {
    showToast('Grupo não encontrado!');
    setTimeout(() => window.location.href = 'index.html', 1500);
    return;
  }

  document.getElementById('summary-title').textContent = group.name;

  const totals = calculateSplit(group);
  renderSummary(group, totals);

  document.getElementById('btn-copy-link').addEventListener('click', () => {
    copyLink(groupId);
  });

  document.getElementById('btn-whatsapp').addEventListener('click', () => {
    shareWhatsApp(groupId, group.name);
  });

  document.getElementById('btn-new-group').addEventListener('click', () => {
    window.location.href = 'index.html';
  });
}

function calculateSplit(group) {
  // How much each person owes in total
  const owes = {};
  group.participants.forEach(p => owes[p.id] = 0);

  group.items.forEach(item => {
    if (item.consumers.length === 0) return;
    const share = item.value / item.consumers.length;
    item.consumers.forEach(id => {
      owes[id] = (owes[id] || 0) + share;
    });
  });

  return owes;
}

function renderSummary(group, totals) {
  const container = document.getElementById('summary-list');
  const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0);

  document.getElementById('grand-total').textContent = formatCurrency(grandTotal);

  container.innerHTML = group.participants.map(p => {
    const amount = totals[p.id] || 0;
    const pixTag = p.pix
      ? `<span class="pix-tag">PIX: ${p.pix}</span>`
      : '';

    // Show breakdown per item
    const breakdown = group.items
      .filter(item => item.consumers.includes(p.id))
      .map(item => {
        const share = item.value / item.consumers.length;
        return `${item.description}: ${formatCurrency(share)}`;
      }).join(' · ');

    return `
      <div class="summary-person">
        <div class="summary-person-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="participant-avatar">${getInitials(p.name)}</div>
            <span class="summary-name">${p.name}</span>
          </div>
          <span class="summary-amount">${formatCurrency(amount)}</span>
        </div>
        <p class="summary-detail">${breakdown || 'Nenhum item'}</p>
        ${pixTag}
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────
//  BOOT — runs on every page
// ─────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;

  if (page === 'index')   initIndexPage();
  if (page === 'group')   initGroupPage();
  if (page === 'summary') initSummaryPage();
});