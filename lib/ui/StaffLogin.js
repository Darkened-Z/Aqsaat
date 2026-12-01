import React from 'react';
import { C } from './AuthGate';
import { MODULES, MODULE_GROUPS, ROLES, ROLE_DEFAULTS } from '../modules';

export const ROLE_LABEL = { owner: 'Owner', partner: 'Partner', salesman: 'Salesman', agent: 'Recovery agent', system: 'System' };
export const digits = (v) => String(v || '').replace(/\D/g, '').slice(0, 6);
export const newLogin = () => ({ username: '', password: '', pin: '', role: 'partner', modules: ROLE_DEFAULTS.partner });

const inp = { padding: 10, borderRadius: 10, border: '1px solid ' + C.line, boxSizing: 'border-box', width: '100%', fontSize: 14, background: '#fdfcf8' };
const lbl = { fontSize: 12, fontWeight: 700, color: C.mut, display: 'block' };
const btn = (on) => ({ padding: '6px 12px', borderRadius: 8, border: '1px solid ' + (on ? C.green : C.line), background: on ? '#eef7f1' : '#fff', color: on ? C.green : C.ink, fontWeight: 700, cursor: 'pointer', fontSize: 13 });
const panel = { marginTop: 12, padding: 14, borderRadius: 14, background: '#fbfaf5', border: '1px solid ' + C.line };
const save = { padding: '10px 18px', borderRadius: 10, background: C.green, color: '#fff', border: 'none', fontWeight: 800, cursor: 'pointer' };
const cancel = { padding: '10px 14px', borderRadius: 10, background: '#fff', border: '1px solid ' + C.line, fontWeight: 700, cursor: 'pointer' };

// Role cards + module tick tiles. Picking a role resets the ticks to that role's defaults.
export function AccessEditor({ role, modules, onChange }) {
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

// Username / password / PIN boxes + role and ticks, for a new login.
export function NewLoginFields({ value, onChange }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, marginBottom: 8 }}>
        <label style={lbl}>Username<input autoCapitalize="none" value={value.username} onChange={e => set('username', e.target.value)} style={{ ...inp, marginTop: 4 }} /></label>
        <label style={lbl}>Password<input value={value.password} onChange={e => set('password', e.target.value)} style={{ ...inp, marginTop: 4 }} /></label>
        <label style={lbl}>PIN (optional)<input placeholder="4–6 digits" inputMode="numeric" value={value.pin} onChange={e => set('pin', digits(e.target.value))} style={{ ...inp, marginTop: 4 }} /></label>
      </div>
      <div style={{ fontSize: 12, color: C.mut, marginBottom: 14 }}>🔢 With a PIN, the app asks for it every time it opens, reloads, or sits idle 5 minutes, even if the browser remembered the password.</div>
      <AccessEditor role={value.role} modules={value.modules} onChange={a => onChange({ ...value, ...a })} />
    </div>
  );
}

// Same boxes for an existing login: blank password / PIN keeps the current one.
export function EditLoginFields({ value, hasPin, onChange }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, marginBottom: 8 }}>
        <label style={lbl}>Username<input autoCapitalize="none" value={value.username} onChange={e => set('username', e.target.value)} style={{ ...inp, marginTop: 4 }} /></label>
        <label style={lbl}>New password<input placeholder="Blank = keep" value={value.password} onChange={e => set('password', e.target.value)} style={{ ...inp, marginTop: 4 }} /></label>
        <label style={lbl}>{hasPin ? 'New PIN' : 'Set a PIN'}<input placeholder={hasPin ? 'Blank = keep' : '4–6 digits'} inputMode="numeric" value={value.pin} onChange={e => onChange({ ...value, pin: digits(e.target.value), removePin: false })} style={{ ...inp, marginTop: 4 }} /></label>
      </div>
      {hasPin ? <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, marginBottom: 12, cursor: 'pointer' }}><input type="checkbox" checked={!!value.removePin} onChange={e => onChange({ ...value, removePin: e.target.checked, pin: '' })} />Remove PIN (no PIN screen for this login)</label> : null}
      <AccessEditor role={value.role} modules={value.modules} onChange={a => onChange({ ...value, ...a })} />
    </div>
  );
}

const copyText = async (t) => {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
  const ok = document.execCommand('copy'); ta.remove(); return ok;
};

// The login link for one person, ready to copy or send on WhatsApp / SMS / any app.
export class SendLink extends React.Component {
  state = { password: '', copied: '' };

  link = () => window.location.origin + (this.props.login.role === 'agent' ? '/recovery' : '/') + '?u=' + encodeURIComponent(this.props.login.username);

  message = () => {
    const { login, name } = this.props;
    const lines = [
      `Assalam o Alaikum ${name || ''},`.replace(' ,', ','),
      'Aqsaat app ka aap ka login:',
      '',
      '🔗 ' + this.link(),
      '👤 Username: ' + login.username,
      '🔑 Password: ' + (this.state.password || 'shop owner se lein'),
    ];
    if (login.hasPin) lines.push('🔢 PIN: shop owner se lein');
    lines.push('', 'Link khol kar login karein, phir browser menu se "Add to Home screen" kar lein.');
    return lines.join('\n');
  };

