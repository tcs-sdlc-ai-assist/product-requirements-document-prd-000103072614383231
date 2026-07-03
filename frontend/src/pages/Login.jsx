import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import FormField from '../components/FormField';
import Button from '../components/Button';
import Alert from '../components/Alert';

/**
 * Login — centered sign-in page for the C-SNP Platform.
 *
 * Uses AuthContext.login to authenticate. On success navigates to /dashboard.
 * A 401 from the login endpoint is shown inline (never redirected).
 */
export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      const message =
        err?.response?.data?.error ||
        err?.message ||
        'Unable to sign in. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        {/* ---- Header ---- */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            C-SNP Platform
          </h1>
          <p className="mt-2 text-sm text-foreground-muted">
            Sign in to your account
          </p>
        </div>

        {/* ---- Login card ---- */}
        <Card>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            {/* Error alert */}
            {error && (
              <Alert variant="error" onDismiss={() => setError(null)}>
                {error}
              </Alert>
            )}

            {/* Email */}
            <FormField label="Email" id="login-email" required>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                aria-required="true"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-colors duration-fast"
              />
            </FormField>

            {/* Password */}
            <FormField label="Password" id="login-password" required>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                aria-required="true"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-colors duration-fast"
              />
            </FormField>

            {/* Submit */}
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              disabled={!email || !password}
              className="w-full"
            >
              Sign in
            </Button>
          </form>
        </Card>

        {/* ---- Demo credential hint ---- */}
        <p className="mt-6 text-center text-xs text-foreground-muted">
          Demo:{' '}
          <span className="font-mono text-foreground-muted">
            admin@csnp.com
          </span>{' '}
          /{' '}
          <span className="font-mono text-foreground-muted">
            Admin123!
          </span>
        </p>
      </div>
    </div>
  );
}
