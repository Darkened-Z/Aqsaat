import React from 'react';
import { C } from '../lib/ui/AuthGate';
import { supabase, SHOP_ID } from '../lib/supabase';
import { buildQueue } from '../lib/waAutomation';

const KINDS = { receipt: 'Receipt', due3: 'Due in 3 days', due0: 'Due today', late3: '3 days late', monthly: 'Monthly statement', owner: 'Owner summary', udhar: 'Udhar reminder', manual: 'Sent by hand' };
const STATES = { queued: 'Waiting', sending: 'Sending', sent: 'Sent, not on the phone yet', delivered: 'Delivered', failed: 'Failed', unknown: 'Not confirmed', expired: 'Too old, skipped', cancelled: 'Cancelled' };
// What Meta's official API would charge: its Pakistan utility rate from 2026-10-01, a
// 280 rupee dollar, then 0.5% income tax, 4% bank fee with 16% tax on it, 16% Punjab tax.
const API_RS = 0.015 * 280;
const API_TAX = 1 + 0.005 + 0.04 * 1.16 + 0.16;
const rs = n => 'Rs ' + Math.round(n).toLocaleString('en-US');
const monthName = ym => new Date(ym + '-01T00:00:00Z').toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const ago = iso => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };

export class Automation extends React.Component {
  state = { cfg: null, saving: false, msg: '', bot: null, log: [], usage: null, code: '', copied: false, preview: null, open: null };

  componentDidMount() {
    this.load(); this.checkBot();
    this.timer = setInterval(() => { if (document.visibilityState === 'visible') this.checkBot(); }, 5000);
  }
  componentWillUnmount() { clearInterval(this.timer); }

  checkBot = async () => {
    try {
      const bot = await this.props.api('/api/whatsapp-status');
      this.setState({ bot });
      this.tick = (this.tick || 0) + 1;
      if (this.tick % 60 === 1) this.setState({ usage: await this.props.api('/api/whatsapp-status', { method: 'POST', body: { action: 'usage' } }) });
      if (bot.setUp && this.tick % 6 === 1) this.setState({ log: (await this.props.api('/api/whatsapp-status', { method: 'POST', body: { action: 'log' } })).messages });
    } catch (e) { this.setState({ bot: { status: 'error', message: e.message } }); }
  };

  newCode = async () => {
    if (this.state.bot && this.state.bot.setUp && !window.confirm('A new code stops the PC that is set up now until the setup is run on it again. Make a new code?')) return;
    try { this.setState({ code: (await this.props.api('/api/whatsapp-status', { method: 'POST', body: { action: 'new-token' } })).token, copied: false }); } catch (e) { this.setState({ msg: e.message }); }
  };
  copyCode = async () => { try { await navigator.clipboard.writeText(this.state.code); this.setState({ copied: true }); } catch (e) { window.prompt('Copy this code', this.state.code); } };

  load = async () => {
    try {
      const { config } = await this.props.api('/api/automation');
      this.setState({ cfg: config });
      this.preview(config);
    } catch (e) { this.setState({ msg: e.message }); }
  };

  // What a run would send today, ignoring what already went out.
  preview = async (cfg) => {
    const { data } = await supabase.from('shops').select('data').eq('id', SHOP_ID).maybeSingle();
    const shop = (data && data.data) || {};
    const { messages, pending } = buildQueue({ ...shop, settings: { ...(shop.settings || {}), waAuto: { ...cfg, enabled: true, maxPerRun: 500 } } }, { baseline: true, sent: {} }, Date.now(), { anyHour: true });
    this.setState({ preview: { messages, pending } });
  };

  set = (k, v) => this.setState(s => ({ cfg: { ...s.cfg, [k]: v }, msg: '' }));

  save = async () => {
    this.setState({ saving: true, msg: '' });
    try {
      const { config } = await this.props.api('/api/automation', { method: 'POST', body: this.state.cfg });
      this.setState({ cfg: config, msg: 'Saved.' });
      this.preview(config);
    } catch (e) { this.setState({ msg: e.message }); }
    this.setState({ saving: false });
  };

