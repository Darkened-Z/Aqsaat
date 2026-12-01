import React from 'react';
import { C } from '../lib/ui/AuthGate';
import { MODULES, MODULE_GROUPS, ROLES, ROLE_DEFAULTS } from '../lib/modules';

const ACTIONS = { create: '➕ Added', delete: '🗑 Deleted', restore: '↩ Restored', edit: '✏️ Edited', pay: '💰 Paid', unpay: '⚠️ Undo pay', 'edit-payment': '✏️ Payment edit', settings: '⚙️ Settings', collect: '🛵 Collected' };
const ROLE = { owner: 'Owner', partner: 'Partner', salesman: 'Salesman', agent: 'Recovery agent', system: 'System' };
const newForm = () => ({ name: '', username: '', password: '', pin: '', role: 'partner', modules: ROLE_DEFAULTS.partner });
const digits = (v) => String(v || '').replace(/\D/g, '').slice(0, 6);

// Role cards + module tick tiles. Picking a role resets the ticks to that role's defaults.
function AccessEditor({ role, modules, onChange }) {
  const on = new Set(modules);
  const set = (next) => onChange({ role, modules: MODULES.map(m => m.key).filter(k => next.has(k)) });
  const toggle = (k) => { const n = new Set(on); n.has(k) ? n.delete(k) : n.add(k); set(n); };
  const group = (g, val) => { const n = new Set(on); MODULES.filter(m => m.group === g).forEach(m => val ? n.add(m.key) : n.delete(m.key)); set(n); };
  const tile = { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 12, cursor: 'pointer', fontSize: 13.5, fontWeight: 600, userSelect: 'none', transition: 'background .12s, border-color .12s' };
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 700, color: C.mut, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>Role</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 8, marginBottom: 16 }}>
        {Object.entries(ROLES).map(([k, r]) => {
          const sel = role === k;
          return (
            <div key={k} onClick={() => onChange({ role: k, modules: ROLE_DEFAULTS[k] })} style={{ padding: 12, borderRadius: 14, cursor: 'pointer', border: '2px solid ' + (sel ? C.green : C.line), background: sel ? '#eef7f1' : '#fff' }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: sel ? C.green : C.ink }}>{r.icon} {r.label} {sel ? '✓' : ''}</div>
              <div style={{ fontSize: 12, color: C.mut, marginTop: 4, lineHeight: 1.4 }}>{r.blurb}</div>
            </div>
          );
        })}
      </div>
      {role === 'agent' ? (
        <div style={{ fontSize: 13, color: C.mut, background: C.soft, padding: 12, borderRadius: 12 }}>Recovery agents only get the 🛵 Recovery field app. Nothing to tick.</div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.mut, textTransform: 'uppercase', letterSpacing: '.05em' }}>What they can open</div>
            <div style={{ fontSize: 12, color: C.green, fontWeight: 700 }}>{on.size} of {MODULES.length}</div>
            <span style={{ flex: 1 }} />
            <button onClick={() => set(new Set(MODULES.map(m => m.key)))} style={{ border: 'none', background: 'none', color: C.green, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>Tick all</button>
            <button onClick={() => set(new Set())} style={{ border: 'none', background: 'none', color: C.mut, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>Clear</button>
          </div>
          {MODULE_GROUPS.map(g => {
            const items = MODULES.filter(m => m.group === g);
            const all = items.every(m => on.has(m.key));
            return (
              <div key={g} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>{g}</div>
                  <button onClick={() => group(g, !all)} style={{ border: '1px solid ' + C.line, background: '#fff', borderRadius: 999, padding: '2px 10px', fontSize: 11.5, fontWeight: 700, color: all ? C.mut : C.green, cursor: 'pointer' }}>{all ? 'Untick group' : 'Tick group'}</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 6 }}>
                  {items.map(m => {
                    const t = on.has(m.key);
                    return (
                      <div key={m.key} role="checkbox" aria-checked={t} tabIndex={0} onClick={() => toggle(m.key)} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(m.key); } }}
                        style={{ ...tile, border: '1.5px solid ' + (t ? C.green : C.line), background: t ? '#eef7f1' : '#fff', color: t ? C.ink : C.mut }}>
                        <span style={{ width: 20, height: 20, borderRadius: 6, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 900, color: '#fff', background: t ? C.green : '#fff', border: '1.5px solid ' + (t ? C.green : '#cfcab9') }}>{t ? '✓' : ''}</span>
                        <span>{m.icon}</span>
                        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

export class Audit extends React.Component {
  state = { tab: 'log', entries: null, writes: [], staff: null, f: { actor: '', action: '', q: '', from: '' }, err: '', form: newForm(), busy: false, msg: '', editing: null };

  componentDidMount() { this.load(); if (this.props.owner !== false) this.loadStaff(); }

  load = async () => {
    const { actor, action, q, from } = this.state.f;
    const qs = new URLSearchParams({ ...(actor && { actor }), ...(action && { action }), ...(q && { q }), ...(from && { from: from + 'T00:00:00+05:00' }) });
    try { const j = await this.props.api('/api/audit?' + qs); this.setState({ entries: j.entries, writes: j.writes, err: '' }); }
    catch (e) { this.setState({ err: e.message, entries: [] }); }
  };
  loadStaff = async () => { try { this.setState({ staff: (await this.props.api('/api/staff')).staff }); } catch (e) { this.setState({ staff: [] }); } };

  setF = (k, v) => this.setState(s => ({ f: { ...s.f, [k]: v } }), this.load);

  staffAct = async (body, confirmMsg) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    this.setState({ busy: true, msg: '' });
    try {
      await this.props.api('/api/staff', { method: 'POST', body });
      if (body.action === 'create') this.setState({ form: newForm() });
      if (body.action === 'access') this.setState({ editing: null });
      if (body.action === 'pin' || body.action === 'username' || body.action === 'password') this.setState({ login: null });
      this.setState({ msg: 'Done' });
      this.loadStaff(); this.load();
    } catch (e) { this.setState({ msg: e.message }); }
    this.setState({ busy: false });
  };

  saveLogin = async (s, l) => {
    if (l.pin && !/^\d{4,6}$/.test(l.pin)) { this.setState({ msg: 'PIN: 4 to 6 digits' }); return; }
    this.setState({ busy: true, msg: '' });
    try {
      const post = (body) => this.props.api('/api/staff', { method: 'POST', body: { userId: s.user_id, ...body } });
      if (l.username.trim().toLowerCase() !== s.username) await post({ action: 'username', username: l.username });
      if (l.password) await post({ action: 'password', password: l.password });
      if (l.pin) await post({ action: 'pin', pin: l.pin });
      else if (l.removePin) await post({ action: 'pin', pin: '' });
      this.setState({ login: null, msg: 'Done' });
      this.loadStaff(); this.load();
    } catch (e) { this.setState({ msg: e.message }); }
    this.setState({ busy: false });
  };

  render() {
    const { tab, entries, writes, staff, f, form } = this.state;
    const card = { background: '#fff', border: '1px solid ' + C.line, borderRadius: 16, padding: 16, marginBottom: 14 };
    const inp = { padding: 10, borderRadius: 10, border: '1px solid ' + C.line, boxSizing: 'border-box' };
    const tabBtn = (k, t) => <button onClick={() => this.setState({ tab: k })} style={{ padding: '8px 14px', borderRadius: 999, border: 'none', fontWeight: 700, cursor: 'pointer', background: tab === k ? C.green : '#fff', color: tab === k ? '#fff' : C.ink }}>{t}</button>;
    const actors = Array.from(new Set((entries || []).map(e => e.actor)));
    return (
      <div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>{tabBtn('log', 'Activity log')}{this.props.owner !== false ? tabBtn('staff', 'Logins & access') : null}{tabBtn('writes', 'Raw saves')}</div>
        {this.state.err ? <div style={{ ...card, color: C.red }}>{this.state.err}{/relation .* does not exist/.test(this.state.err) ? ' — run supabase/009_staff_audit.sql first.' : ''}</div> : null}

        {tab === 'log' ? (
          <div style={card}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <select value={f.actor} onChange={e => this.setF('actor', e.target.value)} style={inp}><option value="">Everyone</option>{actors.map(a => <option key={a}>{a}</option>)}</select>
              <select value={f.action} onChange={e => this.setF('action', e.target.value)} style={inp}><option value="">All actions</option>{Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              <input type="date" value={f.from} onChange={e => this.setF('from', e.target.value)} style={inp} />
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

        {tab === 'staff' && this.props.owner !== false ? (
          <>
            <div style={card}>
              <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 2 }}>Add a login</div>
              <div style={{ fontSize: 13, color: C.mut, marginBottom: 12 }}>Give a partner or staff member their own username, then tick exactly what they can open.</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 8, marginBottom: 14 }}>
                <input placeholder="Full name" value={form.name} onChange={e => this.setState({ form: { ...form, name: e.target.value } })} style={inp} />
                <input placeholder="Username" autoCapitalize="none" value={form.username} onChange={e => this.setState({ form: { ...form, username: e.target.value } })} style={inp} />
                <input placeholder="Password" value={form.password} onChange={e => this.setState({ form: { ...form, password: e.target.value } })} style={inp} />
                <input placeholder="PIN (4–6 digits, optional)" inputMode="numeric" value={form.pin} onChange={e => this.setState({ form: { ...form, pin: digits(e.target.value) } })} style={inp} />
              </div>
              <div style={{ fontSize: 12, color: C.mut, marginTop: -6, marginBottom: 14 }}>🔢 With a PIN, the app asks for it every time it opens, reloads, or sits idle 5 minutes, even if the browser remembered the password.</div>
              <AccessEditor role={form.role} modules={form.modules} onChange={a => this.setState({ form: { ...form, ...a } })} />
              <button disabled={this.state.busy} onClick={() => this.staffAct({ action: 'create', ...form })} style={{ marginTop: 6, padding: '12px 20px', borderRadius: 12, background: C.green, color: '#fff', border: 'none', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>Create login</button>
              {this.state.msg ? <div style={{ marginTop: 8, fontSize: 13, color: this.state.msg === 'Done' ? C.green : C.red }}>{this.state.msg}</div> : null}
            </div>
            <div style={card}>
              <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>Logins</div>
              {!staff ? 'Loading…' : !staff.length ? <div style={{ color: C.mut }}>No staff logins yet.</div> : staff.map(s => {
                const ed = this.state.editing && this.state.editing.userId === s.user_id ? this.state.editing : null;
                const lg = this.state.login && this.state.login.userId === s.user_id ? this.state.login : null;
                const setLg = (k, v) => this.setState({ login: { ...lg, [k]: v } });
                const shown = MODULES.filter(m => s.modules.includes(m.key));
                return (
                  <div key={s.user_id} style={{ borderTop: '1px solid ' + C.line, padding: '12px 0', opacity: s.active ? 1 : 0.55 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: 160 }}>
                        <b>{s.name}</b> <span style={{ color: C.mut }}>@{s.username}</span>
                        <div style={{ fontSize: 12, marginTop: 2 }}><span style={{ fontWeight: 700, color: C.green }}>{(ROLES[s.role] || {}).icon} {ROLE[s.role]}</span><span style={{ color: C.mut }}>{s.role === 'agent' ? '' : ` · ${s.modules.length} of ${MODULES.length} modules`}{s.active ? '' : ' · disabled'}</span>{' '}<span style={{ fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 999, background: s.hasPin ? C.soft : '#fdf3e1', color: s.hasPin ? C.green : C.amber }}>{s.hasPin ? '🔢 PIN on' : 'No PIN'}</span></div>
                      </div>
                      <button onClick={() => this.setState({ editing: ed ? null : { userId: s.user_id, role: s.role, modules: s.modules } })} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid ' + (ed ? C.green : C.line), background: ed ? '#eef7f1' : '#fff', color: ed ? C.green : C.ink, fontWeight: 700, cursor: 'pointer' }}>{ed ? 'Close' : '🔑 Access'}</button>
                      <button onClick={() => this.setState({ login: lg ? null : { userId: s.user_id, username: s.username, password: '', pin: '', removePin: false } })} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid ' + (lg ? C.green : C.line), background: lg ? '#eef7f1' : '#fff', color: lg ? C.green : C.ink, fontWeight: 700, cursor: 'pointer' }}>{lg ? 'Close' : '✏️ Login'}</button>
                      <button onClick={() => this.staffAct({ action: s.active ? 'disable' : 'enable', userId: s.user_id }, s.active ? `Disable ${s.name}? They are signed out and can't log in.` : null)} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: s.active ? '#fdecea' : C.soft, color: s.active ? C.red : C.green, fontWeight: 700, cursor: 'pointer' }}>{s.active ? 'Disable' : 'Enable'}</button>
                    </div>
                    {lg ? (
                      <div style={{ marginTop: 12, padding: 14, borderRadius: 14, background: '#fbfaf5', border: '1px solid ' + C.line }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
                          <label style={{ fontSize: 12, fontWeight: 700, color: C.mut }}>Username<input autoCapitalize="none" value={lg.username} onChange={e => setLg('username', e.target.value)} style={{ ...inp, width: '100%', marginTop: 4, fontWeight: 400, color: C.ink }} /></label>
                          <label style={{ fontSize: 12, fontWeight: 700, color: C.mut }}>New password<input placeholder="Leave blank to keep" value={lg.password} onChange={e => setLg('password', e.target.value)} style={{ ...inp, width: '100%', marginTop: 4, fontWeight: 400, color: C.ink }} /></label>
                          <label style={{ fontSize: 12, fontWeight: 700, color: C.mut }}>{s.hasPin ? 'New PIN' : 'Set a PIN'}<input placeholder={s.hasPin ? 'Leave blank to keep' : '4–6 digits'} inputMode="numeric" value={lg.pin} onChange={e => this.setState({ login: { ...lg, pin: digits(e.target.value), removePin: false } })} style={{ ...inp, width: '100%', marginTop: 4, fontWeight: 400, color: C.ink }} /></label>
                        </div>
                        {s.hasPin ? <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, marginTop: 10, cursor: 'pointer' }}><input type="checkbox" checked={lg.removePin} onChange={e => this.setState({ login: { ...lg, removePin: e.target.checked, pin: '' } })} />Remove PIN (no PIN screen for this login)</label> : null}
                        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                          <button disabled={this.state.busy} onClick={() => this.saveLogin(s, lg)} style={{ padding: '10px 18px', borderRadius: 10, background: C.green, color: '#fff', border: 'none', fontWeight: 800, cursor: 'pointer' }}>Save</button>
                          <button onClick={() => this.setState({ login: null })} style={{ padding: '10px 14px', borderRadius: 10, background: '#fff', border: '1px solid ' + C.line, fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                        </div>
                        <div style={{ fontSize: 12, color: C.mut, marginTop: 8 }}>A new username or password takes effect at their next sign-in; a new PIN at their next unlock.</div>
                      </div>
                    ) : null}
                    {!ed && s.role !== 'agent' ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                        {shown.length ? shown.map(m => <span key={m.key} style={{ fontSize: 11.5, padding: '2px 8px', borderRadius: 999, background: C.soft, color: C.ink }}>{m.icon} {m.label}</span>) : <span style={{ fontSize: 12, color: C.red }}>No modules ticked — they'll see an empty app</span>}
                      </div>
                    ) : null}
                    {ed ? (
                      <div style={{ marginTop: 12, padding: 14, borderRadius: 14, background: '#fbfaf5', border: '1px solid ' + C.line }}>
                        <AccessEditor role={ed.role} modules={ed.modules} onChange={a => this.setState({ editing: { ...ed, ...a } })} />
                        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                          <button disabled={this.state.busy} onClick={() => this.staffAct({ action: 'access', userId: s.user_id, role: ed.role, modules: ed.modules })} style={{ padding: '10px 18px', borderRadius: 10, background: C.green, color: '#fff', border: 'none', fontWeight: 800, cursor: 'pointer' }}>Save access</button>
                          <button onClick={() => this.setState({ editing: null })} style={{ padding: '10px 14px', borderRadius: 10, background: '#fff', border: '1px solid ' + C.line, fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                        </div>
                        <div style={{ fontSize: 12, color: C.mut, marginTop: 8 }}>Takes effect the next time they open or reload the app.</div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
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
