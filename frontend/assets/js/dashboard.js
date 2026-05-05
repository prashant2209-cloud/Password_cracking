/**
 * dashboard.js — Tab router and app bootstrap.
 * Initializes charts lazily when Analytics tab first opens.
 */

let chartsLoaded = false;

function switchTab(tabId) {
  // Update tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  // Show correct content
  document.querySelectorAll('.tab-content').forEach(section => {
    section.classList.toggle('active', section.id === `tab-${tabId}`);
  });
  // Lazy-load charts
  if (tabId === 'analytics' && !chartsLoaded) {
    chartsLoaded = true;
    initCharts();
  }
  if (tabId === 'history') {
    loadHistory();
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  // Restore auth session
  await auth.init();

  // Wire up tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Wire up modal close on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  });

  // Load dashboard
  loadDashboard();
});

window.switchTab = switchTab;
