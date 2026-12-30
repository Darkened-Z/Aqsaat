import React from 'react';
import { icon } from './icons';
import { periodOf, periodKeys, isYear, openingFor, closingReport, changedSince, linesTotal, hasLines } from '../closing';
import { closingHtml, balanceRows } from '../slip';

const C = { green: '#0f6b4b', red: '#a4362b', ink: '#1a2b1f', mut: '#7a7663', line: '#ece8dc' };
const Ur = ({ children, size = 13 }) => <span className="ur" lang="ur" dir="rtl" style={{ fontSize: size, color: C.mut, fontWeight: 400 }}>{children}</span>;
const Card = ({ title, ur, right, children }) => (
  <section style={{ background: '#ffffff', border: '1px solid ' + C.line, borderRadius: 14, padding: 16, minWidth: 0 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', borderBottom: '1px solid #f2eee2', paddingBottom: 8, marginBottom: 6 }}>
      <h2 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>{title}</h2><Ur>{ur}</Ur><span style={{ marginLeft: 'auto', fontSize: 12, color: C.mut, fontWeight: 600 }}>{right}</span>
    </div>{children}
  </section>
);
const Row = ({ label, sub, value, color, strong }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, padding: '8px 0', borderBottom: '1px solid #f2eee2', fontWeight: strong ? 800 : 500 }}>
    <span style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>{label}{sub ? <span style={{ display: 'block', fontSize: 11.5, color: C.mut, fontWeight: 500 }}>{sub}</span> : null}</span>
    <span className="mono" style={{ fontSize: strong ? 16 : 14, fontWeight: 700, color: color || C.ink, whiteSpace: 'nowrap' }}>{value}</span>
  </div>
);
const btn = (bg, color, border) => ({ minHeight: 42, padding: '0 16px', borderRadius: 11, background: bg, color, border: border || 'none', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 7 });
const cell = { padding: '8px 6px', borderBottom: '1px solid #f2eee2', fontSize: 13, textAlign: 'right', whiteSpace: 'nowrap' };

export default class Closing extends React.Component {
  state = { kind: 'month', key: this.props.today.slice(0, 7), draft: null };

  pick = (key) => this.setState({ key, draft: null });
  // Yearly opens on the last year still to be closed, monthly on the running month.
  setKind = (kind) => {
    const { today, firstDay, closings } = this.props;
    const open = kind === 'year' && periodKeys(firstDay, today, 'year').filter(k => k < today.slice(0, 4) && !closings.some(c => c.key === k))[0];
    this.setState({ kind, draft: null, key: open || today.slice(0, kind === 'year' ? 4 : 7) });
  };

