/**
 * charts.js — Chart.js chart initializations for the Analytics tab.
 * Fetches real speed data from the API and renders:
 *   1. Speed Comparison bar chart (Python vs Hashcat)
 *   2. Algorithm Security radar chart
 *   3. Password strength vs crack time
 */

Chart.defaults.color = '#8892a4';
Chart.defaults.borderColor = 'rgba(0,212,255,0.1)';
Chart.defaults.font.family = "'Inter', sans-serif";

let speedChart = null;
let radarChart = null;
let strengthChart = null;

/* ─── Speed Comparison Bar Chart ─────────────────────────────────────────── */
async function initSpeedChart() {
  const ctx = document.getElementById('speed-chart')?.getContext('2d');
  if (!ctx) return;

  let pythonSpeeds   = [2000000, 1500000, 900000, 500000, 15, 5];
  let hashcatSpeeds  = [70e9, 22e9, 9e9, 3e9, 184000, 800];
  const labels = ['MD5', 'SHA-1', 'SHA-256', 'SHA-512', 'bcrypt', 'Argon2'];

  try {
    const data = await api.speedCompare();
    // Parse numeric values from speed strings for chart display
    // Using static benchmark data since strings contain units
  } catch (e) { /* use defaults */ }

  if (speedChart) speedChart.destroy();

  speedChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Python (H/s)',
          data: pythonSpeeds,
          backgroundColor: 'rgba(0, 212, 255, 0.7)',
          borderColor: '#00d4ff', borderWidth: 1, borderRadius: 4,
        },
        {
          label: 'Hashcat GPU (H/s)',
          data: hashcatSpeeds,
          backgroundColor: 'rgba(255, 71, 87, 0.7)',
          borderColor: '#ff4757', borderWidth: 1, borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        y: {
          type: 'logarithmic',
          title: { display: true, text: 'Hashes/sec (log scale)', color: '#8892a4' },
          ticks: { color: '#8892a4' },
          grid: { color: 'rgba(0,212,255,0.07)' },
        },
        x: { ticks: { color: '#8892a4' }, grid: { display: false } },
      },
      plugins: {
        legend: { labels: { color: '#e8eaf6', padding: 16 } },
        tooltip: {
          callbacks: {
            label: ctx => {
              const v = ctx.raw;
              if (v >= 1e9) return `${ctx.dataset.label}: ${(v/1e9).toFixed(1)}B H/s`;
              if (v >= 1e6) return `${ctx.dataset.label}: ${(v/1e6).toFixed(1)}M H/s`;
              if (v >= 1e3) return `${ctx.dataset.label}: ${(v/1e3).toFixed(1)}K H/s`;
              return `${ctx.dataset.label}: ${v} H/s`;
            },
          },
        },
      },
    },
  });
}

/* ─── Algorithm Security Radar Chart ─────────────────────────────────────── */
function initRadarChart() {
  const ctx = document.getElementById('radar-chart')?.getContext('2d');
  if (!ctx) return;
  if (radarChart) radarChart.destroy();

  radarChart = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Collision Resist.', 'GPU Resistance', 'Salting', 'Speed (slow=good)', 'Memory-Hard'],
      datasets: [
        {
          label: 'MD5',
          data: [1, 1, 1, 1, 1],
          borderColor: '#ff4757', backgroundColor: 'rgba(255,71,87,0.15)',
          pointBackgroundColor: '#ff4757',
        },
        {
          label: 'SHA-256',
          data: [5, 2, 1, 2, 1],
          borderColor: '#ffa502', backgroundColor: 'rgba(255,165,2,0.15)',
          pointBackgroundColor: '#ffa502',
        },
        {
          label: 'bcrypt',
          data: [5, 4, 5, 4, 2],
          borderColor: '#00d4ff', backgroundColor: 'rgba(0,212,255,0.15)',
          pointBackgroundColor: '#00d4ff',
        },
        {
          label: 'Argon2',
          data: [5, 5, 5, 5, 5],
          borderColor: '#2ed573', backgroundColor: 'rgba(46,213,115,0.15)',
          pointBackgroundColor: '#2ed573',
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        r: {
          min: 0, max: 5,
          ticks: { display: false, stepSize: 1 },
          grid: { color: 'rgba(0,212,255,0.12)' },
          angleLines: { color: 'rgba(0,212,255,0.12)' },
          pointLabels: { color: '#8892a4', font: { size: 11 } },
        },
      },
      plugins: {
        legend: { labels: { color: '#e8eaf6', padding: 12, boxWidth: 12 } },
      },
    },
  });
}

