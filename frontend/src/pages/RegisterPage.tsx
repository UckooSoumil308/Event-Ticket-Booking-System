import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiErrorMessage } from '../api/client';
import { AuthShell } from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Full name is required.');
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name: trimmedName, email: trimmedEmail, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Create Account"
      cardTitle="Claim Your Fan Pass"
      cardSubtitle="Register in seconds and start booking live events."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-[#FF4D3D]/10 border border-[#FF4D3D]/40 px-3.5 py-3 text-xs text-[#FF8A7A]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF4D3D]" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="register-name"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
          >
            Full Name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
            className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D] focus:ring-1 focus:ring-[#FF4D3D] transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
          >
            Email Address
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D] focus:ring-1 focus:ring-[#FF4D3D] transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-4 py-3 pr-11 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D] focus:ring-1 focus:ring-[#FF4D3D] transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 px-3.5 flex items-center text-zinc-500 hover:text-zinc-300"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-full gradient-accent px-6 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-white shadow-glow hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Creating Pass...
            </>
          ) : (
            <>
              Create Account
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-zinc-400">
        Already have a pass?{' '}
        <Link
          to="/login"
          className="font-semibold text-[#FF4D3D] hover:text-[#FF7164] transition-colors"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
