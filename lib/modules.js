// Every part of the app a staff login can be given. Shared by the app (what to show)
// and the API (what to allow). Owners always get everything.
export const MODULES = [
  { key: 'dashboard', label: 'Dashboard', icon: '🏠', group: 'Installments' },
  { key: 'customers', label: 'Customers', icon: '👥', group: 'Installments' },
  { key: 'plans', label: 'Plans & payments', icon: '📋', group: 'Installments' },
  { key: 'products', label: 'Products', icon: '📦', group: 'Installments' },
  { key: 'insights', label: 'Insights', icon: '🎯', group: 'Installments' },
  { key: 'reports', label: 'Reports', icon: '📊', group: 'Installments' },
  { key: 'reminders', label: 'Reminders', icon: '🔔', group: 'Installments' },
  { key: 'ledger', label: 'Ledger', icon: '📒', group: 'Money' },
  { key: 'daybook', label: 'Daily Book', icon: '📅', group: 'Money' },
  { key: 'pnl', label: 'P&L', icon: '📈', group: 'Money' },
  { key: 'closing', label: 'Closing', icon: '🗂️', group: 'Money' },
  { key: 'accounts', label: 'Accounts', icon: '💰', group: 'Money' },
  { key: 'udharbook', label: 'Udhar Book', icon: '🤝', group: 'Money' },
  { key: 'staff', label: 'Staff & salaries', icon: '👷', group: 'Shop' },
  { key: 'devices', label: 'Device Lock', icon: '🔒', group: 'Shop' },
  { key: 'audit', label: 'Activity log', icon: '🛡️', group: 'Shop' },
  { key: 'recovery', label: 'Recovery', icon: '🛵', group: 'Shop' },
  { key: 'automation', label: 'WA Automation', icon: '🤖', group: 'Shop' },
  { key: 'stock', label: 'IMEI Stock', icon: '📲', group: 'Shop' },
  { key: 'settings', label: 'Settings', icon: '⚙️', group: 'Shop' },
];
export const MODULE_KEYS = MODULES.map(m => m.key);
export const MODULE_GROUPS = ['Installments', 'Money', 'Shop'];

export const ROLES = {
  partner: { label: 'Partner', icon: '🤝', blurb: 'A business partner. Sees whatever you tick, and can lock or unlock phones if Device Lock is ticked.' },
  salesman: { label: 'Salesman', icon: '🧑‍💼', blurb: 'Works the counter. Deleting, Settings and phone locks still need the owner PIN.' },
  agent: { label: 'Recovery agent', icon: '🛵', blurb: 'Field collector. Only the recovery app: overdue list and collecting.' },
};

// What a role starts with before the owner changes the ticks.
export const ROLE_DEFAULTS = {
  partner: MODULE_KEYS.filter(k => !['settings', 'audit'].includes(k)),
  salesman: MODULE_KEYS.filter(k => !['audit', 'recovery', 'closing'].includes(k)),
  agent: ['recovery'],
};

export function effectiveModules(role, modules) {
  if (role === 'owner' || role === 'system') return MODULE_KEYS;
  if (role === 'agent') return ['recovery'];
  return Array.isArray(modules) ? modules.filter(k => MODULE_KEYS.includes(k)) : (ROLE_DEFAULTS[role] || []);
}

// The module an app route belongs to.
const ROUTE_MODULE = { customer: 'customers', newplan: 'plans', record: 'plans' };
export const moduleOfRoute = (route) => ROUTE_MODULE[route] || route;
