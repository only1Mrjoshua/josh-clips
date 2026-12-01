import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, UserPlus, CircleAlert } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function AuthPage() {
  const [params] = useSearchParams();
  const initial = params.get('tab') === 'signup' ? 'signup' : 'signin';
  const [tab, setTab] = useState(initial);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const { signIn, signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const isUp = tab === 'signup';

  const submit = async e => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (isUp) await signUp(email, password, confirm);
      else await signIn(email, password);
      toast.ok(isUp ? 'Account created — welcome!' : 'Welcome back!');
      navigate('/app');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-head">
          <Link to="/" style={{ display: 'inline-flex', justifyContent: 'center' }}>
            <Logo size={38} />
          </Link>
          <h2>{isUp ? 'Create your account' : 'Welcome back'}</h2>
          <p>{isUp ? 'Start turning long videos into clips in minutes.' : 'Sign in to pick up where you left off.'}</p>
        </div>

        <div className="seg">
          <button type="button" className={!isUp ? 'active' : ''} onClick={() => setTab('signin')}>Sign in</button>
          <button type="button" className={isUp ? 'active' : ''} onClick={() => setTab('signup')}>Sign up</button>
        </div>

        {err && <div className="err"><CircleAlert className="ic" style={{ width: 15, height: 15, display: 'inline', marginRight: 6 }} />{err}</div>}

        <div className="field">
          <label className="lbl" htmlFor="au-email">Email address</label>
          <input id="au-email" className="input" type="email" value={email}
                 onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
        </div>

        <div className="field">
          <label className="lbl" htmlFor="au-pass">Password</label>
          <input id="au-pass" className="input" type="password" value={password}
                 onChange={e => setPassword(e.target.value)} placeholder="••••••••"
                 autoComplete={isUp ? 'new-password' : 'current-password'} />
        </div>

        {isUp && (
          <div className="field">
            <label className="lbl" htmlFor="au-confirm">Confirm password</label>
            <input id="au-confirm" className="input" type="password" value={confirm}
                   onChange={e => setConfirm(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
          </div>
        )}

        <button className="btn btn-primary block lg" type="submit" disabled={busy}>
          {isUp ? <UserPlus className="ic" /> : <LogIn className="ic" />}
          {busy ? 'Please wait…' : isUp ? 'Create account' : 'Sign in'}
        </button>

        <div className="auth-foot">
          {isUp
            ? <>Already have an account? <b onClick={() => setTab('signin')}>Sign in</b></>
            : <>New to Josh Clips? <b onClick={() => setTab('signup')}>Create an account</b></>}
        </div>
        <div className="auth-foot" style={{ marginTop: 10 }}>
          <Link to="/">← Back to home</Link>
        </div>
      </form>
    </div>
  );
}