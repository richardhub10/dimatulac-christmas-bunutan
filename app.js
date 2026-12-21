/**
 * Dimatulac Family Reunion — Christmas Bunutan Application Controller
 * Includes:
 *  - 3-Step Login Flow + Personal 4-Digit PIN protection
 *  - Suspense Raffle / Drumroll Animation + Web Audio Sound Effects
 *  - One-Tap Keepsake Ticket PNG Export
 *  - Real-Time Multi-Phone Cloud Sync (Firebase RTDB) with seamless Local fallback
 *  - PIN-Protected Organizer Panel (PIN: 1225)
 */
(function () {
  'use strict';

  const STORAGE_KEY_STATE = 'dimatulac_bunutan_state_v1';
  const STORAGE_KEY_SESSION = 'dimatulac_bunutan_session_v1';
  // Double-lock Organizer credentials (stored as salted hashes so raw secrets aren't in source)
  const ADMIN_STEP1_HASH = '702b7c6ba3f5f9de';
  const ADMIN_STEP2_HASH = '20c209f6416dca2c';

  const Data = window.BunutanData;
  const Algo = window.BunutanAlgorithm;
  const Effects = window.BunutanEffects;
  const AudioFx = window.BunutanAudio;
  const Keepsake = window.BunutanKeepsake;
  const Cloud = window.BunutanCloud;

  // Application state
  let appState = null;
  let currentUserId = null;
  let isMatchHidden = false;
  let isSpinningRaffle = false;
  let isAdminStep1Verified = false;
  let isAdminUnlocked = false;
  let adminFilterGroup = 'All';
  let adminFilterStatus = 'All';
  let showMasterList = false;
  let selectedGroup = '';
  let toastTimer = null;

  const els = {};

  function cacheElements() {
    const ids = [
      'cloud-status-pill',
      'cloud-status-text',
      'header-user-pill',
      'header-user-label',
      'btn-logout',
      'btn-open-admin',
      'login-view',
      'dashboard-view',
      'home-progress-count',
      'home-progress-fill',
      'home-progress-adults',
      'home-progress-kids',
      'login-form',
      'adults-count-label',
      'kids-count-label',
      'step-family-block',
      'step-name-block',
      'select-family',
      'select-name',
      'login-pin-block',
      'login-pin-desc',
      'login-pin-input',
      'login-error',
      'btn-enter-bunutan',
      'btn-enter-label',
      'dash-group-badge',
      'dash-user-name',
      'dash-full-identity',
      'unrevealed-card',
      'setup-pin-panel',
      'setup-pin-input',
      'setup-pin-error',
      'btn-gift-reveal',
      'gift-box-visual',
      'raffle-drum-box',
      'raffle-rolling-name',
      'raffle-rolling-family',
      'revealed-card',
      'btn-toggle-privacy',
      'privacy-toggle-text',
      'match-visible-area',
      'match-hidden-area',
      'recipient-name',
      'recipient-family',
      'match-sentence',
      'btn-save-keepsake',
      'meta-group-pool',
      'meta-gift-budget',
      'meta-drawn-time',
      'footer-seed-code',
      'admin-modal',
      'btn-close-admin',
      'admin-pin-gate',
      'admin-pin-form',
      'admin-pin-input',
      'admin-pin-error',
      'admin-pass-gate',
      'admin-pass-form',
      'admin-pass-input',
      'admin-pass-error',
      'btn-admin-back-step1',
      'admin-dashboard',
      'stat-total-drawn',
      'stat-adults-drawn',
      'stat-kids-drawn',
      'progress-total',
      'progress-adults',
      'progress-kids',
      'admin-cloud-status-desc',
      'admin-cloud-badge',
      'cloud-url-input',
      'cloud-key-input',
      'btn-connect-cloud',
      'btn-disconnect-cloud',
      'admin-cloud-error',
      'admin-validation-badge',
      'admin-seed-display',
      'admin-generated-time',
      'btn-copy-sync-link',
      'toggle-master-list',
      'btn-export-csv',
      'btn-export-json',
      'btn-reset-pairings',
      'reset-confirm-box',
      'btn-cancel-reset',
      'btn-confirm-reset',
      'th-recipient',
      'admin-table-body',
      'toast',
      'lolo-peek-widget',
      'lolo-speech-bubble',
      'lolo-speech-text',
      'btn-lolo-peek',
      'btn-lolo-tuck',
      'tito-peek-widget',
      'tito-speech-bubble',
      'tito-speech-text',
      'btn-tito-peek',
      'btn-tito-tuck'
    ];

    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });

    els.groupButtons = Array.from(document.querySelectorAll('.group-option'));
    els.step1Block = document.querySelector('[data-step="1"]');
    els.groupFilterButtons = Array.from(document.querySelectorAll('[data-filter-group]'));
    els.statusFilterButtons = Array.from(document.querySelectorAll('[data-filter-status]'));
  }

  /* ------------------------------------------------------------------
   * Secret Hashing (Personal 4-Digit PIN & Admin Double-Lock)
   * ------------------------------------------------------------------ */
  function hashSecret(scope, val) {
    const input = `DIMATULAC-SEC-V1::${scope}::${String(val).trim()}`;
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function hashPersonalPin(participantId, pin) {
    const input = `DIMATULAC-PIN-V1::${participantId}::${String(pin).trim()}`;
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function isValidFourDigitPin(value) {
    return /^\d{4}$/.test(String(value || '').trim());
  }

  function sanitizePinInput(inputEl) {
    const cleaned = String(inputEl.value || '').replace(/\D+/g, '').slice(0, 4);
    if (inputEl.value !== cleaned) {
      inputEl.value = cleaned;
    }
    return cleaned;
  }

  /* ------------------------------------------------------------------
   * Claims Helpers & Storage Lifecycle
   * ------------------------------------------------------------------ */
  function getClaim(participantId) {
    if (!appState || !appState.claims) return null;
    return appState.claims[participantId] || null;
  }

  function isParticipantDrawn(participantId) {
    const c = getClaim(participantId);
    return Boolean(c && c.revealedAt);
  }

  function isParticipantLocked(participantId) {
    const c = getClaim(participantId);
    return Boolean(c && c.locked);
  }

  function readUrlSeed() {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get('seed');
      if (!raw) return null;
      const cleaned = raw.trim().slice(0, 64);
      return cleaned || null;
    } catch (_) {
      return null;
    }
  }

  function createFreshState(seed) {
    const result = Algo.generateAllPairings(Data, seed || Algo.DEFAULT_SEED);
    return {
      version: 3,
      seed: result.seed,
      generatedAt: new Date().toISOString(),
      pairings: result.pairings,
      claims: {}
    };
  }

  function upgradeLegacyState(stored) {
    const claims = {};
    if (stored.claims && typeof stored.claims === 'object') {
      Object.keys(stored.claims).forEach((id) => {
        const entry = stored.claims[id];
        if (entry && typeof entry === 'object') {
          claims[id] = {
            revealedAt: entry.revealedAt || null,
            pinHash: entry.pinHash || null,
            locked: Boolean(entry.locked)
          };
        }
      });
    } else if (stored.revealed && typeof stored.revealed === 'object') {
      const legacyLocked = stored.locked && typeof stored.locked === 'object' ? stored.locked : null;
      Object.keys(stored.revealed).forEach((id) => {
        if (stored.revealed[id]) {
          claims[id] = {
            revealedAt: stored.revealed[id],
            pinHash: null,
            locked: legacyLocked ? Boolean(legacyLocked[id]) : true
          };
        }
      });
    }

    return {
      version: 3,
      seed: stored.seed || Algo.DEFAULT_SEED,
      generatedAt: stored.generatedAt || new Date().toISOString(),
      pairings: stored.pairings,
      claims
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(appState));
    } catch (err) {
      console.error('Failed to persist Bunutan state:', err);
    }
  }

  function loadOrInitState() {
    const urlSeed = readUrlSeed();
    let stored = null;

    try {
      const raw = localStorage.getItem(STORAGE_KEY_STATE);
      if (raw) stored = JSON.parse(raw);
    } catch (_) {
      stored = null;
    }

    // If URL specifies a different seed than stored (and no cloud override yet), sync to URL seed
    if (urlSeed && (!stored || stored.seed !== urlSeed)) {
      appState = createFreshState(urlSeed);
      saveState();
      return { syncedFromUrl: true };
    }

    if (stored && stored.pairings && typeof stored.pairings === 'object') {
      const check = Algo.validatePairings(Data, stored.pairings);
      if (check.valid) {
        appState = upgradeLegacyState(stored);
        saveState();
        return { syncedFromUrl: false };
      }
    }

    appState = createFreshState(urlSeed || Algo.DEFAULT_SEED);
    saveState();
    return { syncedFromUrl: false };
  }

  function loadSession() {
    try {
      const savedId = localStorage.getItem(STORAGE_KEY_SESSION);
      if (savedId && Data.getById(savedId)) {
        currentUserId = savedId;
      }
    } catch (_) {
      currentUserId = null;
    }
  }

  function saveSession(userId) {
    currentUserId = userId;
    try {
      if (userId) {
        localStorage.setItem(STORAGE_KEY_SESSION, userId);
      } else {
        localStorage.removeItem(STORAGE_KEY_SESSION);
      }
    } catch (_) {}
  }

  /* ------------------------------------------------------------------
   * Formatting & UI Helpers
   * ------------------------------------------------------------------ */
  function formatDateTime(isoString) {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch (_) {
      return isoString;
    }
  }

  function showToast(message) {
    if (toastTimer) clearTimeout(toastTimer);
    els['toast'].textContent = message;
    els['toast'].classList.remove('hidden');
    toastTimer = setTimeout(() => {
      els['toast'].classList.add('hidden');
    }, 3400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function updateCloudStatusUI({ status, detail, dbUrl, anonKey }) {
    const pill = els['cloud-status-pill'];
    pill.classList.remove('cloud-local', 'cloud-connecting', 'cloud-connected', 'cloud-error');

    if (status === 'connected') {
      pill.classList.add('cloud-connected');
      els['cloud-status-text'].textContent = 'Supabase Sync';
    } else if (status === 'connecting') {
      pill.classList.add('cloud-connecting');
      els['cloud-status-text'].textContent = 'Syncing...';
    } else if (status === 'error') {
      pill.classList.add('cloud-error');
      els['cloud-status-text'].textContent = 'Sync Issue';
    } else {
      pill.classList.add('cloud-local');
      els['cloud-status-text'].textContent = 'Local Mode';
    }

    // Also update Admin Panel cloud UI if present
    if (els['admin-cloud-badge']) {
      if (status === 'connected') {
        els['admin-cloud-badge'].className = 'pill-status drawn';
        els['admin-cloud-badge'].textContent = 'Supabase Live';
        els['admin-cloud-status-desc'].textContent =
          'Connected to Supabase! Draws, PIN locks, and progress sync live across all family phones.';
        els['btn-disconnect-cloud'].classList.remove('hidden');
      } else if (status === 'connecting') {
        els['admin-cloud-badge'].className = 'pill-status pending';
        els['admin-cloud-badge'].textContent = 'Connecting...';
      } else if (status === 'error') {
        els['admin-cloud-badge'].className = 'pill-status pending';
        els['admin-cloud-badge'].textContent = 'Sync Error';
        els['admin-cloud-status-desc'].textContent =
          `Could not reach Supabase (${detail || 'network error'}). Local Mode remains active.`;
        els['btn-disconnect-cloud'].classList.toggle('hidden', !dbUrl);
      } else {
        els['admin-cloud-badge'].className = 'pill-status pending';
        els['admin-cloud-badge'].textContent = 'Local Only';
        els['admin-cloud-status-desc'].textContent =
          'Currently in Local Mode. Connect your free Supabase project to sync draws, PIN locks & progress live across all family phones.';
        els['btn-disconnect-cloud'].classList.add('hidden');
      }

      if (dbUrl && els['cloud-url-input'].value !== dbUrl) {
        els['cloud-url-input'].value = dbUrl;
      }
      if (anonKey && els['cloud-key-input'].value !== anonKey) {
        els['cloud-key-input'].value = anonKey;
      }
    }
  }

  /* ------------------------------------------------------------------
   * 3-Step Login Flow + Personal 4-Digit PIN Verification
   * ------------------------------------------------------------------ */
  function resetLoginForm() {
    selectedGroup = '';
    els.groupButtons.forEach((btn) => btn.setAttribute('aria-checked', 'false'));
    els.step1Block.classList.remove('step-completed');

    els['step-family-block'].classList.add('step-disabled');
    els['step-family-block'].classList.remove('step-completed');
    els['select-family'].disabled = true;
    els['select-family'].innerHTML = '<option value="">Choose a group first...</option>';

    els['step-name-block'].classList.add('step-disabled');
    els['step-name-block'].classList.remove('step-completed');
    els['select-name'].disabled = true;
    els['select-name'].innerHTML = '<option value="">Choose a family first...</option>';

    els['login-pin-block'].classList.add('hidden');
    els['login-pin-input'].value = '';
    els['btn-enter-label'].textContent = 'Enter Bunutan';
    els['btn-enter-bunutan'].disabled = true;
    els['login-error'].classList.add('hidden');
  }

  function populateFamiliesForSelectedGroup(preserveFamily) {
    if (!selectedGroup) return;
    const families = Data.getFamiliesForGroup(selectedGroup);
    const optionsHtml = [
      '<option value="">Select your family...</option>',
      ...families.map((fam) => {
        const members = Data.getParticipantsForFamily(selectedGroup, fam);
        const undrawnCount = members.filter((m) => !isParticipantDrawn(m.id)).length;
        const statusLabel =
          undrawnCount === 0
            ? 'All Drawn'
            : `${undrawnCount} of ${members.length} left to draw`;
        return `<option value="${escapeHtml(fam)}">${escapeHtml(fam)} (${statusLabel})</option>`;
      })
    ].join('');

    els['select-family'].innerHTML = optionsHtml;
    els['select-family'].disabled = false;
    els['step-family-block'].classList.remove('step-disabled');

    if (preserveFamily && families.includes(preserveFamily)) {
      els['select-family'].value = preserveFamily;
      els['step-family-block'].classList.add('step-completed');
    } else {
      els['step-family-block'].classList.remove('step-completed');
    }
  }

  function handleSelectGroup(group) {
    selectedGroup = group;
    els.groupButtons.forEach((btn) => {
      btn.setAttribute('aria-checked', btn.dataset.group === group ? 'true' : 'false');
    });
    els.step1Block.classList.add('step-completed');

    populateFamiliesForSelectedGroup(null);

    // Reset Step 3 & PIN block
    els['select-name'].innerHTML = '<option value="">Choose a family first...</option>';
    els['select-name'].disabled = true;
    els['step-name-block'].classList.add('step-disabled');
    els['step-name-block'].classList.remove('step-completed');
    els['login-pin-block'].classList.add('hidden');
    els['login-pin-input'].value = '';
    els['btn-enter-label'].textContent = 'Enter Bunutan';
    els['btn-enter-bunutan'].disabled = true;
    els['login-error'].classList.add('hidden');
  }

  function handleSelectFamily(preserveUserId) {
    const family = els['select-family'].value;
    if (!family || !selectedGroup) {
      els['step-family-block'].classList.remove('step-completed');
      els['select-name'].innerHTML = '<option value="">Choose a family first...</option>';
      els['select-name'].disabled = true;
      els['step-name-block'].classList.add('step-disabled');
      els['step-name-block'].classList.remove('step-completed');
      els['login-pin-block'].classList.add('hidden');
      els['login-pin-input'].value = '';
      els['btn-enter-label'].textContent = 'Enter Bunutan';
      els['btn-enter-bunutan'].disabled = true;
      return;
    }

    els['step-family-block'].classList.add('step-completed');

    const members = Data.getParticipantsForFamily(selectedGroup, family);
    const optionsHtml = [
      '<option value="">Select your name...</option>',
      ...members.map((person) => {
        const claim = getClaim(person.id);
        if (claim && claim.locked) {
          if (claim.pinHash) {
            return `<option value="${escapeHtml(person.id)}">&#128274; ${escapeHtml(person.name)} — Drawn (PIN Required)</option>`;
          }
          // Legacy locked draw without a personal PIN
          return `<option value="" disabled>&#128274; ${escapeHtml(person.name)} — Already Drawn (Locked)</option>`;
        }
        const unlockedNote = claim && claim.revealedAt ? ' (Unlocked for Re-check)' : '';
        return `<option value="${escapeHtml(person.id)}">${escapeHtml(person.name)}${unlockedNote}</option>`;
      })
    ].join('');

    els['select-name'].innerHTML = optionsHtml;
    els['select-name'].disabled = false;
    els['step-name-block'].classList.remove('step-disabled');

    if (preserveUserId && members.some((m) => m.id === preserveUserId)) {
      els['select-name'].value = preserveUserId;
      handleSelectName();
    } else {
      els['step-name-block'].classList.remove('step-completed');
      els['login-pin-block'].classList.add('hidden');
      els['login-pin-input'].value = '';
      els['btn-enter-label'].textContent = 'Enter Bunutan';
      els['btn-enter-bunutan'].disabled = true;
      els['login-error'].classList.add('hidden');
    }
  }

  function handleSelectName() {
    const userId = els['select-name'].value;
    const person = userId ? Data.getById(userId) : null;
    els['login-error'].classList.add('hidden');

    if (!person) {
      els['step-name-block'].classList.remove('step-completed');
      els['login-pin-block'].classList.add('hidden');
      els['login-pin-input'].value = '';
      els['btn-enter-label'].textContent = 'Enter Bunutan';
      els['btn-enter-bunutan'].disabled = true;
      return;
    }

    els['step-name-block'].classList.add('step-completed');
    const claim = getClaim(person.id);

    if (claim && claim.locked && claim.pinHash) {
      els['login-pin-desc'].textContent =
        `${person.name} has already drawn. Enter ${person.name}'s secret 4-digit PIN to view the match.`;
      els['login-pin-block'].classList.remove('hidden');
      els['login-pin-input'].value = '';
      els['btn-enter-label'].textContent = 'Verify PIN & View Match';
      els['btn-enter-bunutan'].disabled = false;
      setTimeout(() => els['login-pin-input'].focus(), 30);
    } else {
      els['login-pin-block'].classList.add('hidden');
      els['login-pin-input'].value = '';
      els['btn-enter-label'].textContent = claim && claim.revealedAt ? 'View My Match' : 'Enter Bunutan';
      els['btn-enter-bunutan'].disabled = false;
    }
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    const userId = els['select-name'].value;
    const participant = Data.getById(userId);

    if (!selectedGroup || !els['select-family'].value || !participant) {
      els['login-error'].textContent = 'Please complete all 3 steps to enter the Bunutan.';
      els['login-error'].classList.remove('hidden');
      return;
    }

    const claim = getClaim(participant.id);
    if (claim && claim.locked) {
      if (!claim.pinHash) {
        els['login-error'].textContent =
          `${participant.name} is locked. Ask the Organizer (PIN) to unlock for re-check.`;
        els['login-error'].classList.remove('hidden');
        return;
      }

      const enteredPin = sanitizePinInput(els['login-pin-input']);
      if (!isValidFourDigitPin(enteredPin)) {
        els['login-error'].textContent = 'Please enter your 4-digit personal PIN.';
        els['login-error'].classList.remove('hidden');
        els['login-pin-input'].focus();
        return;
      }

      const expectedHash = claim.pinHash;
      if (hashPersonalPin(participant.id, enteredPin) !== expectedHash) {
        els['login-error'].textContent =
          `Incorrect 4-digit PIN. Only ${participant.name} can open this draw. (Forgot PIN? Ask the Organizer to reset it.)`;
        els['login-error'].classList.remove('hidden');
        els['login-pin-input'].value = '';
        els['login-pin-input'].focus();
        return;
      }
    }

    isMatchHidden = false;
    saveSession(participant.id);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLogout() {
    if (isSpinningRaffle) return;

    const prevId = currentUserId;
    const prevClaim = prevId ? getClaim(prevId) : null;

    // Auto re-lock if already drawn and was temporarily unlocked by organizer
    if (prevId && prevClaim && prevClaim.revealedAt && !prevClaim.locked) {
      prevClaim.locked = true;
      saveState();
      syncClaimToCloud(prevId, prevClaim);
    }

    const isNowLocked = prevId && isParticipantLocked(prevId);
    saveSession(null);
    isMatchHidden = false;
    resetLoginForm();
    renderApp();
    showToast(
      isNowLocked
        ? 'Protected with your PIN! Ready for the next family member.'
        : 'Switched out. Ready for the next family member!'
    );
  }

  /* ------------------------------------------------------------------
   * Dashboard, Suspense Raffle Animation, & Keepsake Ticket
   * ------------------------------------------------------------------ */
  function renderHomeProgress() {
    const totalCount = Data.ALL.length;
    const adultsCount = Data.BY_GROUP.Adults.length;
    const kidsCount = Data.BY_GROUP.Kids.length;
    const adultsDrawn = Data.BY_GROUP.Adults.filter((p) => isParticipantDrawn(p.id)).length;
    const kidsDrawn = Data.BY_GROUP.Kids.filter((p) => isParticipantDrawn(p.id)).length;
    const totalDrawn = adultsDrawn + kidsDrawn;
    const pct = totalCount > 0 ? Math.round((totalDrawn / totalCount) * 100) : 0;

    if (els['home-progress-count']) {
      els['home-progress-count'].textContent = `${totalDrawn} / ${totalCount} drawn`;
    }
    if (els['home-progress-fill']) {
      els['home-progress-fill'].style.width = `${pct}%`;
    }
    if (els['home-progress-adults']) {
      els['home-progress-adults'].textContent = `Adults: ${adultsDrawn} / ${adultsCount}`;
    }
    if (els['home-progress-kids']) {
      els['home-progress-kids'].textContent = `Kids: ${kidsDrawn} / ${kidsCount}`;
    }
  }

  function renderApp() {
    els['footer-seed-code'].textContent = appState.seed;
    els['adults-count-label'].textContent = `${Data.BY_GROUP.Adults.length} participants • ${Data.BUDGET.Adults} budget`;
    els['kids-count-label'].textContent = `${Data.BY_GROUP.Kids.length} participants • ${Data.BUDGET.Kids} budget`;
    renderHomeProgress();

    const user = currentUserId ? Data.getById(currentUserId) : null;

    if (!user) {
      els['header-user-pill'].classList.add('hidden');
      els['btn-logout'].classList.add('hidden');
      els['dashboard-view'].classList.add('hidden');
      els['login-view'].classList.remove('hidden');

      // Refresh dropdown labels live (e.g. when a cloud sync update arrives)
      if (selectedGroup) {
        const curFam = els['select-family'].value;
        const curName = els['select-name'].value;
        populateFamiliesForSelectedGroup(curFam);
        if (curFam) {
          handleSelectFamily(curName);
        }
      }
      return;
    }

    els['header-user-label'].textContent = `${user.name} (${user.family})`;
    els['header-user-pill'].classList.remove('hidden');
    els['btn-logout'].classList.remove('hidden');

    els['login-view'].classList.add('hidden');
    els['dashboard-view'].classList.remove('hidden');

    const poolBudget = Data.BUDGET[user.group] || '';
    els['dash-group-badge'].textContent = `${user.group} Bunutan Pool • ${poolBudget} Budget`;
    els['dash-user-name'].textContent = user.name;
    els['dash-full-identity'].textContent = `${user.name} (${user.family})`;

    const claim = getClaim(user.id);
    const recipient = Data.getById(appState.pairings[user.id]);

    if (isSpinningRaffle) {
      return;
    }

    if (!claim || !claim.revealedAt) {
      els['gift-box-visual'].classList.remove('unwrapping');
      els['btn-gift-reveal'].disabled = false;
      els['btn-gift-reveal'].classList.remove('hidden');
      els['setup-pin-panel'].classList.remove('hidden');
      els['setup-pin-error'].classList.add('hidden');
      els['raffle-drum-box'].classList.add('hidden');
      els['unrevealed-card'].classList.remove('hidden');
      els['revealed-card'].classList.add('hidden');
    } else if (recipient) {
      els['unrevealed-card'].classList.add('hidden');
      els['revealed-card'].classList.remove('hidden');

      els['recipient-name'].textContent = recipient.name;
      els['recipient-family'].textContent = recipient.family;
      els['match-sentence'].innerHTML =
        `You are buying a gift for: <strong>${escapeHtml(recipient.name)}</strong> (${escapeHtml(recipient.family)})`;

      els['meta-group-pool'].textContent = `${user.group} Pool`;
      els['meta-gift-budget'].textContent = Data.BUDGET[user.group] || '—';
      els['meta-drawn-time'].textContent = formatDateTime(claim.revealedAt);

      updatePrivacyView();
    }
  }

  function updatePrivacyView() {
    if (isMatchHidden) {
      els['match-visible-area'].classList.add('hidden');
      els['match-hidden-area'].classList.remove('hidden');
      els['privacy-toggle-text'].textContent = 'Show Match';
    } else {
      els['match-visible-area'].classList.remove('hidden');
      els['match-hidden-area'].classList.add('hidden');
      els['privacy-toggle-text'].textContent = 'Hide Match';
    }
  }

  function syncClaimToCloud(participantId, claimObj) {
    if (!Cloud || !Cloud.hasConfiguredUrl()) return;
    Cloud.saveParticipantClaim(participantId, claimObj, appState.seed).catch((err) => {
      console.warn('Supabase claim sync failed (saved locally):', err);
    });
  }

  function handleRevealGift() {
    const user = currentUserId ? Data.getById(currentUserId) : null;
    if (!user || isSpinningRaffle || isParticipantDrawn(user.id)) return;

    // Step 1: Validate Personal 4-Digit PIN
    const pin = sanitizePinInput(els['setup-pin-input']);
    if (!isValidFourDigitPin(pin)) {
      els['setup-pin-error'].textContent =
        'Please enter a 4-digit PIN first (numbers only) to protect your Secret Santa draw.';
      els['setup-pin-error'].classList.remove('hidden');
      els['setup-pin-input'].focus();
      return;
    }

    els['setup-pin-error'].classList.add('hidden');

    const recipient = Data.getById(appState.pairings[user.id]);
    if (!recipient) return;

    // Step 2: Persist claim & PIN lock immediately so a reload during spin cannot undo/reroll
    const claimObj = {
      revealedAt: new Date().toISOString(),
      pinHash: hashPersonalPin(user.id, pin),
      locked: true
    };
    appState.claims[user.id] = claimObj;
    saveState();
    syncClaimToCloud(user.id, claimObj);

    // Step 3: Start Suspense Raffle / Drumroll Animation + Sound Effects
    isSpinningRaffle = true;
    els['btn-gift-reveal'].disabled = true;
    els['gift-box-visual'].classList.add('unwrapping');
    els['setup-pin-input'].value = '';

    // Build eligible candidate list (same group, different family, not self) for realistic spin
    const eligiblePool = Data.BY_GROUP[user.group].filter(
      (p) => p.id !== user.id && p.family !== user.family
    );

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const finishReveal = () => {
      isSpinningRaffle = false;
      isMatchHidden = false;
      els['raffle-drum-box'].classList.add('hidden');
      renderApp();

      if (AudioFx && AudioFx.playRevealFanfare) {
        AudioFx.playRevealFanfare();
      }
      if (Effects && Effects.launchConfetti) {
        Effects.launchConfetti('confetti-canvas', els['revealed-card']);
      }

      // Heartwarming surprise: Lolo cheers "Maswerte ka!" right after the reveal!
      setTimeout(() => {
        if (els['lolo-peek-widget']) {
          els['lolo-peek-widget'].classList.add('is-peeking');
          els['lolo-peek-widget'].classList.remove('is-tucked');
        }
        showLoloBubble('Maswerte ka! Merry Christmas! I love you & I miss you! ❤️🎁', 6000);
        if (AudioFx && AudioFx.playLoloVoice) {
          AudioFx.playLoloVoice();
        }
      }, 950);
    };

    if (reducedMotion || eligiblePool.length === 0) {
      setTimeout(finishReveal, 250);
      return;
    }

    // Show suspense drumroll after quick lid-pop
    setTimeout(() => {
      els['setup-pin-panel'].classList.add('hidden');
      els['btn-gift-reveal'].classList.add('hidden');
      els['raffle-drum-box'].classList.remove('hidden');

      // 20 decelerating steps (~2.15s total)
      const totalSteps = 20;
      let step = 0;
      let lastIdx = -1;

      function nextSpinStep() {
        if (step >= totalSteps) {
          // Land briefly on actual recipient name in the drum before bursting open
          els['raffle-rolling-name'].textContent = recipient.name;
          els['raffle-rolling-family'].textContent = recipient.family;
          els['raffle-rolling-name'].classList.add('tick-pop');
          setTimeout(finishReveal, 260);
          return;
        }

        // Pick a random eligible candidate (avoid consecutive duplicates)
        let idx = Math.floor(Math.random() * eligiblePool.length);
        if (eligiblePool.length > 1 && idx === lastIdx) {
          idx = (idx + 1) % eligiblePool.length;
        }
        lastIdx = idx;
        const candidate = eligiblePool[idx];

        els['raffle-rolling-name'].textContent = candidate.name;
        els['raffle-rolling-family'].textContent = candidate.family;
        els['raffle-rolling-name'].classList.toggle('tick-pop', step % 2 === 0);

        if (AudioFx && AudioFx.playTick) {
          AudioFx.playTick(step / totalSteps);
        }

        const progress = step / totalSteps;
        // Smooth deceleration curve: 52ms -> ~220ms
        const delay = Math.round(52 + Math.pow(progress, 2.2) * 175);
        step++;
        setTimeout(nextSpinStep, delay);
      }

      nextSpinStep();
    }, 280);
  }

  async function handleSaveKeepsake() {
    const user = currentUserId ? Data.getById(currentUserId) : null;
    if (!user) return;
    const claim = getClaim(user.id);
    const recipient = Data.getById(appState.pairings[user.id]);
    if (!claim || !claim.revealedAt || !recipient) return;

    if (!Keepsake || !Keepsake.generateAndDownloadTicket) {
      showToast('Keepsake generator is unavailable in this browser.');
      return;
    }

    els['btn-save-keepsake'].disabled = true;
    try {
      await Keepsake.generateAndDownloadTicket({
        giver: user,
        recipient,
        budget: Data.BUDGET[user.group] || '',
        drawnDateText: formatDateTime(claim.revealedAt),
        seed: appState.seed
      });
      showToast('Keepsake ticket saved as PNG!');
    } catch (err) {
      console.error('Failed to generate keepsake ticket:', err);
      showToast('Could not save image. Try taking a screenshot instead.');
    } finally {
      els['btn-save-keepsake'].disabled = false;
    }
  }

  function handleTogglePrivacy() {
    isMatchHidden = !isMatchHidden;
    updatePrivacyView();
  }

  /* ------------------------------------------------------------------
   * Admin / Organizer Panel (Double-Locked) + Cloud Sync Controls
   * ------------------------------------------------------------------ */
  function openAdminModal() {
    els['admin-modal'].classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    isAdminStep1Verified = false;
    isAdminUnlocked = false;
    showMasterList = false;
    els['toggle-master-list'].checked = false;
    els['reset-confirm-box'].classList.add('hidden');
    els['admin-pin-input'].value = '';
    els['admin-pin-error'].classList.add('hidden');
    els['admin-pass-input'].value = '';
    els['admin-pass-error'].classList.add('hidden');
    els['admin-cloud-error'].classList.add('hidden');
    els['admin-pin-gate'].classList.remove('hidden');
    els['admin-pass-gate'].classList.add('hidden');
    els['admin-dashboard'].classList.add('hidden');

    setTimeout(() => els['admin-pin-input'].focus(), 50);
  }

  function closeAdminModal() {
    els['admin-modal'].classList.add('hidden');
    document.body.style.overflow = '';
    isAdminStep1Verified = false;
    isAdminUnlocked = false;
    showMasterList = false;
    els['toggle-master-list'].checked = false;
    els['reset-confirm-box'].classList.add('hidden');
  }

  function handlePinSubmit(event) {
    event.preventDefault();
    const entered = els['admin-pin-input'].value.trim();

    if (hashSecret('ADMIN_STEP1', entered) !== ADMIN_STEP1_HASH) {
      els['admin-pin-error'].textContent = 'Incorrect Organizer PIN. Please try again.';
      els['admin-pin-error'].classList.remove('hidden');
      els['admin-pin-input'].value = '';
      els['admin-pin-input'].focus();
      return;
    }

    // Step 1 passed -> move to Step 2 (Secondary Security Password)
    isAdminStep1Verified = true;
    els['admin-pin-error'].classList.add('hidden');
    els['admin-pin-input'].value = '';
    els['admin-pin-gate'].classList.add('hidden');
    els['admin-pass-error'].classList.add('hidden');
    els['admin-pass-input'].value = '';
    els['admin-pass-gate'].classList.remove('hidden');
    setTimeout(() => els['admin-pass-input'].focus(), 50);
  }

  function handleSecondPassSubmit(event) {
    event.preventDefault();
    if (!isAdminStep1Verified) {
      openAdminModal();
      return;
    }

    const entered = els['admin-pass-input'].value.trim();
    if (hashSecret('ADMIN_STEP2', entered) !== ADMIN_STEP2_HASH) {
      els['admin-pass-error'].textContent = 'Incorrect secondary password. Access denied.';
      els['admin-pass-error'].classList.remove('hidden');
      els['admin-pass-input'].value = '';
      els['admin-pass-input'].focus();
      return;
    }

    isAdminUnlocked = true;
    els['admin-pass-error'].classList.add('hidden');
    els['admin-pass-input'].value = '';
    els['admin-pass-gate'].classList.add('hidden');
    els['admin-dashboard'].classList.remove('hidden');
    renderAdminDashboard();
  }

  function handleBackToStep1() {
    isAdminStep1Verified = false;
    els['admin-pass-input'].value = '';
    els['admin-pass-error'].classList.add('hidden');
    els['admin-pass-gate'].classList.add('hidden');
    els['admin-pin-gate'].classList.remove('hidden');
    setTimeout(() => els['admin-pin-input'].focus(), 50);
  }

  function renderAdminDashboard() {
    if (!isAdminUnlocked) return;

    const totalCount = Data.ALL.length;
    const adultsPool = Data.BY_GROUP.Adults;
    const kidsPool = Data.BY_GROUP.Kids;

    const adultsDrawn = adultsPool.filter((p) => isParticipantDrawn(p.id)).length;
    const kidsDrawn = kidsPool.filter((p) => isParticipantDrawn(p.id)).length;
    const totalDrawn = adultsDrawn + kidsDrawn;

    els['stat-total-drawn'].textContent = `${totalDrawn} / ${totalCount}`;
    els['stat-adults-drawn'].textContent = `${adultsDrawn} / ${adultsPool.length}`;
    els['stat-kids-drawn'].textContent = `${kidsDrawn} / ${kidsPool.length}`;

    els['progress-total'].style.width = `${Math.round((totalDrawn / totalCount) * 100)}%`;
    els['progress-adults'].style.width = `${Math.round((adultsDrawn / adultsPool.length) * 100)}%`;
    els['progress-kids'].style.width = `${Math.round((kidsDrawn / kidsPool.length) * 100)}%`;

    if (Cloud) {
      updateCloudStatusUI({
        status: Cloud.getStatus(),
        dbUrl: Cloud.getDbUrl(),
        anonKey: Cloud.getAnonKey()
      });
    }

    const check = Algo.validatePairings(Data, appState.pairings);
    els['admin-validation-badge'].textContent = check.valid
      ? 'Verified 1-to-1 Match (0 violations)'
      : `Validation Warning (${check.errors.length})`;
    els['admin-seed-display'].textContent = appState.seed;
    els['admin-generated-time'].textContent = formatDateTime(appState.generatedAt);

    els['th-recipient'].classList.toggle('hidden', !showMasterList);

    const rows = Data.ALL.filter((p) => {
      if (adminFilterGroup !== 'All' && p.group !== adminFilterGroup) return false;
      const isDrawn = isParticipantDrawn(p.id);
      if (adminFilterStatus === 'Drawn' && !isDrawn) return false;
      if (adminFilterStatus === 'Pending' && isDrawn) return false;
      return true;
    });

    if (rows.length === 0) {
      const colSpan = showMasterList ? 5 : 4;
      els['admin-table-body'].innerHTML = `
        <tr>
          <td colspan="${colSpan}" style="text-align:center; padding: 1.5rem; color: #66756d;">
            No participants match the current filters.
          </td>
        </tr>
      `;
      return;
    }

    els['admin-table-body'].innerHTML = rows
      .map((p) => {
        const claim = getClaim(p.id);
        const isDrawn = Boolean(claim && claim.revealedAt);
        const isLocked = Boolean(claim && claim.locked);
        const recipient = Data.getById(appState.pairings[p.id]);
        const groupClass = p.group === 'Adults' ? 'adults' : 'kids';

        const statusHtml = isDrawn
          ? `<span class="pill-status drawn">&#10003; Drawn</span><span class="td-sub">${escapeHtml(formatDateTime(claim.revealedAt))}</span>`
          : `<span class="pill-status pending">Not Yet Drawn</span>`;

        const lockCellHtml = !isDrawn
          ? `<span class="lock-state-tag">Open</span>`
          : isLocked
            ? `<button type="button" class="btn-table-action" data-toggle-lock="${escapeHtml(p.id)}">&#128274; PIN Locked &middot; Unlock</button>`
            : `<button type="button" class="btn-table-action" data-toggle-lock="${escapeHtml(p.id)}">&#128275; Unlocked &middot; Lock</button>`;

        const recipientColHtml = showMasterList
          ? `<td class="recipient-cell">${escapeHtml(recipient ? recipient.name : '—')}<span class="td-sub">${escapeHtml(recipient ? recipient.family : '')}</span></td>`
          : '';

        return `
          <tr>
            <td>
              <span class="td-name">${escapeHtml(p.name)}</span>
              <span class="td-sub">${escapeHtml(p.family)}</span>
            </td>
            <td><span class="pill-group ${groupClass}">${escapeHtml(p.group)}</span></td>
            <td>${statusHtml}</td>
            <td>${lockCellHtml}</td>
            ${recipientColHtml}
          </tr>
        `;
      })
      .join('');
  }

  async function handleConnectCloud() {
    if (!Cloud) return;
    const rawUrl = els['cloud-url-input'].value.trim();
    const rawKey = els['cloud-key-input'].value.trim();
    els['admin-cloud-error'].classList.add('hidden');
    els['btn-connect-cloud'].disabled = true;
    els['btn-connect-cloud'].textContent = 'Connecting...';

    try {
      const res = await Cloud.connectAndSync(rawUrl, rawKey, appState);
      if (res.remoteState && Algo.validatePairings(Data, res.remoteState.pairings).valid) {
        appState = upgradeLegacyState(res.remoteState);
        saveState();
      }
      renderApp();
      renderAdminDashboard();
      showToast(
        res.wasEmpty
          ? 'Supabase connected & initialized! Share the Sync Link with the family.'
          : 'Supabase connected! Synced live with existing family draw.'
      );
    } catch (err) {
      els['admin-cloud-error'].textContent =
        err.message || 'Could not connect to Supabase. Check Project URL, Anon Key, and ensure supabase_schema.sql has been run.';
      els['admin-cloud-error'].classList.remove('hidden');
    } finally {
      els['btn-connect-cloud'].disabled = false;
      els['btn-connect-cloud'].textContent = 'Connect & Sync';
    }
  }

  function handleDisconnectCloud() {
    if (!Cloud) return;
    Cloud.disconnect();
    els['cloud-url-input'].value = '';
    els['cloud-key-input'].value = '';
    els['admin-cloud-error'].classList.add('hidden');
    renderAdminDashboard();
    showToast('Disconnected from Supabase. Now running in Local Mode.');
  }

  async function handleResetPairingsConfirmed() {
    const newSeed = Algo.generateRandomSeed();
    appState = createFreshState(newSeed);
    saveState();

    // Push reset to cloud if connected
    if (Cloud && Cloud.hasConfiguredUrl()) {
      try {
        await Cloud.pushFullState(appState);
      } catch (err) {
        console.warn('Cloud push failed after shuffle:', err);
      }
    }

    try {
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        const url = new URL(window.location.href);
        url.searchParams.set('seed', appState.seed);
        window.history.replaceState({}, '', url.toString());
      }
    } catch (_) {}

    els['reset-confirm-box'].classList.add('hidden');
    renderApp();
    renderAdminDashboard();
    showToast(`New pairings shuffled! Draw code: ${appState.seed}`);
  }

  function handleCopySyncLink() {
    let link = '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('seed', appState.seed);
      const dbUrl = Cloud ? Cloud.getDbUrl() : '';
      const anonKey = Cloud ? Cloud.getAnonKey() : '';
      const isHardcodedDefault =
        dbUrl &&
        dbUrl === Cloud.normalizeSupabaseUrl(Cloud.DEFAULT_SUPABASE_URL) &&
        anonKey === (Cloud.DEFAULT_SUPABASE_ANON_KEY || '').trim();

      if (dbUrl && anonKey && !isHardcodedDefault) {
        url.searchParams.set('sb_url', dbUrl);
        url.searchParams.set('sb_key', anonKey);
      } else {
        url.searchParams.delete('sb_url');
        url.searchParams.delete('sb_key');
      }
      link = url.toString();
    } catch (_) {
      link = `?seed=${encodeURIComponent(appState.seed)}`;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(link)
        .then(() => showToast('Sync link copied! Share it in the family group chat.'))
        .catch(() => fallbackCopyText(link));
    } else {
      fallbackCopyText(link);
    }
  }

  function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Sync link copied! Share it in the family group chat.');
    } catch (_) {
      showToast(`Draw Code: ${appState.seed}`);
    }
    document.body.removeChild(ta);
  }

  /* ------------------------------------------------------------------
   * Master List Export (JSON & CSV)
   * ------------------------------------------------------------------ */
  function buildMasterRecords() {
    return Data.ALL.map((giver) => {
      const recipient = Data.getById(appState.pairings[giver.id]);
      const claim = getClaim(giver.id);
      return {
        group: giver.group,
        giverName: giver.name,
        giverFamily: giver.family,
        recipientName: recipient ? recipient.name : '',
        recipientFamily: recipient ? recipient.family : '',
        status: claim && claim.revealedAt ? 'Drawn' : 'Not Yet Drawn',
        drawnAt: (claim && claim.revealedAt) || ''
      };
    });
  }

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleExportJSON() {
    const payload = {
      event: 'Dimatulac Family Reunion — Christmas Bunutan',
      seed: appState.seed,
      generatedAt: appState.generatedAt,
      exportedAt: new Date().toISOString(),
      counts: {
        total: Data.ALL.length,
        adults: Data.BY_GROUP.Adults.length,
        kids: Data.BY_GROUP.Kids.length
      },
      pairings: buildMasterRecords()
    };

    const filename = `dimatulac-bunutan-${appState.seed.toLowerCase()}.json`;
    triggerDownload(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    showToast('Master List exported as JSON.');
  }

  function csvCell(val) {
    const str = String(val == null ? '' : val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function handleExportCSV() {
    const records = buildMasterRecords();
    const header = [
      'Group',
      'Giver Name',
      'Giver Family',
      'Assigned Recipient',
      'Recipient Family',
      'Draw Status',
      'Drawn At'
    ];
    const lines = [
      header.map(csvCell).join(','),
      ...records.map((r) =>
        [
          r.group,
          r.giverName,
          r.giverFamily,
          r.recipientName,
          r.recipientFamily,
          r.status,
          r.drawnAt
        ]
          .map(csvCell)
          .join(',')
      )
    ];

    const filename = `dimatulac-bunutan-${appState.seed.toLowerCase()}.csv`;
    triggerDownload(filename, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    showToast('Master List exported as CSV.');
  }

  /* ------------------------------------------------------------------
   * Remote Cloud Sync Handler
   * ------------------------------------------------------------------ */
  function handleRemoteCloudState(remoteState) {
    if (!remoteState || !remoteState.pairings) return;
    const check = Algo.validatePairings(Data, remoteState.pairings);
    if (!check.valid) return;

    const upgraded = upgradeLegacyState(remoteState);
    const prevJson = JSON.stringify(appState);
    const nextJson = JSON.stringify(upgraded);
    if (prevJson === nextJson) return;

    appState = upgraded;
    saveState();

    if (!isSpinningRaffle) {
      renderApp();
      if (isAdminUnlocked) {
        renderAdminDashboard();
      }
    }
  }

  /* ------------------------------------------------------------------
   * Event Binding & Bootstrap
   * ------------------------------------------------------------------ */
  function bindEvents() {
    // 3-step login + PIN input sanitization
    els.groupButtons.forEach((btn) => {
      btn.addEventListener('click', () => handleSelectGroup(btn.dataset.group));
    });
    els['select-family'].addEventListener('change', () => handleSelectFamily(null));
    els['select-name'].addEventListener('change', handleSelectName);
    els['login-pin-input'].addEventListener('input', () => {
      sanitizePinInput(els['login-pin-input']);
      els['login-error'].classList.add('hidden');
    });
    els['login-form'].addEventListener('submit', handleLoginSubmit);
    els['btn-logout'].addEventListener('click', handleLogout);

    // Dashboard PIN setup, reveal, privacy, & keepsake ticket
    els['setup-pin-input'].addEventListener('input', () => {
      sanitizePinInput(els['setup-pin-input']);
      els['setup-pin-error'].classList.add('hidden');
    });
    els['btn-gift-reveal'].addEventListener('click', handleRevealGift);
    els['btn-toggle-privacy'].addEventListener('click', handleTogglePrivacy);
    els['btn-save-keepsake'].addEventListener('click', handleSaveKeepsake);

    // Admin modal
    els['btn-open-admin'].addEventListener('click', openAdminModal);
    els['btn-close-admin'].addEventListener('click', closeAdminModal);
    els['admin-modal'].addEventListener('click', (e) => {
      if (e.target === els['admin-modal']) closeAdminModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els['admin-modal'].classList.contains('hidden')) {
        closeAdminModal();
      }
    });

    els['admin-pin-form'].addEventListener('submit', handlePinSubmit);
    els['admin-pass-form'].addEventListener('submit', handleSecondPassSubmit);
    els['btn-admin-back-step1'].addEventListener('click', handleBackToStep1);

    // Admin Cloud Sync controls
    els['btn-connect-cloud'].addEventListener('click', handleConnectCloud);
    els['btn-disconnect-cloud'].addEventListener('click', handleDisconnectCloud);

    els['toggle-master-list'].addEventListener('change', (e) => {
      showMasterList = e.target.checked;
      renderAdminDashboard();
    });

    els['btn-copy-sync-link'].addEventListener('click', handleCopySyncLink);
    els['btn-export-json'].addEventListener('click', handleExportJSON);
    els['btn-export-csv'].addEventListener('click', handleExportCSV);

    els['btn-reset-pairings'].addEventListener('click', () => {
      els['reset-confirm-box'].classList.remove('hidden');
    });
    els['btn-cancel-reset'].addEventListener('click', () => {
      els['reset-confirm-box'].classList.add('hidden');
    });
    els['btn-confirm-reset'].addEventListener('click', handleResetPairingsConfirmed);

    // Admin individual Unlock / Reset PIN toggle
    els['admin-table-body'].addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('[data-toggle-lock]') : null;
      if (!btn) return;
      const pid = btn.getAttribute('data-toggle-lock');
      const person = Data.getById(pid);
      const claim = getClaim(pid);
      if (!person || !claim || !claim.revealedAt) return;

      const nextLocked = !claim.locked;
      claim.locked = nextLocked;
      if (!nextLocked) {
        // Clear forgotten PIN so owner can log in once without PIN to re-check
        claim.pinHash = null;
      }
      saveState();
      syncClaimToCloud(pid, claim);
      renderAdminDashboard();

      if (!currentUserId && selectedGroup) {
        const currentFam = els['select-family'].value;
        populateFamiliesForSelectedGroup(currentFam);
        if (currentFam) {
          handleSelectFamily(null);
        }
      }

      showToast(
        nextLocked
          ? `${person.name} is now locked on the login screen.`
          : `${person.name}'s PIN cleared & unlocked for re-check (match unchanged).`
      );
    });

    els.groupFilterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        adminFilterGroup = btn.dataset.filterGroup;
        els.groupFilterButtons.forEach((b) => b.classList.toggle('active', b === btn));
        renderAdminDashboard();
      });
    });

    els.statusFilterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        adminFilterStatus = btn.dataset.filterStatus;
        els.statusFilterButtons.forEach((b) => b.classList.toggle('active', b === btn));
        renderAdminDashboard();
      });
    });
  }

  /* ------------------------------------------------------------------
   * Loving Family Tribute: Lolo Peeking Christmas Greetings + Real Voice
   * ------------------------------------------------------------------ */
  const LOLO_GREETINGS = [
    'Tap Lolo to hear his voice! "Maswerte ka!" — Merry Christmas, I love you & miss you! ❤️🎄',
    'Maswerte ka! Merry Christmas, Dimatulac Family! I love you all & I miss you! ❤️🎄',
    'Merry Christmas, mga anak at apo! Miss na miss ko na kayong lahat! 🌟❤️',
    'Maswerte ka sa mabubunot mo! Bawal mandaya sa bunutan ah! 😄🎁',
    'Always watching over the whole Dimatulac Family this Christmas! 🎄✨'
  ];
  const TITO_GREETINGS = [
    'Merry Christmas, Dimatulac Family! 🎅😎✨',
    'Porma muna bago bumunot! Ready na ba regalo mo? 😎🎁',
    'Always cheering for the Dimatulac Family this Christmas! ❤️🎄',
    'No peeking sa nabunot ng iba ah! Merry Christmas everyone! 🤫🎅'
  ];
  let loloGreetingIdx = 0;
  let titoGreetingIdx = 0;
  let loloBubbleTimer = null;
  let titoBubbleTimer = null;

  function hideTitoBubble() {
    if (titoBubbleTimer) clearTimeout(titoBubbleTimer);
    if (els['tito-speech-bubble']) els['tito-speech-bubble'].classList.add('hidden');
    if (els['btn-tito-peek']) els['btn-tito-peek'].classList.remove('is-greeting');
  }

  function hideLoloBubble() {
    if (loloBubbleTimer) clearTimeout(loloBubbleTimer);
    if (els['lolo-speech-bubble']) els['lolo-speech-bubble'].classList.add('hidden');
    if (els['btn-lolo-peek']) els['btn-lolo-peek'].classList.remove('is-greeting');
  }

  function showLoloBubble(message, durationMs) {
    if (!els['lolo-speech-bubble'] || !els['lolo-speech-text']) return;
    hideTitoBubble();
    if (loloBubbleTimer) clearTimeout(loloBubbleTimer);

    els['lolo-speech-text'].textContent = message;
    els['lolo-speech-bubble'].classList.remove('hidden');

    if (els['btn-lolo-peek']) {
      els['btn-lolo-peek'].classList.add('is-greeting');
    }

    loloBubbleTimer = setTimeout(hideLoloBubble, durationMs || 5600);
  }

  function showTitoBubble(message, durationMs) {
    if (!els['tito-speech-bubble'] || !els['tito-speech-text']) return;
    hideLoloBubble();
    if (titoBubbleTimer) clearTimeout(titoBubbleTimer);

    els['tito-speech-text'].textContent = message;
    els['tito-speech-bubble'].classList.remove('hidden');

    if (els['btn-tito-peek']) {
      els['btn-tito-peek'].classList.add('is-greeting');
    }

    titoBubbleTimer = setTimeout(hideTitoBubble, durationMs || 5200);
  }

  function initLoloPeek() {
    const widget = els['lolo-peek-widget'];
    const titoWidget = els['tito-peek-widget'];

    if (widget) {
      setTimeout(() => {
        widget.classList.add('is-peeking');
        showLoloBubble(LOLO_GREETINGS[0], 6400);
      }, 950);

      els['btn-lolo-peek'].addEventListener('click', () => {
        if (widget.classList.contains('is-tucked')) {
          widget.classList.remove('is-tucked');
          els['btn-lolo-tuck'].innerHTML = '&times;';
        }
        loloGreetingIdx = loloGreetingIdx === 0 ? 1 : (loloGreetingIdx % (LOLO_GREETINGS.length - 1)) + 1;
        showLoloBubble(LOLO_GREETINGS[loloGreetingIdx], 5600);

        if (AudioFx && AudioFx.playLoloVoice) {
          AudioFx.playLoloVoice();
        }
      });

      els['btn-lolo-tuck'].addEventListener('click', (e) => {
        e.stopPropagation();
        const tucked = widget.classList.toggle('is-tucked');
        els['btn-lolo-tuck'].innerHTML = tucked ? '&#8249;' : '&times;';
        if (tucked) {
          hideLoloBubble();
        } else {
          showLoloBubble(LOLO_GREETINGS[loloGreetingIdx], 4500);
        }
      });
    }

    if (titoWidget) {
      setTimeout(() => {
        titoWidget.classList.add('is-peeking');
      }, 1350);

      els['btn-tito-peek'].addEventListener('click', () => {
        if (titoWidget.classList.contains('is-tucked')) {
          titoWidget.classList.remove('is-tucked');
          els['btn-tito-tuck'].innerHTML = '&times;';
        }
        showTitoBubble(TITO_GREETINGS[titoGreetingIdx], 5200);
        titoGreetingIdx = (titoGreetingIdx + 1) % TITO_GREETINGS.length;

        if (AudioFx && AudioFx.playHolidayGreetingChime) {
          AudioFx.playHolidayGreetingChime();
        }
      });

      els['btn-tito-tuck'].addEventListener('click', (e) => {
        e.stopPropagation();
        const tucked = titoWidget.classList.toggle('is-tucked');
        els['btn-tito-tuck'].innerHTML = tucked ? '&#8250;' : '&times;';
        if (tucked) {
          hideTitoBubble();
        } else {
          showTitoBubble(TITO_GREETINGS[0], 4200);
        }
      });
    }
  }

  async function init() {
    cacheElements();
    const { syncedFromUrl } = loadOrInitState();
    loadSession();
    bindEvents();
    renderApp();
    initLoloPeek();

    if (Effects && Effects.initSnowfall) {
      Effects.initSnowfall('snow-canvas');
    }

    if (syncedFromUrl) {
      showToast(`Synced to family draw code: ${appState.seed}`);
    }

    // Initialize optional real-time Cloud Sync (non-blocking)
    if (Cloud && Cloud.init) {
      const cloudRes = await Cloud.init({
        onRemoteUpdate: handleRemoteCloudState,
        onStatusChange: updateCloudStatusUI
      });
      if (cloudRes && cloudRes.connected && cloudRes.remoteState) {
        handleRemoteCloudState(cloudRes.remoteState);
      } else if (cloudRes && cloudRes.connected && !cloudRes.remoteState) {
        // Seed empty configured cloud DB with initial local pairings
        Cloud.pushFullState(appState).catch(() => {});
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
