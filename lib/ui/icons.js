import React from 'react';

// Stroke icons used across the app shell, dashboard and plans. 24×24 grid,
// drawn with currentColor so they follow the text colour (and dark mode).
const P = {
  dashboard: ['M3 3h7v9H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 16h7v5H3z'],
  customers: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21c0-4 3-7 7-7s7 3 7 7', 'M17 3.5a4 4 0 0 1 0 7.5', 'M22 21c0-3-1.6-5.2-4-6.2'],
  plans: ['M6 3h12a2 2 0 0 1 2 2v16H4V5a2 2 0 0 1 2-2z', 'M8 8h8', 'M8 12h8', 'M8 16h5'],
  products: ['M21 8l-9-5-9 5 9 5 9-5z', 'M3 8v8l9 5 9-5V8', 'M12 13v8'],
  insights: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 12h.01'],
  reports: ['M4 20V4', 'M4 20h16', 'M8 16v-4', 'M12 16V8', 'M16 16v-6'],
  reminders: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.9 1.9 0 0 0 3.4 0'],
  ledger: ['M5 3h14v18H5z', 'M9 3v18', 'M12.5 8h3', 'M12.5 12h3'],
  daybook: ['M4 5h16v16H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4', 'M8 14h3', 'M8 17h6'],
  pnl: ['M3 17l6-6 4 4 8-8', 'M15 7h6v6'],
  closing: ['M3 4h18v5H3z', 'M5 9v11h14V9', 'M9 14l2 2 4-4'],
  accounts: ['M3 7h18v12H3z', 'M3 7l2-3h14l2 3', 'M16 13h2'],
  udharbook: ['M7 11l3-3 3 2 4-4', 'M3 12c3 3 6 5 9 6 3-1 6-3 9-6', 'M3 12V6', 'M21 12V6'],
  devices: ['M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z', 'M10 13h4v4h-4z', 'M10.5 13v-1.5a1.5 1.5 0 0 1 3 0V13'],
  audit: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', 'M9 12l2 2 4-4'],
  recovery: ['M5 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M19 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M7 15h6l3-6h3', 'M13 15l-2-6H7', 'M16 6h2'],
  automation: ['M4 6h16v10H8l-4 4z', 'M9 11h.01', 'M15 11h.01'],
  stock: ['M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z', 'M11 18h2', 'M3 7v10', 'M21 7v10'],
  settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-3.5-3.5'],
  plus: ['M12 5v14', 'M5 12h14'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  chevronDown: ['M6 9l6 6 6-6'],
  chevronRight: ['M9 6l6 6-6 6'],
  calendar: ['M3 5h18v16H3z', 'M3 10h18', 'M8 3v4', 'M16 3v4'],
  tag: ['M20 12l-8 8-9-9V3h8z', 'M7.5 7.5h.01'],
  sort: ['M7 4v16', 'M3 16l4 4 4-4', 'M17 20V4', 'M13 8l4-4 4 4'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  cash: ['M2 6h20v12H2z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 12h.01', 'M18 12h.01'],
  userPlus: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21c0-4 3-7 7-7 1.5 0 2.9.4 4 1.2', 'M19 14v6', 'M16 17h6'],
  check: ['M5 12l5 5 9-10'],
  alert: ['M12 3l10 18H2z', 'M12 10v4', 'M12 17h.01'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  wallet: ['M3 7h16a2 2 0 0 1 2 2v10H3z', 'M3 7V5h13', 'M16 13h2'],
  logout: ['M15 4h4v16h-4', 'M10 16l-4-4 4-4', 'M6 12h10'],
  edit: ['M4 20h4L19 9l-4-4L4 16z', 'M14 6l4 4'],
  file: ['M6 3h8l4 4v14H6z', 'M14 3v4h4', 'M9 13h6', 'M9 17h6'],
  fileCheck: ['M6 3h8l4 4v14H6z', 'M14 3v4h4', 'M9 15l2 2 4-4'],
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 14h10l1-14', 'M9 7V4h6v3'],
  sliders: ['M4 6h16', 'M4 12h16', 'M4 18h16', 'M9 4v4', 'M15 10v4', 'M7 16v4'],
  phone: ['M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z', 'M11 18h2'],
  bike: ['M5 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M5 15l4-7h5l5 7', 'M9 8l3 7', 'M14 5h3'],
  box: ['M21 8l-9-5-9 5 9 5 9-5z', 'M3 8v8l9 5 9-5V8', 'M12 13v8'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
};

// WhatsApp glyph is a filled shape, not a stroke.
const WA = 'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1a15.6 15.6 0 0 1-6.4-5.6c-.5-.7-1-1.8-1-2.8s.5-1.6.8-1.9c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.4z';

export function Icon({ name, size = 18, stroke = 2, style, title }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', style: { flexShrink: 0, display: 'block', ...style }, 'aria-hidden': title ? undefined : true, role: title ? 'img' : undefined };
  if (name === 'whatsapp') {
    return React.createElement('svg', { ...common, fill: 'currentColor' }, title ? React.createElement('title', null, title) : null, React.createElement('path', { d: WA }));
  }
  const paths = P[name] || P.dashboard;
  return React.createElement('svg', { ...common, fill: 'none', stroke: 'currentColor', strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round' },
    title ? React.createElement('title', null, title) : null,
    ...paths.map((d, i) => React.createElement('path', { key: i, d })));
}

export const icon = (name, size, extra) => React.createElement(Icon, { name, size, ...(extra || {}) });