  // Balances are only known today. For a month long over they are left empty to be typed.
  startDraft = (key) => {
    const { today, lines, closings } = this.props;
    const p = periodOf(key);
    const dec = isYear(key) && closings.find(c => c.key === key + '-12' && hasLines(c.lines));
    const recent = p.to >= today || (new Date(today) - new Date(p.to)) / 86400000 <= 7;
    const src = dec ? dec.lines : lines.map(l => ({ id: l.id, label: l.label, group: l.group, amount: recent ? l.amount : null }));
    this.setState({ draft: { lines: src.map(l => ({ ...l })), note: '', recent: recent || !!dec } });
  };
  setLine = (i, patch) => this.setState(s => ({ draft: { ...s.draft, lines: s.draft.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) } }));

  save = (key) => {
    const { today, onSave, by } = this.props;
    const p = periodOf(key), d = this.state.draft;
    if (p.to > this.props.realToday && !confirm(p.label + ' is not over yet. Close it with the figures up to today?\n\nابھی ' + (isYear(key) ? 'سال' : 'مہینہ') + ' ختم نہیں ہوا۔ آج تک کے حساب پر بند کریں؟')) return;
    const lines = d.lines.filter(l => (l.label || '').trim());
    if (!hasLines(lines) && !confirm('No balances are written. Close without them?\n\nکوئی بیلنس نہیں لکھا۔ اس کے بغیر بند کریں؟')) return;
    onSave({ id: 'cl_' + key, key, closedAt: new Date().toISOString(), closedOn: this.props.realToday, by: by || '', lines, opening: openingFor(this.props.closings, key), note: d.note.trim(), figures: this.live(key) }, () => this.setState({ draft: null }));
  };

  live = (key, asOf) => closingReport(this.props.data, key, asOf || this.props.today, this.props.fn);

  // What to show for a period: its saved copy, or the figures as they stand now.
  view = (key) => {
    const { closings, lines, today } = this.props;
    const saved = closings.find(c => c.key === key);
    if (saved) return { ...saved, saved: true };
    const over = periodOf(key).to < today;
    const dec = isYear(key) && closings.find(c => c.key === key + '-12');
    return { key, saved: false, opening: openingFor(closings, key), figures: this.live(key), lines: dec ? dec.lines : over ? [] : lines.map(l => ({ id: l.id, label: l.label, group: l.group, amount: l.amount })) };
  };
  pdf = (key) => {
    const p = periodOf(key);
    this.props.onPdf(v => closingHtml({ ...v, ...this.view(key), period: p }), (p.kind === 'year' ? 'Yearly closing ' : 'Monthly closing ') + p.label);
  };

  render() {
    const { closings, today, firstDay, fmt, fmtDate, onReopen } = this.props;
    const { kind, key, draft } = this.state;
    const p = periodOf(key), v = this.view(key), f = v.figures;
    const num = n => fmt(n).replace('Rs ', '');
    const what = kind === 'year' ? 'year' : 'month';
    const changed = v.saved ? changedSince(f, this.live(key, f.until)) : [];
    const rows = balanceRows(v.opening, v.lines);
    const endTotal = linesTotal(v.lines), showEnd = hasLines(v.lines);
    const inp = { border: '1px solid #e3dfd0', borderRadius: 9, padding: '9px 10px', fontSize: 14, background: '#fdfcf8', color: C.ink, minWidth: 0, width: '100%' };

    return (
      <div className="screen" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div role="tablist" aria-label="Closing type" style={{ display: 'flex', background: '#f4f1e6', borderRadius: 11, padding: 4 }}>
            {[['month', 'Monthly', 'ماہانہ'], ['year', 'Yearly', 'سالانہ']].map(([k, l, u]) => (
              <button key={k} role="tab" aria-selected={kind === k} onClick={() => this.setKind(k)} style={{ minHeight: 40, padding: '0 16px', borderRadius: 8, fontWeight: 700, fontSize: 13.5, background: kind === k ? '#1a2b1f' : 'transparent', color: kind === k ? '#ffffff' : C.ink }}>{l} <span className="ur" style={{ fontSize: 12, fontWeight: 400 }}>{u}</span></button>
            ))}
          </div>
          <select aria-label={'Choose ' + what} value={key} onChange={e => this.pick(e.target.value)} style={{ ...inp, width: 'auto', minHeight: 48, fontWeight: 700 }}>
            {periodKeys(firstDay, today, kind).map(k => <option key={k} value={k}>{periodOf(k).label}{closings.some(c => c.key === k) ? ' (closed)' : ''}</option>)}
          </select>
          <span style={{ fontSize: 12, fontWeight: 800, padding: '5px 12px', borderRadius: 20, background: v.saved ? '#eaf5ee' : '#fdf2d9', color: v.saved ? C.green : '#7a5100' }}>{v.saved ? 'Closed ' + fmtDate(v.closedOn) : 'Not closed yet'}</span>
          <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
            <button onClick={() => this.pdf(key)} style={btn('#ffffff', C.ink, '1px solid ' + C.line)}>{icon('file', 16)} Download PDF</button>
            {v.saved
              ? <button onClick={() => onReopen(v, p.label)} style={btn('#ffffff', C.red, '1px solid #efcfca')}>Open again</button>
              : draft ? null : <button onClick={() => this.startDraft(key)} style={btn(C.green, '#ffffff')}>{icon('lock', 15)} Close {p.label}</button>}
          </div>
        </div>

        {draft ? (
          <Card title={'Close ' + p.label} ur={kind === 'year' ? 'سال بند کریں' : 'مہینہ بند کریں'}>
            <p style={{ fontSize: 13, color: C.mut, margin: '4px 0 10px' }}>{draft.recent
              ? 'Check what the shop has now. These come from your daily report; correct any amount before saving.'
              : 'This ' + what + ' is long over, so the app does not know the balances of ' + fmtDate(p.to) + '. Type them if you have them written down, or leave them empty.'}</p>
            {draft.lines.map((l, i) => (
              <div key={l.id || i} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr) 40px', gap: 8, marginBottom: 8 }}>
                <input aria-label="Name" value={l.label || ''} placeholder="Name e.g. Meezan Bank" onChange={e => this.setLine(i, { label: e.target.value })} style={inp} />
                <input aria-label={(l.label || 'Line') + ' amount'} className="mono" type="number" inputMode="numeric" value={l.amount == null ? '' : l.amount} placeholder="Amount (Rs)" onChange={e => this.setLine(i, { amount: e.target.value === '' ? null : parseFloat(e.target.value) })} style={{ ...inp, textAlign: 'right' }} />
                <button aria-label={'Remove ' + (l.label || 'line')} onClick={() => this.setState({ draft: { ...draft, lines: draft.lines.filter((_, j) => j !== i) } })} style={{ borderRadius: 9, background: '#fdecea', color: C.red, fontWeight: 700, fontSize: 16 }}>×</button>
              </div>
            ))}
            <button onClick={() => this.setState({ draft: { ...draft, lines: [...draft.lines, { id: 'cl_l' + Date.now().toString(36), label: '', group: 'Cash', amount: null }] } })} style={{ ...btn('#f4f1e6', C.ink), minHeight: 38 }}>+ Add line</button>
            <Row label="Total" value={fmt(linesTotal(draft.lines))} color={C.green} strong />
            <textarea aria-label="Note" rows={2} value={draft.note} onChange={e => this.setState({ draft: { ...draft, note: e.target.value } })} placeholder="Note for this closing (optional)" style={{ ...inp, marginTop: 10, resize: 'vertical', fontFamily: 'inherit' }} />
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button onClick={() => this.save(key)} style={{ ...btn(C.green, '#ffffff'), flex: 2, justifyContent: 'center' }}>Save closing</button>
              <button onClick={() => this.setState({ draft: null })} style={{ ...btn('#f4f1e6', C.ink), flex: 1, justifyContent: 'center' }}>Cancel</button>
            </div>
          </Card>
        ) : null}

        {v.saved && p.to >= this.props.realToday ? (
          <p style={{ fontSize: 13, color: C.mut, margin: 0 }}>{p.label} is closed, so anything new goes to {fmtDate(today)}. <Ur>نیا اندراج اب اگلے مہینے میں جائے گا۔</Ur></p>
        ) : null}

        {changed.length ? (
          <div role="status" style={{ background: '#fdf2d9', border: '1px solid #f0e0b0', color: '#7a5100', borderRadius: 12, padding: '10px 14px', fontSize: 13 }}>
            <b>Entries were changed after this closing.</b> The saved figures below stay as they were.
            {changed.map(c => <div key={c.label} className="mono" style={{ fontSize: 12, marginTop: 3 }}>{c.label}: {fmt(c.was)} → {fmt(c.now)}</div>)}
          </div>
        ) : null}

        <Card title="What we had and what we have" ur="کیا تھا اور کیا ہے" right={v.opening ? 'Start: ' + v.opening.label + ' closing' : ''}>
          {rows.length ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['Account (Rs)', 'At start', v.saved ? 'At closing' : 'Now', 'Change'].map((t, i) => <th key={t} scope="col" style={{ ...cell, textAlign: i ? 'right' : 'left', fontSize: 11.5, color: C.mut, fontWeight: 700 }}>{t}</th>)}</tr></thead>
                <tbody>
                  {rows.map((r, i) => <tr key={i}><td style={{ ...cell, textAlign: 'left', whiteSpace: 'normal', fontWeight: 600 }}>{r.label}</td><td className="mono" style={cell}>{r.start == null ? '' : num(r.start)}</td><td className="mono" style={cell}>{r.end == null ? '' : num(r.end)}</td><td className="mono" style={{ ...cell, color: r.change < 0 ? C.red : C.green }}>{r.change == null ? '' : (r.change > 0 ? '+' : '') + num(r.change)}</td></tr>)}
                  <tr style={{ fontWeight: 800 }}><td style={{ ...cell, textAlign: 'left' }}>Total</td><td className="mono" style={cell}>{v.opening ? num(v.opening.total) : ''}</td><td className="mono" style={cell}>{showEnd ? num(endTotal) : ''}</td><td className="mono" style={{ ...cell, color: v.opening && showEnd && endTotal < v.opening.total ? C.red : C.green }}>{v.opening && showEnd ? (endTotal > v.opening.total ? '+' : '') + num(endTotal - v.opening.total) : ''}</td></tr>
                </tbody>
              </table>
            </div>
          ) : <p style={{ fontSize: 13, color: C.mut, margin: '8px 0' }}>No balances are saved for this {what}.</p>}
          {!v.opening ? <p style={{ fontSize: 12.5, color: C.mut, margin: '10px 0 0' }}>There is no earlier closing, so the starting amounts are not known. Once this one is saved, the next closing starts from it.</p> : null}
        </Card>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
          <Card title="What we did" ur="کیا کیا" right={'Up to ' + fmtDate(f.until)}>
            <Row label="Plans sold" sub={'Sale value ' + fmt(f.sold.value)} value={f.sold.count} />
            <Row label="Installments received" sub={f.installments.count + ' installments'} value={fmt(f.installments.amount)} />
            <Row label="Advance received" value={fmt(f.advance)} />
            <Row label="Profit on sales" value={fmt(f.sold.profit)} color={C.green} />
            <Row label="Other income" value={fmt(f.income)} color={C.green} />
            <Row label="Expenses" value={fmt(-f.expense)} color={C.red} />
            <Row label="Profit after expenses" value={fmt(f.net)} color={f.net < 0 ? C.red : C.green} strong />
          </Card>
          <Card title="What was not done" ur="کیا نہیں ہوا" right={'Up to ' + fmtDate(f.until)}>
            <Row label="Installments due" sub={f.due.count + ' installments'} value={fmt(f.due.amount)} />
            <Row label="Received from these" sub={f.due.paidCount + ' installments'} value={fmt(f.due.paid)} color={C.green} />
            <Row label="Marked paid but money was short" value={fmt(f.due.short)} color={f.due.short ? C.red : C.ink} />
            <Row label="Not received" sub={f.due.missCount + ' installments'} value={fmt(f.due.miss)} color={f.due.miss ? C.red : C.ink} strong />
            {f.late.map(l => <Row key={l.voucher + l.name} label={l.name} sub={l.voucher + (l.count > 1 ? ' · ' + l.count + ' installments' : '')} value={fmt(l.amount)} />)}
            {f.lateMore.count ? <Row label={f.lateMore.count + ' more'} value={fmt(f.lateMore.amount)} /> : null}
          </Card>
          <Card title="Expenses" ur="اخراجات" right={fmt(f.expense)}>
            {f.expenses.length ? f.expenses.map(e => <Row key={e.label} label={e.label} value={fmt(e.amount)} />) : <p style={{ fontSize: 13, color: C.mut }}>No expenses written.</p>}
          </Card>
          <Card title="Still to collect" ur="باقی وصولی" right={'On ' + fmtDate(f.until)}>
            <Row label="Left on installment plans" value={fmt(f.left)} strong />
            <Row label="Udhar Book: given" value={fmt(f.udhar.given)} color={C.red} />
            <Row label="Udhar Book: received" value={fmt(f.udhar.got)} color={C.green} />
            <p style={{ fontSize: 12, color: C.mut, margin: '8px 0 0' }}>Many plans are also written in the Udhar Book, so do not add these to the plan figures.</p>
          </Card>
        </div>

        {f.months && f.months.length ? (
          <Card title="Month by month" ur="ماہ بہ ماہ">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['Month (Rs)', 'Plans', 'Profit', 'Received', 'Expenses', 'After expenses'].map((t, i) => <th key={t} scope="col" style={{ ...cell, textAlign: i ? 'right' : 'left', fontSize: 11.5, color: C.mut, fontWeight: 700 }}>{t}</th>)}</tr></thead>
                <tbody>{f.months.map(m => <tr key={m.label}><td style={{ ...cell, textAlign: 'left', fontWeight: 600 }}>{m.label}</td><td className="mono" style={cell}>{m.sold}</td><td className="mono" style={cell}>{num(m.profit)}</td><td className="mono" style={cell}>{num(m.got)}</td><td className="mono" style={{ ...cell, color: C.red }}>{num(m.spent)}</td><td className="mono" style={{ ...cell, color: m.net < 0 ? C.red : C.green, fontWeight: 700 }}>{num(m.net)}</td></tr>)}</tbody>
              </table>
            </div>
          </Card>
        ) : null}
        {v.note ? <Card title="Note" ur="نوٹ"><p style={{ fontSize: 13.5, whiteSpace: 'pre-wrap', margin: '6px 0' }}>{v.note}</p></Card> : null}
      </div>
    );
  }
}
