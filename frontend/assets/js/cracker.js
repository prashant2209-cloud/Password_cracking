/**
 * cracker.js — Crack Lab logic.
 * Handles all 4 attack modes, live attempt counter, progress animation,
 * wordlist generator, and mutation engine.
 */

let crackInterval = null;

/* ─── Live Attempt Counter ──────────────────────────────────────────────── */
function startAttemptCounter(el) {
  let count = 0;
  crackInterval = setInterval(() => {
    count += Math.floor(Math.random() * 8000 + 2000);
    if (el) el.textContent = count.toLocaleString();
  }, 100);
}

function stopAttemptCounter() {
  if (crackInterval) { clearInterval(crackInterval); crackInterval = null; }
}

/* ─── Terminal Output Helpers ───────────────────────────────────────────── */
function termLog(termId, line, cls = '') {
  const el = document.getElementById(termId);
  if (!el) return;
  const span = document.createElement('div');
  span.innerHTML = cls ? `<span class="${cls}">${line}</span>` : line;
  el.appendChild(span);
  el.scrollTop = el.scrollHeight;
}

function termClear(termId) {
  const el = document.getElementById(termId);
  if (el) el.innerHTML = '';
}

/* ─── Main Crack Function ────────────────────────────────────────────────── */
async function runCrack() {
  const hashVal    = document.getElementById('crack-hash').value.trim();
  const algorithm  = document.getElementById('crack-algo').value;
  const attackType = document.getElementById('attack-type').value;

  if (!hashVal) { showToast('Enter a hash to crack.', 'warn'); return; }

  // Collect attack-specific params
  let body = { hash_value: hashVal, algorithm, attack_type: attackType };

  if (attackType === 'dictionary' || attackType === 'hybrid') {
    const raw = document.getElementById('crack-wordlist').value;
    const words = raw.split(/[\n,]+/).map(w => w.trim()).filter(Boolean);
    if (!words.length) { showToast('Add words to the wordlist.', 'warn'); return; }
    body.wordlist = words;
  }
  if (attackType === 'brute_force') {
    body.charset = document.getElementById('bf-charset').value;
    body.min_len = parseInt(document.getElementById('bf-minlen').value);
    body.max_len = parseInt(document.getElementById('bf-maxlen').value);
  }
  if (attackType === 'mask') {
    body.mask = document.getElementById('mask-pattern').value.trim();
    if (!body.mask) { showToast('Enter a mask pattern.', 'warn'); return; }
  }

  // UI Setup
  const btn        = document.getElementById('btn-crack');
  const attemptsEl = document.getElementById('live-attempts');
  const progressFill = document.getElementById('crack-progress-fill');
  const progressLabel = document.getElementById('crack-progress-label');
  const resultBox  = document.getElementById('crack-result');

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Cracking…';
  termClear('crack-terminal');
  resultBox.className = 'alert alert-info mt-2';
  resultBox.textContent = '🔄 Running attack…';
  resultBox.style.display = 'flex';

  // Animate progress bar
  let progress = 0;
  const progInterval = setInterval(() => {
    progress = Math.min(progress + Math.random() * 4, 92);
    if (progressFill) progressFill.style.width = progress + '%';
    if (progressLabel) progressLabel.textContent = `${progress.toFixed(0)}%`;
  }, 200);

  startAttemptCounter(attemptsEl);

  // Terminal log
  const ts = new Date().toLocaleTimeString();
  termLog('crack-terminal', `[${ts}] Starting ${attackType} attack on ${algorithm} hash…`, 'cyan');
  termLog('crack-terminal', `[${ts}] Hash: ${hashVal.substring(0, 24)}…`, 'dim');

  try {
    const data = await api.crack(body);
    stopAttemptCounter();
    clearInterval(progInterval);

    // Final progress
    if (progressFill) progressFill.style.width = '100%';
    if (progressLabel) progressLabel.textContent = '100%';
    if (attemptsEl) attemptsEl.textContent = data.attempts.toLocaleString();

    termLog('crack-terminal', `[${ts}] Attempts: ${data.attempts.toLocaleString()}`, 'dim');
    termLog('crack-terminal', `[${ts}] Time: ${data.time_taken_ms}ms`, 'dim');

    // Update stats
    document.getElementById('stat-attempts').textContent = data.attempts.toLocaleString();
    document.getElementById('stat-time').textContent     = `${data.time_taken_ms}ms`;

    if (data.found) {
      progressFill?.classList.add('success');
      termLog('crack-terminal', `✅ PASSWORD CRACKED: ${data.password}`, 'green');
      resultBox.className = 'alert alert-success mt-2';
      resultBox.innerHTML = `🎉 <strong>Password Found:</strong> <code style="font-size:1.1em;color:#2ed573">${data.password}</code>`;
      document.getElementById('stat-result').textContent = data.password;
      showToast(`Cracked! Password: ${data.password}`, 'success');
    } else {
      progressFill?.classList.add('danger');
      termLog('crack-terminal', '❌ Password not found in this attack.', 'red');
      if (data.estimated_full_time) {
        termLog('crack-terminal', `⏱ Estimated time to exhaust: ${data.estimated_full_time}`, 'yellow');
      }
      resultBox.className = 'alert alert-error mt-2';
      resultBox.innerHTML = `❌ <strong>Not Found.</strong> ${data.estimated_full_time ? `Est. full time: ${data.estimated_full_time}` : ''}`;
      document.getElementById('stat-result').textContent = 'Not Found';
      showToast('Password not cracked with this attack.', 'warn');
    }
  } catch (err) {
    stopAttemptCounter();
    clearInterval(progInterval);
    termLog('crack-terminal', `ERROR: ${err.message}`, 'red');
    resultBox.className = 'alert alert-error mt-2';
    resultBox.textContent = `⚠️ ${err.message}`;
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '⚡ Run Attack';
  }
}

