// Three-way merge of the shop settings: `base` is the cloud copy this device last
// saw, so only what this device really changed since then beats the cloud. A tab
// left open for days no longer writes its old settings over newer ones.

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isRows = v => Array.isArray(v) && v.length > 0 && v.every(r => isObj(r) && r.id);

const canon = v => {
  if (Array.isArray(v)) return v.map(canon);
  if (!isObj(v)) return v;
  return Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {});
};
// Key order is ignored: the database returns objects with their keys reordered.
const same = (a, b) => a === b || JSON.stringify(canon(a)) === JSON.stringify(canon(b));

const byId = rows => (rows || []).reduce((o, r) => { o[r.id] = r; return o; }, {});

function mergeMap(base, local, cloud, keepMissing) {
  const out = {};
  new Set([...Object.keys(cloud), ...Object.keys(local)]).forEach(k => {
    const v = merge(base[k], local[k], cloud[k], keepMissing);
    if (v !== undefined) out[k] = v;
  });
  return out;
}

function merge(base, local, cloud, keepMissing) {
  if (same(local, cloud)) return cloud;
  if (same(local, base)) return cloud;
  if (local === undefined && keepMissing) return cloud;
  if (same(cloud, base)) return isRows(local) && isRows(cloud) && keepMissing ? mergeRows(base, local, cloud, true) : local;
  // Both sides changed it.
  if (isObj(local) && isObj(cloud)) {
    if (local.updatedAt || cloud.updatedAt) return (cloud.updatedAt || '') > (local.updatedAt || '') ? cloud : local;
    return mergeMap(isObj(base) ? base : {}, local, cloud, false);
  }
  if (isRows(local) && isRows(cloud)) return mergeRows(base, local, cloud, keepMissing);
  return local;
}

const mergeRows = (base, local, cloud, keepMissing) =>
  Object.values(mergeMap(byId(isRows(base) ? base : []), byId(local), byId(cloud), keepMissing));

export function mergeSettings(base, local, cloud) {
  const l = local || {}, c = cloud || {};
  // Never synced yet: these are start-up defaults, so they only fill gaps.
  if (!base) return { ...l, ...c };
  const out = {};
  new Set([...Object.keys(c), ...Object.keys(l)]).forEach(k => {
    // An account is only ever soft-deleted, so one missing here was never seen here.
    const v = l[k] === undefined ? c[k] : merge(base[k], l[k], c[k], k === 'accounts');
    if (v !== undefined) out[k] = v;
  });
  if ((c.pinAt || '') > (l.pinAt || '')) { out.pin = c.pin; out.pinAt = c.pinAt; }
  ['businessName', 'ownerName', 'city'].forEach(k => {
    if (!(l[k] || '').trim() && (c[k] || '').trim()) out[k] = c[k];
  });
  return out;
}

export const sameSettings = (a, b) => same(a || {}, b || {});
