'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError('Invalid email or password');
    } else {
      router.push('/chat');
    }
  };

  const handleDemoSignIn = async () => {
    setError('');
    setLoading(true);
    const result = await signIn('credentials', {
      email: 'demo@mindfulchat.app',
      password: 'demo1234',
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      setError('Demo sign-in is unavailable right now');
    } else {
      router.push('/chat');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="logo-icon">M</div>
          <div>
            <div className="logo-text">Mindful<span>Chat</span></div>
          </div>
        </div>

        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">Sign in to continue your wellness journey</p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <button type="button" className="auth-submit" onClick={handleDemoSignIn} disabled={loading} style={{ marginTop: 10, background: 'var(--surface2)', color: 'var(--text2)', border: '1px solid var(--border)' }}>
          {loading ? 'Signing in...' : 'Sign in with Demo Account'}
        </button>

        <div className="auth-divider">or</div>

        <Link href="/chat" className="auth-submit" style={{ display: 'block', textAlign: 'center', textDecoration: 'none', background: 'var(--surface2)', color: 'var(--text2)', border: '1px solid var(--border)' }}>
          Continue as Guest
        </Link>

        <div className="auth-footer">
          Don&apos;t have an account? <Link href="/register">Sign up</Link>
        </div>
      </div>
    </div>
  );
}
