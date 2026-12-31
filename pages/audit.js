import React from 'react';
import { C } from '../lib/ui/AuthGate';
import { ROLE_LABEL as ROLE } from '../lib/ui/StaffLogin';

const ACTIONS = { create: '➕ Added', delete: '🗑 Deleted', restore: '↩ Restored', edit: '✏️ Edited', pay: '💰 Paid', unpay: '⚠️ Undo pay', 'edit-payment': '✏️ Payment edit', settings: '⚙️ Settings', collect: '🛵 Collected', whatsapp: '💬 WhatsApp' };
const fmtDur = (s) => {
  const m = Math.round((s || 0) / 60);
  if (m < 60) return m + 'm';
  return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';
};

export class Audit extends React.Component {
  state = { tab: 'log', entries: null, writes: [], usage: null, f: { actor: '', action: '', q: '', from: '', to: '' }, err: '' };

  componentDidMount() { this.load(); }

  load = async () => {
    const { actor, action, q, from, to } = this.state.f;
    if (this.state.tab === 'usage') {
      const qs = new URLSearchParams({ usage: '1', ...(actor && { actor }), ...(from && { from }), ...(to && { to }) });
      try { const j = await this.props.api('/api/audit?' + qs); this.setState({ usage: j.usage, err: '' }); }
      catch (e) { this.setState({ err: e.message, usage: [] }); }
      return;
    }
    const qs = new URLSearchParams({ ...(actor && { actor }), ...(action && { action }), ...(q && { q }), ...(from && { from: from + 'T00:00:00+05:00' }), ...(to && { to: to + 'T23:59:59+05:00' }) });
    try { const j = await this.props.api('/api/audit?' + qs); this.setState({ entries: j.entries, writes: j.writes, err: '' }); }
    catch (e) { this.setState({ err: e.message, entries: [] }); }
  };
  setF = (k, v) => this.setState(s => ({ f: { ...s.f, [k]: v } }), this.load);
  setTab = (k) => this.setState({ tab: k }, () => { if (k === 'usage' && !this.state.usage) this.load(); });

  render() {
    const { tab, entries, writes, usage, f } = this.state;
    const card = { background: '#fff', border: '1px solid ' + C.line, borderRadius: 16, padding: 16, marginBottom: 14 };
    const inp = { padding: 10, borderRadius: 10, border: '1px solid ' + C.line, boxSizing: 'border-box' };
    const tabBtn = (k, t) => <button onClick={() => this.setTab(k)} style={{ padding: '8px 14px', borderRadius: 999, border: 'none', fontWeight: 700, cursor: 'pointer', background: tab === k ? C.green : '#fff', color: tab === k ? '#fff' : C.ink }}>{t}</button>;
    const actors = Array.from(new Set([...(entries || []).map(e => e.actor), ...(usage || []).map(u => u.actor)]));
    const dateRange = (
      <>
        <input type="date" value={f.from} onChange={e => this.setF('from', e.target.value)} style={inp} title="From" />
        <input type="date" value={f.to} onChange={e => this.setF('to', e.target.value)} style={inp} title="To" />
      </>
    );
    return (
      <div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>{tabBtn('log', 'Activity log')}{tabBtn('usage', '⏱ Time on app')}{tabBtn('writes', 'Raw saves')}</div>
        {this.state.err ? <div style={{ ...card, color: C.red }}>{this.state.err}{/relation .* does not exist/.test(this.state.err) ? ' — run supabase/009_staff_audit.sql and 020_app_usage.sql first.' : ''}</div> : null}

        {tab === 'log' ? (
          <div style={card}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <select value={f.actor} onChange={e => this.setF('actor', e.target.value)} style={inp}><option value="">Everyone</option>{actors.map(a => <option key={a}>{a}</option>)}</select>
              <select value={f.action} onChange={e => this.setF('action', e.target.value)} style={inp}><option value="">All actions</option>{Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              {dateRange}
              <input placeholder="Search (name, voucher…)" value={f.q} onChange={e => this.setState({ f: { ...f, q: e.target.value } })} onKeyDown={e => { if (e.key === 'Enter') this.load(); }} style={{ ...inp, flex: 1, minWidth: 160 }} />
            </div>
            {!entries ? 'Loading…' : !entries.length ? <div style={{ color: C.mut }}>No activity yet.</div> : entries.map(e => (
              <div key={e.id} style={{ borderTop: '1px solid ' + C.line, padding: '9px 0', display: 'flex', gap: 10 }}>
                <div style={{ width: 92, flexShrink: 0, fontSize: 12, color: C.mut }}>{new Date(e.at).toLocaleDateString()}<br />{new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14 }}>{e.summary}</div>
                  <div style={{ fontSize: 12, color: C.mut }}>{ACTIONS[e.action] || e.action} · <b style={{ color: e.role === 'owner' ? C.green : C.amber }}>{e.actor}</b> ({ROLE[e.role] || e.role})</div>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {tab === 'usage' ? (
          <div style={card}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <select value={f.actor} onChange={e => this.setF('actor', e.target.value)} style={inp}><option value="">Everyone</option>{actors.map(a => <option key={a}>{a}</option>)}</select>
              {dateRange}
            </div>
            <div style={{ fontSize: 13, color: C.mut, marginBottom: 8 }}>Active time with the app open and in front — a minute is counted only while someone is actually using it.</div>
            {!usage ? 'Loading…' : !usage.length ? <div style={{ color: C.mut }}>No usage recorded yet.</div> : (() => {
              const byDay = {};
              usage.forEach(u => { (byDay[u.day] = byDay[u.day] || []).push(u); });
              return Object.keys(byDay).sort().reverse().map(day => {
                const rows = byDay[day].slice().sort((a, b) => b.seconds - a.seconds);
                const total = rows.reduce((t, r) => t + (r.seconds || 0), 0);
                return (
                  <div key={day} style={{ borderTop: '1px solid ' + C.line, padding: '10px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 13, marginBottom: 6 }}>
                      <span>{new Date(day + 'T00:00:00+05:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                      <span style={{ color: C.green }}>{fmtDur(total)}</span>
                    </div>
                    {rows.map(r => (
                      <div key={r.actor} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '3px 0 3px 8px', color: C.ink }}>
                        <span><b style={{ color: r.role === 'owner' ? C.green : C.amber }}>{r.actor}</b> <span style={{ color: C.mut }}>({ROLE[r.role] || r.role})</span></span>
                        <span style={{ color: C.mut }}>
                          {new Date(r.first_seen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}–{new Date(r.last_seen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          <b style={{ color: C.ink, marginLeft: 10 }}>{fmtDur(r.seconds)}</b>
                        </span>
                      </div>
                    ))}
                  </div>
                );
              });
            })()}
          </div>
        ) : null}

        {tab === 'writes' ? (
          <div style={card}>
            <div style={{ fontSize: 13, color: C.mut, marginBottom: 8 }}>Every save to the shop data, recorded by the database itself (can't be skipped by the app). Use it to cross-check the activity log.</div>
            {writes.map((w, i) => <div key={i} style={{ borderTop: '1px solid ' + C.line, padding: '6px 0', fontSize: 13 }}>{new Date(w.at).toLocaleString()} — <b>{w.by}</b></div>)}
          </div>
        ) : null}
      </div>
    );
  }
}

export default function AuditPage() {
  React.useEffect(() => { window.location.replace('/?r=audit'); }, []);
  return null;
}