/* ─── Attack Type UI Toggle ─────────────────────────────────────────────── */
function updateAttackUI() {
  const type = document.getElementById('attack-type')?.value;
  ['wordlist-section', 'brute-section', 'mask-section'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  if (type === 'dictionary' || type === 'hybrid') {
    document.getElementById('wordlist-section').style.display = 'block';
  } else if (type === 'brute_force') {
    document.getElementById('brute-section').style.display = 'block';
  } else if (type === 'mask') {
    document.getElementById('mask-section').style.display = 'block';
  }
}

/* ─── Wordlist Generator ────────────────────────────────────────────────── */
async function generateWordlist() {
  const charset = document.getElementById('wl-charset').value;
  const min_len = parseInt(document.getElementById('wl-min').value);
  const max_len = parseInt(document.getElementById('wl-max').value);
  const output  = document.getElementById('wl-output');

  output.innerHTML = '<span class="dim">Generating…</span>';
  try {
    const data = await api.genWordlist({ charset, min_len, max_len });
    output.textContent = data.preview.join(', ');
    showToast(`Generated ${data.preview.length} preview words.`, 'success');
  } catch (err) {
    output.innerHTML = `<span class="red">${err.message}</span>`;
  }
}

/* ─── Mutation Engine ───────────────────────────────────────────────────── */
async function runMutations() {
  const raw   = document.getElementById('mutation-input').value;
  const words = raw.split(/[\n,]+/).map(w => w.trim()).filter(Boolean);
  const output = document.getElementById('mutation-output');

  if (!words.length) { showToast('Enter base words to mutate.', 'warn'); return; }

  output.innerHTML = '<span class="dim">Mutating…</span>';
  try {
    const data = await api.mutate(words);
    output.textContent = data.mutations.join(', ');
    showToast(`${data.count} mutations generated.`, 'success');
  } catch (err) {
    output.innerHTML = `<span class="red">${err.message}</span>`;
  }
}

/* ─── Quick Hash Helper (for Crack Lab pre-fill) ────────────────────────── */
async function quickHash() {
  const text = document.getElementById('quick-hash-input')?.value.trim();
  const algo = document.getElementById('quick-hash-algo')?.value;
  const out  = document.getElementById('quick-hash-output');
  if (!text || !out) return;

  out.textContent = 'Hashing…';
  try {
    const data = await api.hash({ text, algorithm: algo, cost_factor: 12 });
    out.textContent = data.hash;
    // Copy into crack input for convenience
    document.getElementById('crack-hash').value = data.hash;
    document.getElementById('crack-algo').value  = algo;
  } catch (err) {
    out.textContent = err.message;
  }
}

/* ─── Event Listeners ────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('attack-type')?.addEventListener('change', updateAttackUI);
  updateAttackUI();
});

window.runCrack       = runCrack;
window.generateWordlist = generateWordlist;
window.runMutations   = runMutations;
window.quickHash      = quickHash;
window.updateAttackUI = updateAttackUI;