  copy = async (what) => { if (await copyText(what === 'link' ? this.link() : this.message())) { this.setState({ copied: what }); setTimeout(() => this.setState({ copied: '' }), 2000); } };

  render() {
    const { phone } = this.props;
    const msg = this.message();
    const enc = encodeURIComponent(msg);
    const big = (bg, fg) => ({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 14px', borderRadius: 10, border: 'none', background: bg, color: fg, fontWeight: 800, fontSize: 13, cursor: 'pointer', textDecoration: 'none', flex: '1 1 130px' });
    const canShare = typeof navigator !== 'undefined' && !!navigator.share;
    return (
      <div style={panel}>
        <label style={lbl}>Password to include (optional)<input placeholder="Leave blank: they ask you" value={this.state.password} onChange={e => this.setState({ password: e.target.value })} style={{ ...inp, marginTop: 4 }} /></label>
        <div style={{ fontSize: 11.5, color: C.mut, margin: '4px 0 10px' }}>Passwords aren't kept anywhere you can read back, so type it here if you want it in the message. It isn't saved.</div>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'inherit', fontSize: 13, background: '#fff', border: '1px solid ' + C.line, borderRadius: 10, padding: 12, margin: '0 0 12px' }}>{msg}</pre>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button onClick={() => this.copy('link')} style={big(C.soft, C.green)}>{this.state.copied === 'link' ? '✓ Copied' : '🔗 Copy link'}</button>
          <button onClick={() => this.copy('msg')} style={big(C.soft, C.green)}>{this.state.copied === 'msg' ? '✓ Copied' : '📋 Copy message'}</button>
          <a href={'https://wa.me/' + (phone || '') + '?text=' + enc} target="_blank" rel="noreferrer" style={big('#25D366', '#fff')}>💬 WhatsApp{phone ? '' : ' (pick chat)'}</a>
          <a href={'sms:' + (phone ? '+' + phone : '') + '?body=' + enc} style={big('#eef2ff', '#3730a3')}>✉️ SMS</a>
          {canShare ? <button onClick={() => navigator.share({ title: 'Aqsaat login', text: msg }).catch(() => {})} style={big('#f4f1e6', C.ink)}>📤 More apps</button> : null}
        </div>
        {!phone ? <div style={{ fontSize: 11.5, color: C.amber, marginTop: 8 }}>No phone number saved for them: add one in ✎ Edit to open their WhatsApp chat directly.</div> : null}
      </div>
    );
  }
}

// One person's login, on their staff page: give one, or change username / password / PIN / access, or disable.
export class LoginCard extends React.Component {
  state = { mode: null, form: newLogin(), busy: false, msg: '' };

  post = (body) => this.props.api('/api/staff', { method: 'POST', body });

  run = async (fn, okMode = null) => {
    this.setState({ busy: true, msg: '' });
    try { await fn(); this.setState({ mode: okMode, msg: 'Saved' }); this.props.onChanged(); }
    catch (e) { this.setState({ msg: e.message }); }
    this.setState({ busy: false });
  };

  create = () => {
    const f = this.state.form;
    if (f.pin && !/^\d{4,6}$/.test(f.pin)) { this.setState({ msg: 'PIN: 4 to 6 digits' }); return; }
    this.run(() => this.post({ action: 'create', name: this.props.name, staffId: this.props.staffId, ...f }));
  };

  saveLogin = () => {
    const s = this.props.login, f = this.state.form;
    if (f.pin && !/^\d{4,6}$/.test(f.pin)) { this.setState({ msg: 'PIN: 4 to 6 digits' }); return; }
    this.run(async () => {
      const p = (b) => this.post({ userId: s.user_id, ...b });
      if (f.username.trim().toLowerCase() !== s.username) await p({ action: 'username', username: f.username });
      if (f.password) await p({ action: 'password', password: f.password });
      if (f.pin) await p({ action: 'pin', pin: f.pin });
      else if (f.removePin) await p({ action: 'pin', pin: '' });
    });
  };

