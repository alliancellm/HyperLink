'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '../../components/Header';
import Breadcrumbs from '../../components/Breadcrumbs';
import { useAuth } from '../../contexts/AuthContext';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { signUp } = useAuth();

  async function handleRegister(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await signUp(email, password);
      setSuccess(true);
      setTimeout(() => router.push('/login'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <Header />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm space-y-6">
          <Breadcrumbs items={[{ label: 'Kayıt Ol' }]} />

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Kayıt Ol
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Yerel analitik paneli için yeni hesap oluşturun.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-md border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-sm text-[var(--danger-text)]"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="px-3.5 py-2.5 rounded-md border border-[var(--success)]/40 bg-[var(--success)]/10 text-sm text-[var(--success-text)]"
              >
                Kayıt tamamlandı. Giriş sayfasına yönlendiriliyorsunuz.
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="register-email"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  E-posta
                </label>
                <input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="register-password"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Şifre (en az 6 karakter)
                </label>
                <input
                  id="register-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loading || success}
                className="w-full py-2.5 px-4 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Hesap oluşturuluyor...' : 'Hesap Oluştur'}
              </button>
            </form>

            <p className="text-xs text-center text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
              Zaten hesabınız var mı?{' '}
              <Link href="/login" className="text-[var(--accent-text)] hover:underline font-medium">
                Giriş Yapın
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