  render() {
    const { cfg, bot, preview, usage } = this.state;
    if (!cfg) return <div style={{ color: C.mut }}>{this.state.msg || 'Loading…'}</div>;
    const card = { background: '#fff', border: '1px solid ' + C.line, borderRadius: 16, padding: 16, marginBottom: 14 };
    const row = { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid ' + C.line };
    const toggle = (k, label, ur) => (
      <label style={row}><input type="checkbox" checked={!!cfg[k]} onChange={e => this.set(k, e.target.checked)} style={{ width: 20, height: 20 }} />
        <span style={{ flex: 1, fontWeight: 600 }}>{label}<span style={{ display: 'block', fontSize: 13, color: C.mut, fontWeight: 400, direction: 'rtl', textAlign: 'left' }}>{ur}</span></span></label>
    );
    const counts = {};
    (preview ? preview.messages : []).forEach(m => { counts[m.kind] = (counts[m.kind] || 0) + 1; });
    const st = bot && bot.status;
    const [botLine, botColor] = !bot ? ['Checking…', C.mut]
      : st === 'error' ? [bot.message, C.red]
      : st === 'ready' ? ['WhatsApp is connected on the shop PC' + (bot.info && bot.info.number ? ', sending from +' + bot.info.number : '') + '.' + (cfg.enabled ? '' : ' Automatic messages are off, so only the Auto buttons send.'), C.green]
      : st === 'qr' ? ['Scan the QR code below with the shop phone.', C.amber]
      : st === 'starting' ? ['The shop PC is starting WhatsApp…', C.amber]
      : st === 'offline' ? [`The shop PC is off or has no internet, so nothing is being sent. Last seen ${ago(bot.seenAt)}.`, C.red]
      : ['Nothing is being sent. The shop PC is not set up yet.', C.red];
    return (
      <div>
        <div style={card}>
          <label style={{ ...row, borderBottom: 'none' }}>
            <input type="checkbox" checked={!!cfg.enabled} onChange={e => this.set('enabled', e.target.checked)} style={{ width: 22, height: 22 }} />
            <span style={{ flex: 1, fontSize: 17, fontWeight: 800 }}>Automatic WhatsApp messages {cfg.enabled ? 'ON' : 'OFF'}</span>
          </label>
          <div style={{ fontSize: 13, color: botColor, fontWeight: 700 }}>{botLine}</div>
        </div>
        <div style={card}>
          {toggle('reminders', 'Due reminders, on the day and 3 days late', 'قسط کی یاد دہانی')}
          {toggle('early', 'Early reminders, 3 days before the due date (needs Due reminders on)', 'تاریخ سے پہلے یاد دہانی')}
          {toggle('receipts', 'Receipt when an installment is marked paid', 'ادائیگی کی رسید')}
          {toggle('monthly', 'Monthly statement on the 1st to every active customer', 'ماہانہ حساب')}
          {toggle('udhar', 'Udhar reminders every Monday, to people with a reminder date or a late entry', 'ادھار کی یاد دہانی')}
          {toggle('ownerSummary', 'Nightly summary to the owner', 'مالک کو روزانہ خلاصہ')}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingTop: 12 }}>
            <label style={{ flex: '1 1 200px' }}><div style={{ fontSize: 12, color: C.mut, fontWeight: 700 }}>Owner WhatsApp number</div>
              <input value={cfg.ownerPhone} onChange={e => this.set('ownerPhone', e.target.value)} placeholder="03xx xxxxxxx" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid ' + C.line, boxSizing: 'border-box' }} /></label>
            <label><div style={{ fontSize: 12, color: C.mut, fontWeight: 700 }}>Reminders from</div>
              <select value={cfg.reminderHour} onChange={e => this.set('reminderHour', +e.target.value)} style={{ padding: 10, borderRadius: 10 }}>{[8, 9, 10, 11, 12, 14, 16, 18].map(h => <option key={h} value={h}>{h}:00</option>)}</select></label>
            <label><div style={{ fontSize: 12, color: C.mut, fontWeight: 700 }}>Summary at</div>
              <select value={cfg.summaryHour} onChange={e => this.set('summaryHour', +e.target.value)} style={{ padding: 10, borderRadius: 10 }}>{[18, 19, 20, 21, 22, 23].map(h => <option key={h} value={h}>{h}:00</option>)}</select></label>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <button onClick={this.save} disabled={this.state.saving} style={{ padding: '11px 18px', borderRadius: 10, background: C.green, color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer' }}>{this.state.saving ? 'Saving…' : 'Save'}</button>
            <span style={{ fontSize: 13, color: C.green, fontWeight: 600 }}>{this.state.msg}</span>
          </div>
        </div>
        <div style={card}>
          <div style={{ fontWeight: 800, marginBottom: 8 }}>Shop PC</div>
          {bot && bot.qr ? (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
              <img src={bot.qr} alt="WhatsApp QR code" width={220} height={220} style={{ border: '1px solid ' + C.line, borderRadius: 12 }} />
              <div style={{ fontSize: 14, lineHeight: 1.7, flex: '1 1 200px' }}>On the shop phone open WhatsApp, then Settings, Linked devices, Link a device, and scan this code.</div>
            </div>
          ) : null}
          <ol style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.8 }}>
            <li>On the shop PC, <a href="/bot/Aqsaat-WhatsApp-Setup.bat" download style={{ color: C.green, fontWeight: 700 }}>download the setup</a> and open it. If Windows warns, press More info, then Run anyway.</li>
            <li>{this.state.code
              ? <span>Paste this code in the black window: <code style={{ background: C.soft, padding: '2px 6px', borderRadius: 6, wordBreak: 'break-all' }}>{this.state.code}</code> <button onClick={this.copyCode} style={{ border: '1px solid ' + C.line, background: '#fff', borderRadius: 8, padding: '3px 10px', fontWeight: 700, cursor: 'pointer' }}>{this.state.copied ? 'Copied' : 'Copy'}</button></span>
              : <button onClick={this.newCode} style={{ border: '1px solid ' + C.line, background: '#fff', borderRadius: 8, padding: '3px 10px', fontWeight: 700, cursor: 'pointer' }}>Make a setup code</button>}</li>
            <li>Scan the QR code that shows here. After that it starts by itself whenever the PC is on.</li>
          </ol>
          <div style={{ fontSize: 12, color: C.mut, marginTop: 8 }}>The bot keeps the PC awake and updates itself. Messages stop only when the PC is shut down or its lid is closed.</div>
          {bot && bot.info ? (
            <details style={{ marginTop: 10, fontSize: 12, color: C.mut }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Bot version {bot.info.version || 'unknown'}, latest log</summary>
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11, background: C.bg, padding: 10, borderRadius: 10, margin: '6px 0 0' }}>{bot.info.log.join('\n')}</pre>
            </details>
          ) : null}
        </div>
        {usage ? (
          <div style={card}>
            <div style={{ fontWeight: 800 }}>Cost on Meta's official API (estimate)</div>
            <div style={{ fontSize: 12, color: C.mut, margin: '2px 0 12px' }}>Nobody has to pay this. The shop PC sends for free. This is what the same messages would cost on the paid API.</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              {[['This month', usage.months[0].count], ['Total so far', usage.total]].map(([label, n]) => (
                <div key={label} style={{ flex: '1 1 150px', background: C.soft, borderRadius: 12, padding: 12 }}>
                  <div style={{ fontSize: 12, color: C.mut, fontWeight: 700 }}>{label}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: C.green }}>{rs(n * API_RS * API_TAX)}</div>
                  <div style={{ fontSize: 12, color: C.mut }}>{n.toLocaleString('en-US')} {n === 1 ? 'message' : 'messages'}</div>
                </div>
              ))}
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr style={{ color: C.mut, fontSize: 12 }}>{['Month', 'Messages', 'Before tax', 'With taxes'].map((h, i) => <th key={h} style={{ textAlign: i ? 'right' : 'left', padding: '6px 0' }}>{h}</th>)}</tr></thead>
              <tbody>{usage.months.map(m => (
                <tr key={m.month} style={{ borderTop: '1px solid ' + C.line }}>
                  <td style={{ padding: '8px 0', fontWeight: 700 }}>{monthName(m.month)}</td>
                  {[m.count.toLocaleString('en-US'), rs(m.count * API_RS), rs(m.count * API_RS * API_TAX)].map((v, i) => <td key={i} style={{ textAlign: 'right', fontWeight: i === 2 ? 700 : 400 }}>{v}</td>)}
                </tr>
              ))}</tbody>
            </table>
            <div style={{ fontSize: 12, color: C.mut, marginTop: 8 }}>About Rs {API_RS.toFixed(2)} a message, or Rs {(API_RS * API_TAX).toFixed(2)} with bank fee and taxes, at Rs 280 per dollar. The taxes are a high estimate.</div>
          </div>
        ) : null}
        {this.state.log.length ? (
          <div style={card}>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>Latest messages</div>
            {this.state.log.map(m => (
              <div key={m.id} style={{ borderTop: '1px solid ' + C.line, padding: '7px 0', fontSize: 13, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <b>{KINDS[m.kind] || m.kind}</b><span>{m.phone}</span>
                <span style={{ marginLeft: 'auto', fontWeight: 700, color: m.status === 'delivered' ? C.green : m.status === 'sent' ? C.amber : ['failed', 'unknown'].includes(m.status) ? C.red : C.mut }}>{STATES[m.status] || m.status}</span>
                <span style={{ color: C.mut }}>{ago(m.done_at || m.created_at)}</span>
                {m.error ? <span style={{ flexBasis: '100%', color: C.mut }}>{m.error}</span> : null}
              </div>
            ))}
          </div>
        ) : null}
        <div style={card}>
          <div style={{ fontWeight: 800, marginBottom: 4 }}>Today's messages (preview)</div>
          <div style={{ fontSize: 12, color: C.mut, marginBottom: 10 }}>What today's messages would be with these settings. This is only a preview.</div>
          {!preview ? 'Loading…' : !preview.messages.length ? <div style={{ color: C.mut }}>Nothing due today.</div> : (
            <>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                {Object.entries(counts).map(([k, n]) => <span key={k} style={{ background: C.soft, color: C.green, borderRadius: 999, padding: '4px 10px', fontSize: 12, fontWeight: 700 }}>{KINDS[k]}: {n}</span>)}
              </div>
              {preview.messages.map(m => (
                <div key={m.key} onClick={() => this.setState({ open: this.state.open === m.key ? null : m.key })} style={{ borderTop: '1px solid ' + C.line, padding: '8px 0', cursor: 'pointer' }}>
                  <div style={{ fontSize: 13 }}><b>{KINDS[m.kind]}</b> → {m.phone}</div>
                  {this.state.open === m.key ? <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, background: '#f4fbf6', padding: 10, borderRadius: 10, marginTop: 6 }}>{m.text}</pre> : null}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    );
  }
}

export default function AutomationPage() {
  React.useEffect(() => { window.location.replace('/?r=automation'); }, []);
  return null;
}
