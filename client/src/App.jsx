import { useState } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function submitAuthRequest(endpoint, values) {
  const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify(values)
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(
      payload?.message || payload?.error || `Request failed (${response.status}).`
    );
  }

  return payload;
}

function BrandMark() {
  return (
    <a className="brand" href="/" aria-label="Jobbee home">
      <span className="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path
            d="M7 11.5h18v13H7zM12 11.5V8h8v3.5M7 16h18M14 16v2h4v-2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span>jobbee<span className="brand-period">.</span></span>
    </a>
  );
}

function App() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('user');
  const [notice, setNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegistering = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setNotice(null);
    setPassword('');
    setConfirmPassword('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice(null);

    if (isRegistering && password !== confirmPassword) {
      setNotice({ type: 'error', text: 'Those passwords do not match.' });
      return;
    }

    const values = isRegistering
      ? { name: name.trim(), email: email.trim(), password, role }
      : { email: email.trim(), password };

    setIsSubmitting(true);

    try {
      const payload = await submitAuthRequest(
        isRegistering ? 'register' : 'login',
        values
      );
      setNotice({
        type: 'success',
        text: isRegistering
          ? `Your account is ready${name.trim() ? `, ${name.trim()}` : ''}.`
          : `Welcome back${payload?.name ? `, ${payload.name}` : ''}.`
      });
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      setNotice({
        type: 'error',
        text: error instanceof Error
          ? error.message
          : 'We could not complete your request. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="auth-layout" aria-label="Jobbee account access">
        <aside className="welcome-panel">
          <div className="welcome-top">
            <BrandMark />
            <span className="top-note">Your next chapter starts here</span>
          </div>

          <div className="welcome-copy">
            <div className="eyebrow"><span /> CAREERS, MADE HUMAN</div>
            <h1>Find work that<br />feels like <em>you.</em></h1>
            <p>
              The right opportunity can change everything. Let’s find the one
              that fits your next move.
            </p>
          </div>

          <div className="opportunity-card" aria-hidden="true">
            <div className="card-sparkle">✳</div>
            <div className="card-label">A little momentum</div>
            <div className="card-title">Your next great thing<br />is out there.</div>
            <div className="card-bottom">
              <span className="avatar-stack">
                <i>J</i><i>M</i><i>A</i>
              </span>
              <span>Make your move</span>
              <span className="card-arrow">↗</span>
            </div>
          </div>
          <div className="welcome-footer">
            <span>GOOD PEOPLE. GOOD WORK.</span>
            <span>© JOBBEE 2026</span>
          </div>
        </aside>

        <section className="form-panel">
          <div className="form-top">
            <span className="mobile-brand"><BrandMark /></span>
            <p>
              {isRegistering ? 'Already have an account?' : 'New to Jobbee?'}
              {' '}
              <button
                className="text-button"
                type="button"
                onClick={() => switchMode(isRegistering ? 'login' : 'register')}
              >
                {isRegistering ? 'Sign in' : 'Create account'}
              </button>
            </p>
          </div>

          <div className="form-content">
            <div className="form-heading">
              <div className="eyebrow form-eyebrow">
                {isRegistering ? 'A GOOD PLACE TO BEGIN' : 'GOOD TO SEE YOU'}
              </div>
              <h2>{isRegistering ? 'Create your account' : 'Welcome back'}</h2>
              <p>
                {isRegistering
                  ? 'A few details and you’re on your way.'
                  : 'Sign in to pick up where you left off.'}
              </p>
            </div>

            <div className="mode-switch" role="group" aria-label="Account action">
              <button
                type="button"
                className={!isRegistering ? 'active' : ''}
                aria-pressed={!isRegistering}
                onClick={() => switchMode('login')}
              >
                Sign in
              </button>
              <button
                type="button"
                className={isRegistering ? 'active' : ''}
                aria-pressed={isRegistering}
                onClick={() => switchMode('register')}
              >
                Create account
              </button>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              {isRegistering && (
                <>
                  <label className="field">
                    <span>Full name</span>
                    <input
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="e.g. Alex Morgan"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </label>

                  <label className="field">
                    <span>I’m here to</span>
                    <select
                      name="role"
                      value={role}
                      onChange={(event) => setRole(event.target.value)}
                    >
                      <option value="user">Find my next opportunity</option>
                      <option value="employeer">Hire great people</option>
                    </select>
                  </label>
                </>
              )}

              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  name="password"
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  placeholder={isRegistering ? 'At least 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={isRegistering ? 8 : undefined}
                  required
                />
              </label>

              {isRegistering && (
                <label className="field">
                  <span>Confirm password</span>
                  <input
                    type="password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={8}
                    required
                  />
                </label>
              )}

              {notice && (
                <div
                  className={`notice ${notice.type}`}
                  role={notice.type === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  <span aria-hidden="true">{notice.type === 'success' ? '✓' : '!'}</span>
                  {notice.text}
                </div>
              )}

              <button className="submit-button" type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? 'Please wait…'
                  : isRegistering
                    ? 'Create my account'
                    : 'Sign in to Jobbee'}
                {!isSubmitting && <span aria-hidden="true">↗</span>}
              </button>
            </form>

            <p className="terms">
              Your sign-in is secured with an HTTP-only account cookie.
            </p>
          </div>

          <footer className="form-footer">
            <span>Made for what’s next.</span>
            <span>Find a role that fits.</span>
          </footer>
        </section>
      </section>
    </main>
  );
}

export default App;
