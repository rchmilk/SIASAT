import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Field, Input } from '../components/ui';
import Icon from '../components/Icon';
import { useAuth } from '../lib/auth';

function AuthFrame({ title, children }) {
  return (
    <div className="auth-page">
      <main className="auth-box">
        <div className="auth-logo">SIASAT</div>
        <h1 className="auth-title">{title}</h1>
        {children}
      </main>
      <footer className="auth-footer">© 2026 UKSW</footer>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const identifier = loginId.trim();
    if (/^\d+$/.test(identifier) && identifier.length !== 9) {
      setMessage('NIM harus terdiri dari 9 digit angka.');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      await login(identifier, password);
      navigate('/', { replace: true });
    } catch (error) {
      setMessage(error.status === 401 ? 'NIM atau password salah.' : error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame title="Login">
      <form className="auth-form" onSubmit={submit}>
        <Field label="NIM (9 digit) / Email" required>
          <Input
            id="login-id"
            autoComplete="username"
            placeholder="672024069 atau email"
            inputMode="text"
            value={loginId}
            onChange={(event) => setLoginId(event.target.value)}
            required
          />
        </Field>
        <Field label="Kata sandi" required>
          <div className="password-field">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            >
              <Icon name="eye" />
            </button>
          </div>
        </Field>
        {message ? <p className="field-error" role="alert">{message}</p> : null}
        <Button type="submit" loading={loading} className="w-full">Login</Button>
      </form>
    </AuthFrame>
  );
}