  render() {
    const s = this.props.login;
    const { mode, form, busy, msg } = this.state;
    const setForm = (f) => this.setState({ form: f });
    const msgEl = msg ? <div style={{ marginTop: 8, fontSize: 13, color: msg === 'Saved' ? C.green : C.red }}>{msg}</div> : null;
    const card = { background: '#fff', border: '1px solid ' + C.line, borderRadius: 16, padding: 16, marginBottom: 14 };
    const head = <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4 }}>🔑 Login & access</div>;

    if (!s) {
      return (
        <div style={card}>
          {head}
          {mode !== 'create' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 180, fontSize: 13, color: C.mut }}>No login yet. Give them their own username to use the app, then tick what they can open.</div>
              <button onClick={() => this.setState({ mode: 'create', form: newLogin(), msg: '' })} style={btn(false)}>➕ Give a login</button>
            </div>
          ) : (
            <div style={panel}>
              <NewLoginFields value={form} onChange={setForm} />
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button disabled={busy} onClick={this.create} style={save}>Create login</button>
                <button onClick={() => this.setState({ mode: null })} style={cancel}>Cancel</button>
              </div>
            </div>
          )}
          {msgEl}
        </div>
      );
    }

    const shown = MODULES.filter(m => s.modules.includes(m.key));
    const toggle = (m, f) => this.setState({ mode: mode === m ? null : m, form: f || this.state.form, msg: '' });
    return (
      <div style={{ ...card, opacity: s.active ? 1 : 0.7 }}>
        {head}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <b>@{s.username}</b>
            <div style={{ fontSize: 12, marginTop: 2 }}>
              <span style={{ fontWeight: 700, color: C.green }}>{(ROLES[s.role] || {}).icon} {ROLE_LABEL[s.role]}</span>
              <span style={{ color: C.mut }}>{s.role === 'agent' ? '' : ` · ${s.modules.length} of ${MODULES.length} modules`}{s.active ? '' : ' · disabled'}</span>{' '}
              <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 999, background: s.hasPin ? C.soft : '#fdf3e1', color: s.hasPin ? C.green : C.amber }}>{s.hasPin ? '🔢 PIN on' : 'No PIN'}</span>
            </div>
          </div>
          <button onClick={() => toggle('send', null)} style={btn(mode === 'send')}>{mode === 'send' ? 'Close' : '📤 Send link'}</button>
          <button onClick={() => toggle('access', { role: s.role, modules: s.modules })} style={btn(mode === 'access')}>{mode === 'access' ? 'Close' : '🔑 Access'}</button>
          <button onClick={() => toggle('login', { username: s.username, password: '', pin: '', removePin: false })} style={btn(mode === 'login')}>{mode === 'login' ? 'Close' : '✏️ Login'}</button>
          <button disabled={busy} onClick={() => { if (!s.active || confirm(`Disable @${s.username}? They are signed out and can't log in.`)) this.run(() => this.post({ action: s.active ? 'disable' : 'enable', userId: s.user_id })); }} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: s.active ? '#fdecea' : C.soft, color: s.active ? C.red : C.green, fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>{s.active ? 'Disable' : 'Enable'}</button>
        </div>

        {mode !== 'access' && s.role !== 'agent' ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
            {shown.length ? shown.map(m => <span key={m.key} style={{ fontSize: 11.5, padding: '2px 8px', borderRadius: 999, background: C.soft, color: C.ink }}>{m.icon} {m.label}</span>) : <span style={{ fontSize: 12, color: C.red }}>No modules ticked — they'll see an empty app</span>}
          </div>
        ) : null}

        {mode === 'send' ? <SendLink login={s} name={this.props.name} phone={this.props.phone} /> : null}

        {mode === 'login' ? (
          <div style={panel}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 10 }}>
              <label style={lbl}>Username<input autoCapitalize="none" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} style={{ ...inp, marginTop: 4 }} /></label>
              <label style={lbl}>New password<input placeholder="Leave blank to keep" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={{ ...inp, marginTop: 4 }} /></label>
              <label style={lbl}>{s.hasPin ? 'New PIN' : 'Set a PIN'}<input placeholder={s.hasPin ? 'Leave blank to keep' : '4–6 digits'} inputMode="numeric" value={form.pin} onChange={e => setForm({ ...form, pin: digits(e.target.value), removePin: false })} style={{ ...inp, marginTop: 4 }} /></label>
            </div>
            {s.hasPin ? <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, marginTop: 10, cursor: 'pointer' }}><input type="checkbox" checked={!!form.removePin} onChange={e => setForm({ ...form, removePin: e.target.checked, pin: '' })} />Remove PIN (no PIN screen for this login)</label> : null}
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button disabled={busy} onClick={this.saveLogin} style={save}>Save</button>
              <button onClick={() => this.setState({ mode: null })} style={cancel}>Cancel</button>
            </div>
            <div style={{ fontSize: 12, color: C.mut, marginTop: 8 }}>A new username or password takes effect at their next sign-in; a new PIN at their next unlock.</div>
          </div>
        ) : null}

        {mode === 'access' ? (
          <div style={panel}>
            <AccessEditor role={form.role} modules={form.modules} onChange={a => setForm({ ...form, ...a })} />
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button disabled={busy} onClick={() => this.run(() => this.post({ action: 'access', userId: s.user_id, role: form.role, modules: form.modules }))} style={save}>Save access</button>
              <button onClick={() => this.setState({ mode: null })} style={cancel}>Cancel</button>
            </div>
            <div style={{ fontSize: 12, color: C.mut, marginTop: 8 }}>Takes effect the next time they open or reload the app.</div>
          </div>
        ) : null}
        {msgEl}
      </div>
    );
  }
}
