import React from 'react';
import { icon } from './icons';

export { isLockable } from '../recovery';

export default function SafeTag({ safe }) {
  return (
    <span title={safe ? 'Phone has the lock app' : 'No lock app on this plan'} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0 8px', borderRadius: 20, border: '1px solid ' + (safe ? '#0f6b4b' : '#d14b3f'), background: safe ? '#0f6b4b' : '#ffffff', color: safe ? '#ffffff' : '#a4362b', flexShrink: 0 }}>
      {safe ? icon('lock', 11) : null}
      <span className="ur" lang="ur" dir="rtl" style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>{safe ? 'محفوظ' : 'غیر محفوظ'}</span>
    </span>
  );
}
