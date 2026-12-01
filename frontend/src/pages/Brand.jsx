import { Palette } from 'lucide-react';

export default function Brand() {
  return (
    <div className="stack">
      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0' }}>
          <div><h2>Brand Style</h2><p>Colors, fonts and intro/outro templates.</p></div>
          <span className="chip brand"><Palette className="ic" /> Coming soon</span>
        </div>
        <div className="empty">
          <div className="eico"><Palette className="ic" /></div>
          <h4>Coming soon</h4>
          <p>Save brand presets and apply them to every clip automatically.</p>
        </div>
      </section>
    </div>
  );
}