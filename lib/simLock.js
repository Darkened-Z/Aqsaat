// SIM lock: a phone is bound to the SIM(s) in it when the shop registers them
// (automatically at the first readable report). The phone mirrors this check
// offline in SimGuard.kt, so both must agree on what "changed" means.

export const SIM_MESSAGE = 'Original SIM card not found. Insert the shop-registered SIM or contact the shop.';
export const SIM_MODES = ['lock', 'alert', 'off'];

const iccidOk = s => /^[0-9A-F]{10,22}$/.test(s);

export function cleanSim(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const iccids = [...new Set((Array.isArray(raw.iccids) ? raw.iccids : []).map(s => String(s).trim().toUpperCase()).filter(iccidOk))].slice(0, 4);
  const slots = (Array.isArray(raw.slots) ? raw.slots : []).slice(0, 4).map(s => ({
    slot: Number.isInteger(s && s.slot) ? s.slot : null,
    iccid: iccidOk(String((s && s.iccid) || '').toUpperCase()) ? String(s.iccid).toUpperCase() : '',
    carrier: String((s && s.carrier) || '').slice(0, 40),
    number: String((s && s.number) || '').replace(/[^\d+]/g, '').slice(0, 20),
    reply: String((s && s.reply) || '').slice(0, 120),
  }));
  return { readable: raw.readable === true && iccids.length > 0, absent: raw.absent === true, iccids, slots };
}

// true = foreign SIM in, or none of the registered SIMs present (incl. no SIM at all);
// false = matches; null = can't tell (nothing registered yet, or SIM IDs unreadable).
export function simChanged(baseline, sim) {
  const base = Array.isArray(baseline) ? baseline : [];
  if (!base.length || !sim) return null;
  if (sim.absent) return true;
  if (!sim.readable) return null;
  return sim.iccids.some(i => !base.includes(i)) || !sim.iccids.some(i => base.includes(i));
}

// Carrier/number of each SIM seen in the phone, so a registered SIM keeps its name and number after it's removed.
export function simLabels(prev, sim) {
  const out = { ...(prev || {}) };
  for (const sl of (sim && sim.slots) || []) {
    if (!sl.iccid) continue;
    const old = out[sl.iccid] || {};
    out[sl.iccid] = { carrier: sl.carrier || old.carrier || '', number: sl.number || old.number || '' };
  }
  return out;
}

// A number typed by the shop for a SIM the network won't name (Telenor often answers
// its "my number" code with "System error"). 03XXXXXXXXX, or '' to clear; null = invalid.
export function cleanSimNumber(raw) {
  if (!String(raw || '').trim()) return '';
  const d = String(raw).replace(/\D/g, '');
  const n = d.startsWith('92') ? '0' + d.slice(2) : d.startsWith('3') ? '0' + d : d;
  return /^03\d{9}$/.test(n) ? n : null;
}

// What the check-in should write and answer for this report.
export function simCheck(device, sim, now = Date.now()) {
  const patch = {};
  let baseline = Array.isArray(device.sim_baseline) ? device.sim_baseline : [];
  if (sim) patch.sim_current = sim;
  if (!baseline.length && sim && sim.readable) {
    baseline = sim.iccids;
    patch.sim_baseline = baseline;
  }
  if (sim && sim.slots.some(sl => sl.iccid)) {
    const labels = simLabels(device.sim_labels, sim);
    if (JSON.stringify(labels) !== JSON.stringify(device.sim_labels || {})) patch.sim_labels = labels;
  }
  const changed = simChanged(baseline, sim);
  if (changed === true && !device.sim_changed_at) patch.sim_changed_at = new Date().toISOString();
  if (changed === false && device.sim_changed_at) patch.sim_changed_at = null;
  let mode = SIM_MODES.includes(device.sim_mode) ? device.sim_mode : 'lock';
  // An explicit owner unlock holds the SIM lock too — both the standing force-unlock
  // and a temporary unlock still in effect — otherwise "Temporary unlock" does nothing
  // to a phone that's locked for a swapped SIM. The change stays flagged (alert).
  const tempUnlocked = device.unlock_until && Date.parse(device.unlock_until) > now;
  if (mode === 'lock' && (device.lock_mode === 'force_unlock' || tempUnlocked)) mode = 'alert';
  return { patch, baseline, changed, mode, lock: changed === true && mode === 'lock' };
}

const str = (v, n = 60) => (v == null ? '' : String(v).slice(0, n));
export function cleanInfo(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const num = v => (Number.isFinite(v) ? v : null);
  return {
    imei1: str(raw.imei1, 20), imei2: str(raw.imei2, 20), serial: str(raw.serial, 40),
    brand: str(raw.brand, 30), model: str(raw.model, 40), android: str(raw.android, 10), sdk: num(raw.sdk),
    battery: num(raw.battery), charging: raw.charging === true, network: str(raw.network, 12),
    frpSupported: raw.frpSupported === true, frpIds: str(raw.frpIds, 200).replace(/[^\d,]/g, ''),
    upd: str(raw.upd, 160),
    pinned: raw.pinned === true, lock: str(raw.lock, 8), pinFix: str(raw.pinFix, 40), appsFix: str(raw.appsFix, 160), diag: str(raw.diag, 600), cmdLog: str(raw.cmdLog, 600),
  };
}
