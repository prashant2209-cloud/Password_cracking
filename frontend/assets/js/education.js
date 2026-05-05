/**
 * education.js — Accordion logic and educational content rendering.
 */

function toggleAccordion(headerId) {
  const header = document.getElementById(headerId);
  const bodyId = headerId.replace('hdr-', 'body-');
  const body   = document.getElementById(bodyId);
  if (!header || !body) return;

  const isOpen = header.classList.contains('open');

  // Close all others
  document.querySelectorAll('.accordion-header.open').forEach(h => {
    h.classList.remove('open');
    const b = document.getElementById(h.id.replace('hdr-', 'body-'));
    if (b) b.classList.remove('open');
  });

  if (!isOpen) {
    header.classList.add('open');
    body.classList.add('open');
  }
}
window.toggleAccordion = toggleAccordion;

/* ─── History Tab ─────────────────────────────────────────────────────────── */
async function loadHistory() {
  const tbody = document.getElementById('history-tbody');
  const empty = document.getElementById('history-empty');
  if (!tbody) return;

  if (!auth.isLoggedIn()) {
    if (empty) { empty.style.display='block'; empty.textContent='Log in to view your history.'; }
    tbody.innerHTML = '';
    return;
  }

  tbody.innerHTML = '<tr><td colspan="7" class="text-dim text-center">Loading…</td></tr>';
  try {
    const rows = await api.getHistory(50);
    if (!rows.length) {
      tbody.innerHTML = '';
      if (empty) { empty.style.display='block'; empty.textContent='No experiments yet. Run a crack attack first!'; }
      return;
    }
    if (empty) empty.style.display = 'none';
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td class="text-mono text-xs">${r.hash_value}</td>
        <td><span class="badge badge-cyan">${r.algorithm}</span></td>
        <td>${r.attack_type.replace('_',' ')}</td>
        <td>${r.found
          ? `<span class="badge badge-green">✅ ${r.result_password}</span>`
          : '<span class="badge badge-red">❌ Not Found</span>'}</td>
        <td class="text-mono text-sm">${r.attempts?.toLocaleString()}</td>
        <td class="text-mono text-sm">${r.time_taken_ms}ms</td>
        <td>
          <button class="btn btn-ghost btn-sm" onclick="deleteExp(${r.id})">🗑</button>
        </td>
      </tr>`).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-red">${err.message}</td></tr>`;
  }
}

async function deleteExp(id) {
  try {
    await api.deleteExp(id);
    showToast('Experiment deleted.', 'info');
    loadHistory();
  } catch(err) {
    showToast(err.message, 'error');
  }
}

function exportHistory(format) {
  const token = localStorage.getItem('token');
  if (!token) { showToast('Log in to export history.', 'warn'); return; }
  window.open(`http://127.0.0.1:8000/history/export/${format}`, '_blank');
}

window.loadHistory  = loadHistory;
window.deleteExp    = deleteExp;
window.exportHistory = exportHistory;

/* ─── Dashboard stats ─────────────────────────────────────────────────────── */
async function loadDashboard() {
  // Check API health
  const statusEl = document.getElementById('api-status');
  try {
    await fetch('http://127.0.0.1:8000/');
    if (statusEl) {
      statusEl.textContent = '🟢 Online';
      statusEl.style.color = 'var(--green)';
    }
  } catch {
    if (statusEl) {
      statusEl.textContent = '🔴 Offline — Start the backend first';
      statusEl.style.color = 'var(--red)';
    }
  }
}
window.loadDashboard = loadDashboard;
