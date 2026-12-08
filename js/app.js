/* ============================================
   app.js — Main Application Logic
   ============================================ */

/* ---- Toast Notification System ---- */
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  // Auto remove after 3.5s
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/* ---- Popup Close ---- */
function closePopup() {
  const popup = document.getElementById('alertPopup');
  if (popup) popup.classList.add('hidden');
}

/* ---- System Toggle (ON/OFF) ---- */
let systemActive = true;

function toggleSystem() {
  systemActive = !systemActive;

  const btn        = document.getElementById('toggleSystem');
  const statusDot  = document.querySelector('.status-dot');
  const statusText = document.querySelector('.system-status span:last-child');

  if (systemActive) {
    // Turn ON
    btn.innerHTML = '<i class="fas fa-power-off"></i> System OFF';
    btn.classList.remove('off');
    statusDot.className  = 'status-dot active';
    statusText.textContent = 'System Active';
    DetectionEngine.setSystemOn(true);
    showToast('✅ System ON ho gaya — Monitoring shuru', 'success');

    // Remove overlay
    const overlay = document.getElementById('systemOffOverlay');
    if (overlay) overlay.classList.remove('visible');

  } else {
    // Turn OFF
    btn.innerHTML = '<i class="fas fa-power-off"></i> System ON';
    btn.classList.add('off');
    statusDot.className  = 'status-dot inactive';
    statusText.textContent = 'System Inactive';
    DetectionEngine.setSystemOn(false);
    showToast('⏹️ System band ho gaya', 'warning');

    // Show overlay
    _showOffOverlay();
  }
}

function _showOffOverlay() {
  let overlay = document.getElementById('systemOffOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'systemOffOverlay';
    overlay.className = 'system-off-overlay';
    overlay.innerHTML = `
      <div class="system-off-box">
        <i class="fas fa-power-off"></i>
        <h2>System Band Hai</h2>
        <p style="color:var(--text-muted);font-size:0.9rem;margin-top:8px;">
          Monitoring rok di gayi hai.<br/>Wapas ON karne ke liye button dabao.
        </p>
      </div>
    `;
    document.body.appendChild(overlay);
  }
  overlay.classList.add('visible');
}

/* ---- Sensitivity Controls ---- */
function updateSensitivity(value) {
  const el = document.getElementById('sensitivityValue');
  if (el) el.textContent = value;
}

function updateDelay(value) {
  const el = document.getElementById('delayValue');
  if (el) el.textContent = value + 's';
}

/* ---- Keyboard Shortcut: Press SPACE to simulate intrusion ---- */
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !e.target.matches('input, textarea, button')) {
    e.preventDefault();
    simulateIntrusion();
  }
  // ESC to close popup
  if (e.code === 'Escape') {
    closePopup();
  }
});

/* ---- Mobile: Double-tap on field map to simulate intrusion ---- */
let lastTap = 0;
document.addEventListener('touchend', (e) => {
  const now = Date.now();
  const fieldMap = e.target.closest('.field-map');
  if (fieldMap && now - lastTap < 300) {
    simulateIntrusion();
  }
  lastTap = now;
});

/* ---- Click outside popup to dismiss ---- */
document.getElementById('alertPopup')?.addEventListener('click', function(e) {
  if (e.target === this) closePopup();
});

/* ---- App Initialization ---- */
function initApp() {
  // Start auto simulation (random intrusions every 20–40s for demo)
  DetectionEngine.startAutoSim();

  // Welcome toast
  setTimeout(() => {
    showToast('🛡️ AnimalGuard System Ready — Monitoring shuru ho gayi!', 'success');
  }, 800);

  setTimeout(() => {
    showToast('💡 Tip: "Simulate Intrusion" button dabao ya SPACE key use karo', 'info');
  }, 2500);

  console.log('%cAnimalGuard System Initialized', 'color:#22c55e;font-size:16px;font-weight:bold;');
  console.log('%cHumane Animal Intrusion Detection & Deterrent System', 'color:#94a3b8;');
}

// Start when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);
