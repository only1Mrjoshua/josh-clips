import { Bot } from 'lucide-react';

export default function Agents() {
  return (
    <div className="stack">
      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0' }}>
          <div><h2>Connect AI Agents</h2><p>Claude Desktop, Cursor, Claude Code and more.</p></div>
          <span className="chip brand"><Bot className="ic" /> Coming soon</span>
        </div>
        <div className="empty">
          <div className="eico"><Bot className="ic" /></div>
          <h4>Coming soon</h4>
          <p>Let external AI agents drive Josh Clips through a local API.</p>
        </div>
      </section>
    </div>
  );
}