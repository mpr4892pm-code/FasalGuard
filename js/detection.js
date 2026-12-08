/* ============================================
   detection.js — Animal Detection Simulation
   ============================================ */

const DetectionEngine = (() => {

  // Animals database
  const animals = [
    { type: 'monkey',   emoji: '🐒', name: 'Bandar (Monkey)',    threat: 'high'   },
    { type: 'deer',     emoji: '🦌', name: 'Hiran (Deer)',        threat: 'medium' },
    { type: 'boar',     emoji: '🐗', name: 'Jangli Suar (Boar)', threat: 'high'   },
    { type: 'cat',      emoji: '\u{1F431}', name: 'Billi (Cat)',          threat: 'low'    },
    { type: 'bird',     emoji: '🐦', name: 'Pakshi (Birds)',      threat: 'low'    },
    { type: 'snake',    emoji: '\u{1F40D}', name: 'Saamp (Snake)',   threat: 'high'   },
  ];

  // Zones config
  const zones = [
    { id: 'north',    label: 'North Field',    mapId: 'map-north',    sensorId: 'sensor-north',    listId: 'zone-1' },
    { id: 'south',    label: 'South Field',    mapId: 'map-south',    sensorId: 'sensor-south',    listId: 'zone-2' },
    { id: 'compound', label: 'Main Compound',  mapId: 'map-compound', sensorId: 'sensor-compound', listId: 'zone-3' },
    { id: 'storage',  label: 'Storage Area',   mapId: 'map-storage',  sensorId: 'sensor-storage',  listId: 'zone-4' },
  ];

  // Zone positions on map (as percent top/left)
  const zonePositions = {
    north:    { top: '20%', left: '20%' },
    storage:  { top: '20%', left: '65%' },
    compound: { top: '60%', left: '20%' },
    south:    { top: '60%', left: '65%' },
  };

  // Monitored animal types (toggled via checkboxes)
  const monitoredTypes = {
    monkey: true, deer: true, boar: true, cat: true, bird: true, snake: true,
  };

  // Stats
  let alertsToday  = 0;
  let deterredCount = 0;
  let activeAlerts  = 0;

  // Auto-simulation timer
  let autoSimInterval = null;
  let systemOn = true;

  /* ---- Helpers ---- */
  function _randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function _getTime() {
    return new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function _getDateTime() {
    return new Date().toLocaleString('hi-IN', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
  }

  /* ---- Zone Alert ---- */
  function _setZoneAlert(zone, on) {
    const mapEl    = document.getElementById(zone.mapId);
    const sensorEl = document.getElementById(zone.sensorId);
    const listEl   = document.getElementById(zone.listId);

    if (on) {
      mapEl?.classList.add('alert-zone');
      sensorEl?.classList.add('alert');
      listEl?.classList.add('alert');
      const badge = listEl?.querySelector('.zone-badge');
      if (badge) {
        badge.textContent = 'Alert!';
        badge.className = 'zone-badge alert';
      }
    } else {
      mapEl?.classList.remove('alert-zone');
      sensorEl?.classList.remove('alert');
      listEl?.classList.remove('alert');
      const badge = listEl?.querySelector('.zone-badge');
      if (badge) {
        badge.textContent = 'Safe';
        badge.className = 'zone-badge safe';
      }
    }
  }

  /* ---- Show Animal on Map ---- */
  function _placeAnimalMarker(zone, animal) {
    const marker = document.getElementById('animalMarker');
    const emoji  = document.getElementById('animalEmoji');
    if (!marker || !emoji) return;

    const pos = zonePositions[zone.id];
    marker.style.top  = pos.top;
    marker.style.left = pos.left;
    marker.style.transform = 'translate(-50%, -50%)';
    emoji.textContent = animal.emoji;
    marker.classList.remove('hidden');
  }

  function _hideAnimalMarker() {
    const marker = document.getElementById('animalMarker');
    if (marker) marker.classList.add('hidden');
  }

  /* ---- Stats Update ---- */
  function _updateStats() {
    const safeCount = zones.filter(z => {
      const el = document.getElementById(z.listId);
      return !el?.classList.contains('alert');
    }).length;

    const safeEl = document.getElementById('safeZones');
    if (safeEl) safeEl.textContent = safeCount + '/' + zones.length;

    const alertEl = document.getElementById('alertsToday');
    if (alertEl) alertEl.textContent = alertsToday;

    const deterEl = document.getElementById('deterredCount');
    if (deterEl) deterEl.textContent = deterredCount;
  }

  /* ---- Alert Feed ---- */
  function _addAlertFeed(zone, animal, deterrents) {
    const feed = document.getElementById('alertFeed');
    if (!feed) return;

    // Remove "no alerts" placeholder
    const placeholder = feed.querySelector('.no-alerts');
    if (placeholder) placeholder.remove();

    const item = document.createElement('div');
    item.className = 'alert-item';
    item.innerHTML = `
      <span class="alert-animal-icon">${animal.emoji}</span>
      <div class="alert-details">
        <div class="alert-title">${animal.name} — ${zone.label}</div>
        <div class="alert-meta">${_getTime()} &nbsp;|&nbsp; ${zone.label}</div>
      </div>
      <span class="alert-status">Active</span>
    `;
    feed.prepend(item);
    item._zone    = zone;
    item._statusEl = item.querySelector('.alert-status');

    // Store for resolution
    return item;
  }

  /* ---- Intrusion Log ---- */
  function _addLog(zone, animal, deterrents) {
    const log = document.getElementById('intrusionLog');
    if (!log) return;

    const placeholder = log.querySelector('.no-log');
    if (placeholder) placeholder.remove();

    const activeDets = deterrents.length > 0
      ? deterrents.join(', ')
      : 'Koi deterrent active nahi';

    const item = document.createElement('div');
    item.className = 'log-item';
    item.innerHTML = `
      <span class="log-icon">${animal.emoji}</span>
      <div class="log-details">
        <div class="log-title">${animal.name} — ${zone.label}</div>
        <div class="log-time">${_getDateTime()}</div>
        <div class="log-deterrent">🛡️ ${activeDets}</div>
      </div>
    `;
    log.prepend(item);
  }

  /* ---- Main Intrusion Trigger ---- */
  function triggerIntrusion(animalType, zoneId) {
    if (!systemOn) return;

    // Pick random animal/zone if not specified
    const eligibleAnimals = animals.filter(a => monitoredTypes[a.type]);
    if (eligibleAnimals.length === 0) {
      showToast('⚠️ Koi animal type selected nahi hai!', 'warning');
      return;
    }

    const animal = animalType
      ? animals.find(a => a.type === animalType) || _randomItem(eligibleAnimals)
      : _randomItem(eligibleAnimals);

    const zone = zoneId
      ? zones.find(z => z.id === zoneId) || _randomItem(zones)
      : _randomItem(zones);

    // Update counters
    alertsToday++;
    activeAlerts++;

    // Set zone to alert state
    _setZoneAlert(zone, true);

    // Place animal marker
    _placeAnimalMarker(zone, animal);

    // Show popup
    _showPopup(zone, animal);

    // Auto deterrent
    let activatedDets = [];
    if (DeterrentSystem.isAutoMode()) {
      // Choose deterrents based on animal threat level
      if (animal.threat === 'high') {
        DeterrentSystem.activate('ultrasonic');
        DeterrentSystem.activate('siren');
        DeterrentSystem.activate('predator');
        activatedDets = ['📡 Ultrasonic', '🔊 Siren', '🦁 Predator Sound'];
      } else if (animal.threat === 'medium') {
        DeterrentSystem.activate('ultrasonic');
        DeterrentSystem.activate('light');
        activatedDets = ['📡 Ultrasonic', '💡 Flash Lights'];
      } else {
        DeterrentSystem.activate('ultrasonic');
        DeterrentSystem.activate('sprinkler');
        activatedDets = ['📡 Ultrasonic', '💧 Sprinkler'];
      }
      deterredCount++;
    }

    // Add to feed and log
    const feedItem = _addAlertFeed(zone, animal, activatedDets);
    _addLog(zone, animal, activatedDets);
    _updateStats();

    // Auto-resolve after 8 seconds
    setTimeout(() => {
      _resolveIntrusion(zone, feedItem);
    }, 8000);

    return { zone, animal, deterrents: activatedDets };
  }

  function _resolveIntrusion(zone, feedItem) {
    activeAlerts = Math.max(0, activeAlerts - 1);

    // Clear zone alert
    _setZoneAlert(zone, false);

    // Hide animal if no more active alerts
    if (activeAlerts === 0) {
      _hideAnimalMarker();
      DeterrentSystem.stopAll();
    }

    // Update feed item
    if (feedItem) {
      feedItem.classList.add('resolved');
      if (feedItem._statusEl) {
        feedItem._statusEl.textContent = 'Resolved';
        feedItem._statusEl.className   = 'alert-status resolved';
      }
    }

    _updateStats();
    showToast('✅ ' + zone.label + ' — Janwar chala gaya, safe hai!', 'success');
  }

  /* ---- Popup ---- */
  function _showPopup(zone, animal) {
    const popup   = document.getElementById('alertPopup');
    const icon    = document.getElementById('popupIcon');
    const title   = document.getElementById('popupTitle');
    const message = document.getElementById('popupMessage');
    const time    = document.getElementById('popupTime');

    if (!popup) return;
    icon.textContent    = animal.emoji;
    title.textContent   = '⚠️ ' + animal.name + ' Detect Hua!';
    message.textContent = zone.label + ' mein ' + animal.name + ' detect hua hai.';
    time.textContent    = 'Time: ' + _getTime();

    popup.classList.remove('hidden');

    // Auto-close popup after 5s
    setTimeout(() => closePopup(), 5000);
  }

  /* ---- Clear All Alerts ---- */
  function clearAll() {
    activeAlerts = 0;
    zones.forEach(z => _setZoneAlert(z, false));
    _hideAnimalMarker();
    DeterrentSystem.stopAll();

    const feed = document.getElementById('alertFeed');
    if (feed) {
      feed.innerHTML = `<div class="no-alerts">
        <i class="fas fa-shield-alt"></i>
        <p>Sab kuch theek hai — koi intrusion nahi</p>
      </div>`;
    }
    _updateStats();
    showToast('✅ Saare alerts clear ho gaye', 'success');
  }

  /* ---- Animal Type Toggle ---- */
  function toggleAnimalType(type) {
    monitoredTypes[type] = !monitoredTypes[type];
    const label = animals.find(a => a.type === type)?.name || type;
    showToast(
      monitoredTypes[type]
        ? '👁️ ' + label + ' monitoring ON'
        : '🚫 ' + label + ' monitoring OFF',
      'info'
    );
  }

  /* ---- Auto Simulation (random intrusions) ---- */
  function startAutoSim() {
    if (autoSimInterval) return;
    // Random intrusion every 20–40 seconds
    function scheduleNext() {
      const delay = 20000 + Math.random() * 20000;
      autoSimInterval = setTimeout(() => {
        if (systemOn) {
          triggerIntrusion();
          scheduleNext();
        }
      }, delay);
    }
    scheduleNext();
  }

  function stopAutoSim() {
    clearTimeout(autoSimInterval);
    autoSimInterval = null;
  }

  function setSystemOn(val) {
    systemOn = val;
    if (!val) {
      stopAutoSim();
      clearAll();
    } else {
      startAutoSim();
    }
  }

  function clearLog() {
    const log = document.getElementById('intrusionLog');
    if (log) {
      log.innerHTML = '<p class="no-log">Koi record nahi — sab safe hai</p>';
    }
    showToast('🗑️ Log clear ho gaya', 'info');
  }

  return {
    triggerIntrusion,
    clearAll,
    toggleAnimalType,
    startAutoSim,
    stopAutoSim,
    setSystemOn,
    clearLog,
  };

})();

/* ---- Global handlers for HTML ---- */
function simulateIntrusion() {
  DetectionEngine.triggerIntrusion();
}

function clearAllAlerts() {
  DetectionEngine.clearAll();
}

function toggleAnimalType(type) {
  DetectionEngine.toggleAnimalType(type);
}

function clearLog() {
  DetectionEngine.clearLog();
}
