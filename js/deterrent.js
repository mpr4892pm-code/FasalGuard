/* ============================================
   deterrent.js — Humane Deterrent Controls
   ============================================ */

const DeterrentSystem = (() => {

  // Active deterrents state
  const state = {
    ultrasonic: false,
    siren:      false,
    light:      false,
    sprinkler:  false,
    predator:   false,
    autoMode:   true,
  };

  // Deterrent descriptions for toasts/logs
  const info = {
    ultrasonic: { label: 'Ultrasonic Sound',   icon: '📡', color: 'info'    },
    siren:      { label: 'Alarm Siren',         icon: '🔊', color: 'warning' },
    light:      { label: 'Flash Lights',        icon: '💡', color: 'warning' },
    sprinkler:  { label: 'Water Sprinkler',     icon: '💧', color: 'info'    },
    predator:   { label: 'Predator Sounds',     icon: '🦁', color: 'warning' },
  };

  // Active bar element (created once)
  let activeBar = null;

  function _ensureBar() {
    if (!activeBar) {
      activeBar = document.createElement('div');
      activeBar.className = 'deterrent-active-bar';
      activeBar.id = 'deterrentBar';
      activeBar.innerHTML = `<i class="fas fa-bolt"></i> <span id="deterrentBarText">Deterrent Active</span>
        <button onclick="stopAllDeterrents()" style="margin-left:16px;padding:4px 12px;background:rgba(0,0,0,0.3);border:1px solid rgba(255,255,255,0.3);color:#fff;border-radius:6px;cursor:pointer;font-size:0.8rem;">
          Stop All
        </button>`;
      document.body.appendChild(activeBar);
    }
  }

  function _updateBar() {
    _ensureBar();
    const active = Object.keys(state)
      .filter(k => k !== 'autoMode' && state[k])
      .map(k => info[k].icon + ' ' + info[k].label);

    if (active.length > 0) {
      document.getElementById('deterrentBarText').textContent =
        'Active: ' + active.join('  |  ');
      activeBar.classList.add('visible');
    } else {
      activeBar.classList.remove('visible');
    }
  }

  function activate(type) {
    if (state[type]) return; // already on
    state[type] = true;

    // Update UI toggle
    const toggle = document.getElementById('toggle-' + type);
    if (toggle) toggle.checked = true;

    // Highlight card
    const card = document.getElementById('det-' + type);
    if (card) card.classList.add('active');

    _updateBar();
    showToast(info[type].icon + ' ' + info[type].label + ' — Activated!', info[type].color);
  }

  function deactivate(type) {
    if (!state[type]) return;
    state[type] = false;

    const toggle = document.getElementById('toggle-' + type);
    if (toggle) toggle.checked = false;

    const card = document.getElementById('det-' + type);
    if (card) card.classList.remove('active');

    _updateBar();
    showToast(info[type].icon + ' ' + info[type].label + ' — Deactivated', 'info');
  }

  function activateAll() {
    Object.keys(info).forEach(type => activate(type));
    showToast('⚡ Saare deterrents activate ho gaye!', 'warning');
  }

  function stopAll() {
    Object.keys(info).forEach(type => deactivate(type));
    showToast('✅ Saare deterrents band ho gaye', 'success');
  }

  function getActiveDeterrents() {
    return Object.keys(info).filter(k => state[k]);
  }

  function isAutoMode() {
    return state.autoMode;
  }

  function setAutoMode(val) {
    state.autoMode = val;
  }

  function getState() {
    return { ...state };
  }

  // Called from HTML toggle switches
  function toggleDeterrent(type, checkbox) {
    if (checkbox.checked) {
      activate(type);
    } else {
      deactivate(type);
    }
  }

  function toggleAutoMode(checkbox) {
    state.autoMode = checkbox.checked;
    showToast(
      state.autoMode
        ? '🤖 Auto Deterrent Mode ON'
        : '🔧 Auto Deterrent Mode OFF',
      state.autoMode ? 'success' : 'info'
    );
  }

  return {
    activate,
    deactivate,
    activateAll,
    stopAll,
    getActiveDeterrents,
    isAutoMode,
    setAutoMode,
    getState,
    toggleDeterrent,
    toggleAutoMode,
  };

})();

// Expose to global scope for inline HTML handlers
function toggleDeterrent(type, checkbox) {
  DeterrentSystem.toggleDeterrent(type, checkbox);
}

function toggleAutoMode(checkbox) {
  DeterrentSystem.toggleAutoMode(checkbox);
}

function activateAllDeterrents() {
  DeterrentSystem.activateAll();
  closePopup();
}

function stopAllDeterrents() {
  DeterrentSystem.stopAll();
}
