import { Link } from 'react-router-dom';
import { Sparkles, Scissors, LogIn, Wand2, Radio, Captions, Image as ImageIcon, Play } from 'lucide-react';
import Logo from '../components/Logo.jsx';

export default function Landing() {
  return (
    <div className="landing">
      <header className="nav">
        <Logo size={34} />
        <div className="nav-actions">
          <Link className="btn btn-ghost" to="/auth?tab=signin">Sign in</Link>
          <Link className="btn btn-primary" to="/auth?tab=signup">Create account</Link>
        </div>
      </header>

      <section className="hero">
        <div className="pill"><Sparkles className="ic" /> AI-powered clipping for creators</div>
        <h1>Turn long videos into <span className="brand-text">scroll-stopping clips</span>.</h1>
        <p className="sub">
          Drop a YouTube, Twitch, TikTok, Rumble or Google Drive link — Josh Clips finds the best
          moments, reframes them, captions them and renders them vertically. Right on your own machine.
        </p>
        <div className="hero-cta">
          <Link className="btn btn-primary lg" to="/auth?tab=signup">
            <Scissors className="ic" /> Start clipping free
          </Link>
          <Link className="btn btn-outline lg" to="/auth?tab=signin">
            <LogIn className="ic" /> I already have an account
          </Link>
        </div>

        <div className="hero-mock">
          <div className="mock-bar"><i></i><i></i><i></i></div>
          <div className="mock-body">
            <div className="mock-video">
              <div className="play"><Play className="ic" style={{ width: 26, height: 26 }} /></div>
            </div>
            <div className="mock-clips">
              {[0, 1, 2].map(i => (
                <div key={i} className="mock-clip">
                  <div className="mock-thumb" />
                  <div className="mock-lines"><span /><span /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="features">
        <div className="feat">
          <div className="fi"><Wand2 className="ic" /></div>
          <h4>AI moment detection</h4>
          <p>Every hook, punchline and reaction gets found automatically across hours of footage.</p>
        </div>
        <div className="feat">
          <div className="fi"><Radio className="ic" /></div>
          <h4>Live clipping</h4>
          <p>Point it at a live stream and get a fresh batch of clips on a schedule you choose.</p>
        </div>
        <div className="feat">
          <div className="fi"><Captions className="ic" /></div>
          <h4>Burned-in captions</h4>
          <p>Eight caption styles, auto hooks, and clean reframing for 9:16, 1:1, 4:5 and 16:9.</p>
        </div>
        <div className="feat">
          <div className="fi"><ImageIcon className="ic" /></div>
          <h4>Your logo, everywhere</h4>
          <p>Upload a logo once and it is stamped on every clip, top or bottom, forever.</p>
        </div>
      </section>

      <footer>Developed by <b>Mr. Joshua</b> · Josh Clips © {new Date().getFullYear()}</footer>
    </div>
  );
}