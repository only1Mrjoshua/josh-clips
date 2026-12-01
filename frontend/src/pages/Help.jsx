import { useState } from 'react';
import { 
  BookOpen, Scissors, Radio, Captions, Image as ImageIcon, Wand2, 
  LifeBuoy, KeyRound, ChevronDown, ChevronUp, AlertTriangle, Play
} from 'lucide-react';

const Accordion = ({ title, icon, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="card flat" style={{ marginBottom: 12, border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
          padding: '16px 20px', background: 'var(--surface)', border: 'none', cursor: 'pointer',
          color: 'var(--text)', fontWeight: 600, fontSize: 15, borderRadius: 'var(--r)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: 'var(--brand)' }}>{icon}</span>
          {title}
        </div>
        {isOpen ? <ChevronUp className="ic" /> : <ChevronDown className="ic" />}
      </button>
      {isOpen && (
        <div style={{ padding: '0 20px 20px 20px', background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
          <div style={{ marginTop: 16, fontSize: 14, color: 'var(--muted)', lineHeight: 1.6 }}>
            {children}
          </div>
        </div>
      )}
    </div>
  );
};

export default function Help() {
  return (
    <div className="stack">
      <section className="card flat">
        <div className="card-head" style={{ padding: '0 0 16px 0' }}>
          <div>
            <h2>How Josh Clips works</h2>
            <p>A complete walkthrough of setup, AI configuration, and clipping.</p>
          </div>
          <span className="chip brand"><BookOpen className="ic" /> Guide</span>
        </div>

        <Accordion title="1. Setting up your AI Keys (Required)" icon={<KeyRound className="ic" />}>
          <p style={{ marginBottom: 12 }}>
            Josh Clips uses AI to transcribe audio, find viral moments, and generate hooks. 
            You must add your own API keys to make the magic happen. All keys are stored locally on your machine.
          </p>
          <ul style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <li>
              <strong>Groq (Required for Speech-to-Text):</strong> Go to <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{ color: 'var(--brand)' }}>console.groq.com</a>, create a free API key, and paste it into the Settings &amp; Live Log page. This powers the Whisper transcription.
            </li>
            <li>
              <strong>Google Gemini / OpenRouter (Required for Analysis):</strong> You need at least one AI service key to analyze the transcript. 
              You can get a free Gemini key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--brand)' }}>aistudio.google.com</a>. 
              Paste it into the Settings page.
            </li>
          </ul>
          <div style={{ marginTop: 16, background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)', padding: 12, borderRadius: 8, color: '#fbbf24', fontSize: 13, display: 'flex', gap: 8 }}>
            <AlertTriangle className="ic" style={{ flex: 'none' }} />
            <span>Without a Groq key, transcription will fail. Without a Gemini/Groq/OpenRouter key, the AI cannot pick clips.</span>
          </div>
        </Accordion>

        <Accordion title="2. How to Clip a Video" icon={<Scissors className="ic" />}>
          <ol style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <li>Go to the <strong>Home</strong> page.</li>
            <li>Paste a YouTube, Twitch, TikTok, or Rumble link into the input box, or upload a video file.</li>
            <li>Click <strong>Get clips in 1 click</strong>. The system will fetch the video's thumbnail and duration.</li>
            <li>You will be taken to the <strong>Configure</strong> page:
              <ul style={{ paddingLeft: 16, marginTop: 4, gap: 4 }}>
                <li><strong>Adjust range:</strong> Use the sliders to trim the start and end of the source video.</li>
                <li><strong>Layout:</strong> Choose 9:16, 16:9, 1:1, or 4:5. The video will automatically fit and blur the background.</li>
                <li><strong>What to make:</strong> Choose if you want Shorts (multiple clips) or a Single shortened video.</li>
                <li><strong>Essentials:</strong> Toggle <strong>Captions</strong> (time-synced words) and <strong>Auto hook</strong> (a punchy title on the top 5 seconds) on or off.</li>
              </ul>
            </li>
            <li>Click <strong>Create clips</strong>. The job will run in the background. You can leave the page.</li>
            <li>Once done, go to <strong>My Projects</strong> to watch, download, or edit the clips.</li>
          </ol>
        </Accordion>

        <Accordion title="3. How Live Clipping Works" icon={<Radio className="ic" />}>
          <p style={{ marginBottom: 12 }}>
            Live Clipping allows you to monitor an active stream and generate fresh clips automatically on a schedule.
          </p>
          <ul style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <li>Go to the <strong>Live Clipping</strong> page.</li>
            <li>Paste an active YouTube or Twitch live stream URL.</li>
            <li>Set the <strong>Interval</strong> (e.g., every 5 minutes) and <strong>Clips per interval</strong> (e.g., 5 clips).</li>
            <li>Click <strong>Start live clipping</strong>. The backend will capture the stream using `yt-dlp` and keep generating clips for as long as the session is running.</li>
          </ul>
        </Accordion>

        <Accordion title="4. Adding Your Logo (Assets Library)" icon={<ImageIcon className="ic" />}>
          <p>
            Go to the <strong>Assets Library</strong>. Upload a transparent PNG of your logo. 
            You can choose to have it displayed at the top or bottom of every clip. 
            Once uploaded, the backend will stamp your logo onto every video it renders.
          </p>
        </Accordion>

      </section>

      <div className="foot">Developed by <b>Mr. Joshua</b> ♥ · Josh Clips © {new Date().getFullYear()}</div>
    </div>
  );
}