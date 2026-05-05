/**
 * hasher.js — Hash Lab logic.
 * Handles hash generation, algorithm info display, and strength meter.
 */

/* ─── Password Strength Calculator ──────────────────────────────────────── */
function calcEntropy(password) {
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 32;
  return password.length * Math.log2(pool || 1);
}

function getStrengthLevel(entropy) {
  if (entropy < 28) return { level: 0, label: 'Very Weak', color: 'danger' };
  if (entropy < 40) return { level: 1, label: 'Weak',      color: 'danger' };
  if (entropy < 55) return { level: 2, label: 'Fair',      color: 'warn'   };
  if (entropy < 70) return { level: 3, label: 'Good',      color: 'good'   };
  return               { level: 4, label: 'Strong! 💪',  color: 'strong' };
}

function getCrackTime(entropy) {
  // Assuming MD5 cracking at 10 billion guesses/sec
  const guesses = Math.pow(2, entropy);
  const secs = guesses / 1e10;
  if (secs < 0.001) return 'Instantly';
  if (secs < 1)     return 'Less than 1 second';
  if (secs < 60)    return `~${secs.toFixed(0)} seconds`;
  if (secs < 3600)  return `~${(secs/60).toFixed(0)} minutes`;
  if (secs < 86400) return `~${(secs/3600).toFixed(1)} hours`;
  if (secs < 31536000) return `~${(secs/86400).toFixed(0)} days`;
  return `~${(secs/31536000).toFixed(0)} years`;
}

function updateStrengthMeter(password) {
  const entropy  = calcEntropy(password);
  const strength = getStrengthLevel(entropy);
  const segs     = document.querySelectorAll('.strength-seg');
  const lbl      = document.getElementById('strength-label');
  const entropyEl= document.getElementById('entropy-value');
  const crackEl  = document.getElementById('crack-time-estimate');

  segs.forEach((seg, i) => {
    seg.className = 'strength-seg';
    if (i <= strength.level) seg.classList.add(strength.color);
  });

  if (lbl)      lbl.textContent = password ? `${strength.label}` : '';
  if (entropyEl) entropyEl.textContent = password ? `${entropy.toFixed(1)} bits` : '—';
  if (crackEl)   crackEl.textContent   = password ? getCrackTime(entropy) : '—';
}

/* ─── Hash Generation ───────────────────────────────────────────────────── */
async function generateHash() {
  const text      = document.getElementById('hash-text').value.trim();
  const algorithm = document.getElementById('hash-algo').value;
  const costFactor= parseInt(document.getElementById('hash-cost')?.value || 12);

  if (!text) { showToast('Enter a password to hash.', 'warn'); return; }

  const btn     = document.getElementById('btn-hash');
  const output  = document.getElementById('hash-output');
  const timeBadge = document.getElementById('hash-time');

  btn.disabled = true;
  output.innerHTML = '<span class="dim">⏳ Hashing…</span>';

  try {
    const data = await api.hash({ text, algorithm, cost_factor: costFactor });

    output.textContent = data.hash;
    if (timeBadge) timeBadge.textContent = `${data.time_ms} ms`;

    // Show algorithm security info
    updateAlgoInfo(algorithm, data);
    updateStrengthMeter(text);

    showToast(`Hashed with ${algorithm} in ${data.time_ms}ms`, 'success');
  } catch (err) {
    output.innerHTML = `<span class="red">Error: ${err.message}</span>`;
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

function updateAlgoInfo(algorithm, data) {
  const secureAlgos = ['bcrypt', 'argon2'];
  const banner      = document.getElementById('algo-banner');
  if (!banner) return;

  if (secureAlgos.includes(algorithm)) {
    banner.className = 'alert alert-success mt-2';
    banner.innerHTML = `✅ <strong>${algorithm}</strong> is <strong>secure</strong>. 
      It's ${data.salt_used ? 'automatically salted' : ''} and intentionally slow 
      ${data.cost_factor ? `(cost factor: ${data.cost_factor})` : ''}.
      Even with a GPU, cracking this would take an astronomical amount of time.`;
  } else {
    banner.className = 'alert alert-warn mt-2';
    banner.innerHTML = `⚠️ <strong>${algorithm}</strong> is <strong>NOT recommended</strong> for passwords. 
      It's fast (${data.time_ms}ms) and not salted — 
      a GPU can compute billions per second, making it trivially crackable.`;
  }
  banner.style.display = 'flex';
}

/* ─── Copy to Clipboard ─────────────────────────────────────────────────── */
function copyHash() {
  const text = document.getElementById('hash-output').textContent;
  if (!text || text.includes('⏳') || text.includes('appear')) return;
  navigator.clipboard.writeText(text).then(() => showToast('Hash copied!', 'success'));
}

/* ─── Cost Factor Slider Update ─────────────────────────────────────────── */
function updateCostDisplay() {
  const val = document.getElementById('hash-cost')?.value;
  const display = document.getElementById('cost-display');
  if (display) display.textContent = val;

  // bcrypt cost: 2^rounds iterations
  const iters  = Math.pow(2, parseInt(val));
  const label  = document.getElementById('cost-info');
  if (label) label.textContent = `~${iters.toLocaleString()} iterations`;
}

/* ─── Attach Listeners ──────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('hash-text')?.addEventListener('input', e => {
    updateStrengthMeter(e.target.value);
  });
  document.getElementById('hash-cost')?.addEventListener('input', updateCostDisplay);
  document.getElementById('hash-algo')?.addEventListener('change', e => {
    const costRow = document.getElementById('cost-factor-row');
    if (costRow) costRow.style.display = e.target.value === 'bcrypt' ? 'block' : 'none';
  });
});

window.generateHash = generateHash;
window.copyHash     = copyHash;
window.updateCostDisplay = updateCostDisplay;
