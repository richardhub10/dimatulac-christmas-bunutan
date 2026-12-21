/**
 * Dimatulac Christmas Bunutan — Multi-Phone Cloud Sync Adapter (Supabase)
 *
 * Uses Supabase's native Postgres REST API (/rest/v1/) with zero external SDKs.
 * - Tables: `bunutan_state` (active pairings & seed) + `bunutan_claims` (atomic per-user draw & PIN lock).
 * - Configure via DEFAULT_SUPABASE_URL / DEFAULT_SUPABASE_ANON_KEY below before deploying,
 *   OR enter them in the Organizer Panel (PIN: 1225), OR open a shared Sync Link (?sb_url=...&sb_key=...).
 * - If not configured, seamlessly runs in Local Mode (localStorage).
 */
(function (global) {
  'use strict';

  /**
   * Optional: Paste your Supabase Project URL and Public Anon Key here before deploying
   * so every family member auto-connects with the clean site URL.
   * Example URL: 'https://xxxxxxxxxxxx.supabase.co'
   */
  const DEFAULT_SUPABASE_URL = 'https://olzvxkwdwlbdesfkdggg.supabase.co';
  const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_MWgFZNvQq1GnT14X7Jz0hQ_hyL-HC1j';

  const STORAGE_KEY_SB_URL = 'dimatulac_bunutan_sb_url_v1';
  const STORAGE_KEY_SB_KEY = 'dimatulac_bunutan_sb_key_v1';
  const POLL_INTERVAL_MS = 4000;

  let activeUrl = '';
  let activeKey = '';
  let pollTimer = null;
  let onRemoteUpdateCb = null;
  let onStatusChangeCb = null;
  let connectionStatus = 'local'; // 'local' | 'connecting' | 'connected' | 'error'

  function normalizeSupabaseUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    let url = raw.trim().replace(/\/+$/, '');
    if (!url) return '';
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
      return parsed.origin;
    } catch (_) {
      return '';
    }
  }

  function normalizeKey(raw) {
    return typeof raw === 'string' ? raw.trim() : '';
  }

  function setStatus(status, detail) {
    connectionStatus = status;
    if (typeof onStatusChangeCb === 'function') {
      onStatusChangeCb({
        status,
        detail: detail || '',
        dbUrl: activeUrl,
        anonKey: activeKey
      });
    }
  }

  function buildHeaders(key, extra) {
    const base = {
      apikey: key,
      'Content-Type': 'application/json'
    };
    // Legacy JWT anon keys accept Authorization Bearer; modern sb_publishable_ keys use apikey only
    if (typeof key === 'string' && key.startsWith('eyJ')) {
      base.Authorization = `Bearer ${key}`;
    }
    return Object.assign(base, extra || {});
  }

  function resolveInitialConfig() {
    // 1. Check URL query params (?sb_url=...&sb_key=...)
    try {
      const params = new URLSearchParams(window.location.search);
      const qUrl = normalizeSupabaseUrl(params.get('sb_url') || '');
      const qKey = normalizeKey(params.get('sb_key') || '');
      if (qUrl && qKey) {
        try {
          localStorage.setItem(STORAGE_KEY_SB_URL, qUrl);
          localStorage.setItem(STORAGE_KEY_SB_KEY, qKey);
        } catch (_) {}
        return { url: qUrl, key: qKey };
      }
    } catch (_) {}

    // 2. Check hardcoded defaults
    const defUrl = normalizeSupabaseUrl(DEFAULT_SUPABASE_URL);
    const defKey = normalizeKey(DEFAULT_SUPABASE_ANON_KEY);
    if (defUrl && defKey) {
      return { url: defUrl, key: defKey };
    }

    // 3. Check saved localStorage credentials
    try {
      const savedUrl = normalizeSupabaseUrl(localStorage.getItem(STORAGE_KEY_SB_URL) || '');
      const savedKey = normalizeKey(localStorage.getItem(STORAGE_KEY_SB_KEY) || '');
      if (savedUrl && savedKey) {
        return { url: savedUrl, key: savedKey };
      }
    } catch (_) {}

    return { url: '', key: '' };
  }

  function saveConfig(url, key) {
    activeUrl = normalizeSupabaseUrl(url);
    activeKey = normalizeKey(key);
    try {
      if (activeUrl && activeKey) {
        localStorage.setItem(STORAGE_KEY_SB_URL, activeUrl);
        localStorage.setItem(STORAGE_KEY_SB_KEY, activeKey);
      } else {
        localStorage.removeItem(STORAGE_KEY_SB_URL);
        localStorage.removeItem(STORAGE_KEY_SB_KEY);
      }
    } catch (_) {}
  }

  async function parseSupabaseError(resp, fallbackLabel) {
    let msg = `${fallbackLabel} (HTTP ${resp.status})`;
    try {
      const body = await resp.json();
      if (body && (body.message || body.error_description || body.hint)) {
        msg = body.message || body.error_description || body.hint;
      }
    } catch (_) {}
    if (resp.status === 404 || /relation .* does not exist/i.test(msg)) {
      msg = 'Supabase tables not found. Please run supabase_schema.sql in Supabase SQL Editor first.';
    }
    return new Error(msg);
  }

  async function fetchCloudState(urlOverride, keyOverride) {
    const base = normalizeSupabaseUrl(urlOverride || activeUrl);
    const key = normalizeKey(keyOverride || activeKey);
    if (!base || !key) return null;

    const headers = buildHeaders(key);
    const [stateResp, claimsResp] = await Promise.all([
      fetch(`${base}/rest/v1/bunutan_state?id=eq.active&select=id,seed,generated_at,pairings`, {
        method: 'GET',
        headers,
        cache: 'no-store'
      }),
      fetch(`${base}/rest/v1/bunutan_claims?select=participant_id,seed,revealed_at,pin_hash,locked`, {
        method: 'GET',
        headers,
        cache: 'no-store'
      })
    ]);

    if (!stateResp.ok) throw await parseSupabaseError(stateResp, 'Supabase state read failed');
    if (!claimsResp.ok) throw await parseSupabaseError(claimsResp, 'Supabase claims read failed');

    const stateRows = await stateResp.json();
    if (!Array.isArray(stateRows) || stateRows.length === 0) {
      return null;
    }

    const row = stateRows[0];
    const claimRows = await claimsResp.json();
    const claims = {};

    if (Array.isArray(claimRows)) {
      claimRows.forEach((c) => {
        if (c && c.participant_id && c.seed === row.seed) {
          claims[c.participant_id] = {
            revealedAt: c.revealed_at || null,
            pinHash: c.pin_hash || null,
            locked: Boolean(c.locked)
          };
        }
      });
    }

    return {
      version: 3,
      seed: row.seed,
      generatedAt: row.generated_at || new Date().toISOString(),
      pairings: row.pairings || {},
      claims
    };
  }

  async function pushFullState(state, urlOverride, keyOverride) {
    const base = normalizeSupabaseUrl(urlOverride || activeUrl);
    const key = normalizeKey(keyOverride || activeKey);
    if (!base || !key) return false;

    const nowIso = new Date().toISOString();

    // 1. Upsert active master pairings row
    const stateResp = await fetch(`${base}/rest/v1/bunutan_state?on_conflict=id`, {
      method: 'POST',
      headers: buildHeaders(key, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        id: 'active',
        seed: state.seed,
        generated_at: state.generatedAt || nowIso,
        pairings: state.pairings,
        updated_at: nowIso
      })
    });
    if (!stateResp.ok) throw await parseSupabaseError(stateResp, 'Supabase state write failed');

    // 2. Clear previous claims for old seeds / resets
    const clearResp = await fetch(`${base}/rest/v1/bunutan_claims?participant_id=neq.__none__`, {
      method: 'DELETE',
      headers: buildHeaders(key, { Prefer: 'return=minimal' })
    });
    if (!clearResp.ok) throw await parseSupabaseError(clearResp, 'Supabase claims reset failed');

    // 3. Re-insert any existing claims belonging to this state
    const claimEntries = Object.keys(state.claims || {}).map((pid) => ({
      participant_id: pid,
      seed: state.seed,
      revealed_at: state.claims[pid].revealedAt || null,
      pin_hash: state.claims[pid].pinHash || null,
      locked: Boolean(state.claims[pid].locked),
      updated_at: nowIso
    }));

    if (claimEntries.length > 0) {
      const insertResp = await fetch(`${base}/rest/v1/bunutan_claims?on_conflict=participant_id`, {
        method: 'POST',
        headers: buildHeaders(key, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(claimEntries)
      });
      if (!insertResp.ok) throw await parseSupabaseError(insertResp, 'Supabase claims sync failed');
    }

    return true;
  }

  /**
   * Atomic per-participant upsert so concurrent draws on separate phones
   * never overwrite each other!
   */
  async function saveParticipantClaim(participantId, claimObj, seed) {
    if (!activeUrl || !activeKey) return false;
    const resp = await fetch(`${activeUrl}/rest/v1/bunutan_claims?on_conflict=participant_id`, {
      method: 'POST',
      headers: buildHeaders(activeKey, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        participant_id: participantId,
        seed: seed || '',
        revealed_at: claimObj.revealedAt || null,
        pin_hash: claimObj.pinHash || null,
        locked: Boolean(claimObj.locked),
        updated_at: new Date().toISOString()
      })
    });
    if (!resp.ok) throw await parseSupabaseError(resp, 'Supabase claim save failed');
    return true;
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startLiveSync() {
    stopPolling();
    if (!activeUrl || !activeKey) {
      setStatus('local', 'Local Mode');
      return;
    }

    const pollOnce = async () => {
      try {
        const remote = await fetchCloudState();
        setStatus('connected', 'Supabase Live Sync');
        if (remote && typeof onRemoteUpdateCb === 'function') {
          onRemoteUpdateCb(remote);
        }
      } catch (err) {
        setStatus('error', err.message || 'Sync error');
      }
    };

    setStatus('connecting', 'Connecting...');
    pollOnce();
    pollTimer = setInterval(pollOnce, POLL_INTERVAL_MS);

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && activeUrl && activeKey) {
          pollOnce();
        }
      });
    }
  }

  async function init({ onRemoteUpdate, onStatusChange } = {}) {
    onRemoteUpdateCb = onRemoteUpdate || null;
    onStatusChangeCb = onStatusChange || null;

    const cfg = resolveInitialConfig();
    activeUrl = cfg.url;
    activeKey = cfg.key;

    if (!activeUrl || !activeKey) {
      setStatus('local', 'Local Mode');
      return { connected: false, remoteState: null };
    }

    setStatus('connecting', 'Connecting...');
    try {
      const remoteState = await fetchCloudState(activeUrl, activeKey);
      startLiveSync();
      return { connected: true, remoteState };
    } catch (err) {
      setStatus('error', err.message || 'Connection failed');
      return { connected: false, remoteState: null, error: err };
    }
  }

  async function connectAndSync(url, anonKey, currentState) {
    const cleanUrl = normalizeSupabaseUrl(url);
    const cleanKey = normalizeKey(anonKey);

    if (!cleanUrl) {
      throw new Error('Please enter a valid Supabase Project URL (e.g. https://xxxx.supabase.co).');
    }
    if (!cleanKey) {
      throw new Error('Please enter your Supabase Public Anon / Publishable Key.');
    }

    const existing = await fetchCloudState(cleanUrl, cleanKey);
    saveConfig(cleanUrl, cleanKey);

    let activeState = existing;
    if (!existing) {
      await pushFullState(currentState, cleanUrl, cleanKey);
      activeState = currentState;
    }

    startLiveSync();
    return {
      dbUrl: cleanUrl,
      anonKey: cleanKey,
      remoteState: activeState,
      wasEmpty: !existing
    };
  }

  function disconnect() {
    stopPolling();
    saveConfig('', '');
    setStatus('local', 'Local Mode');
  }

  global.BunutanCloud = {
    PROVIDER: 'supabase',
    DEFAULT_SUPABASE_URL,
    DEFAULT_SUPABASE_ANON_KEY,
    init,
    connectAndSync,
    disconnect,
    pushFullState,
    saveParticipantClaim,
    fetchCloudState,
    getDbUrl: () => activeUrl,
    getAnonKey: () => activeKey,
    getStatus: () => connectionStatus,
    isConnected: () => Boolean(activeUrl && activeKey) && connectionStatus === 'connected',
    hasConfiguredUrl: () => Boolean(activeUrl && activeKey),
    normalizeSupabaseUrl
  };
})(window);
