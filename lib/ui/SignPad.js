import React from 'react';

// Finger/mouse signature box; value() gives a PNG data URL, or null if untouched.
export default class SignPad extends React.Component {
  ref = React.createRef();
  drawn = false;
  componentDidMount() {
    const cv = this.ref.current;
    const ratio = window.devicePixelRatio || 1;
    cv.width = cv.offsetWidth * ratio; cv.height = cv.offsetHeight * ratio;
    const ctx = cv.getContext('2d');
    ctx.scale(ratio, ratio); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
    let down = false;
    const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = e => { down = true; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); ctx.beginPath(); ctx.moveTo(x, y); };
    cv.onpointermove = e => { if (!down) return; const [x, y] = pt(e); ctx.lineTo(x, y); ctx.stroke(); this.drawn = true; };
    cv.onpointerup = cv.onpointercancel = () => { down = false; this.props.onChange && this.props.onChange(); };
  }
  clear = () => { const cv = this.ref.current; cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); this.drawn = false; this.props.onChange && this.props.onChange(); };
  value = () => (this.drawn ? this.ref.current.toDataURL('image/png') : null);
  render() {
    return (
      <div>
        <canvas ref={this.ref} style={{ width: '100%', height: this.props.height || 120, border: '1.5px dashed #ece8dc', borderRadius: 10, background: '#fff', touchAction: 'none' }} />
        <button type="button" onClick={this.clear} className="no-print" style={{ fontSize: 12, background: 'none', border: 'none', color: '#7a7663', cursor: 'pointer' }}>Clear</button>
      </div>
    );
  }
}