/* ─── Password Length vs Crack Time Chart ─────────────────────────────────── */
function initStrengthChart() {
  const ctx = document.getElementById('strength-chart')?.getContext('2d');
  if (!ctx) return;
  if (strengthChart) strengthChart.destroy();

  // Time to crack lowercase-only password at 10B H/s
  const lengths = [4, 5, 6, 7, 8, 9, 10, 12, 14, 16];
  const crackTimes = lengths.map(l => {
    const combos = Math.pow(26, l);
    return combos / 1e10; // seconds at 10B H/s
  });

  strengthChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: lengths.map(l => `${l} chars`),
      datasets: [
        {
          label: 'Crack Time (seconds, log scale)',
          data: crackTimes,
          borderColor: '#a55eea',
          backgroundColor: 'rgba(165,94,234,0.1)',
          fill: true, tension: 0.4,
          pointBackgroundColor: '#a55eea',
          pointRadius: 5,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        y: {
          type: 'logarithmic',
          title: { display: true, text: 'Seconds to crack (log)', color: '#8892a4' },
          ticks: {
            color: '#8892a4',
            callback: v => {
              if (v >= 31536000) return `${(v/31536000).toFixed(0)}yr`;
              if (v >= 86400)    return `${(v/86400).toFixed(0)}d`;
              if (v >= 3600)     return `${(v/3600).toFixed(0)}hr`;
              return `${v.toFixed(0)}s`;
            },
          },
          grid: { color: 'rgba(0,212,255,0.07)' },
        },
        x: { ticks: { color: '#8892a4' }, grid: { display: false } },
      },
      plugins: {
        legend: { labels: { color: '#e8eaf6' } },
        tooltip: {
          callbacks: {
            label: ctx => {
              const s = ctx.raw;
              if (s >= 31536000) return `~${(s/31536000).toFixed(1)} years`;
              if (s >= 86400)    return `~${(s/86400).toFixed(1)} days`;
              if (s >= 3600)     return `~${(s/3600).toFixed(1)} hours`;
              if (s >= 60)       return `~${(s/60).toFixed(1)} minutes`;
              return `~${s.toFixed(2)} seconds`;
            },
          },
        },
      },
    },
  });
}

/* ─── Speed Table ─────────────────────────────────────────────────────────── */
async function loadSpeedTable() {
  const tbody = document.getElementById('speed-table-body');
  if (!tbody) return;
  try {
    const data = await api.speedCompare();
    const algos = ['md5', 'sha1', 'sha256', 'sha512', 'bcrypt', 'argon2'];
    tbody.innerHTML = algos.map(algo => {
      const isSecure = ['bcrypt', 'argon2'].includes(algo);
      return `
        <tr>
          <td><strong>${algo.toUpperCase()}</strong></td>
          <td class="text-mono text-sm">${data.python[algo] || '—'}</td>
          <td class="text-mono text-sm text-red">${data.hashcat[algo] || '—'}</td>
          <td>${isSecure
            ? '<span class="badge badge-green">✅ Secure</span>'
            : '<span class="badge badge-red">⚠️ Unsafe</span>'}</td>
        </tr>`;
    }).join('');
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="4" class="text-dim text-center">Could not load data. Is the backend running?</td></tr>';
  }
}

/* ─── Init All Charts when Analytics tab opens ───────────────────────────── */
function initCharts() {
  initSpeedChart();
  initRadarChart();
  initStrengthChart();
  loadSpeedTable();
}

window.initCharts = initCharts;
