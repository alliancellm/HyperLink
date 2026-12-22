'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createShortUrl } from './actions';
import Header from '../components/Header';
import { useAuth } from '../contexts/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setResult(null);
    setCopied(false);
    setLoading(true);

    const formData = new FormData(event.target);
    const response = await createShortUrl(formData);

    setLoading(false);

    if (response.error) {
      setError(response.error);
    } else if (response.success) {
      const baseUrl = window.location.origin;
      setResult(`${baseUrl}/${response.data.short_code}`);
      event.target.reset();
    }
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Panoya kopyalama başarısız oldu.');
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <Header />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-12">
        {/* Başlık Bölümü */}
        <section className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Kısa bağlantılar oluşturun ve yönlendirmeleri izleyin
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-2xl">
            Harici servis veya API anahtarı gerektirmeden, tamamen kendi sunucunuzda çalışan SQLite tabanlı URL kısaltma ve tıklama analizi aracı.
          </p>
        </section>

        {/* URL Kısaltma Formu */}
        <section
          aria-labelledby="shorten-heading"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4"
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <label
              id="shorten-heading"
              htmlFor="home-url-input"
              className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Hedef URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="home-url-input"
                type="url"
                name="url"
                placeholder="https://example.com/uzun-baglanti"
                required
                autoComplete="off"
                className="flex-1 px-3.5 py-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none transition-colors"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {loading ? 'Kısaltılıyor...' : 'Bağlantıyı Kısalt'}
              </button>
            </div>
          </form>

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-md border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-sm text-[var(--danger-text)]"
            >
              {error}
            </div>
          )}

          {result && (
            <div
              role="status"
              className="pt-3 border-t border-[var(--border-subtle)] space-y-2"
            >
              <p className="text-xs font-medium text-[var(--success-text)]">
                Kısa bağlantı oluşturuldu
              </p>
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <a
                  href={result}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-0 px-3 py-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm font-mono text-[var(--accent-text)] truncate hover:underline"
                >
                  {result}
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`px-4 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    copied
                      ? 'border-[var(--success)]/50 bg-[var(--success)]/10 text-[var(--success-text)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-[var(--text-muted)]'
                  }`}
                >
                  {copied ? 'Kopyalandı' : 'Kopyala'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Teknik Özet Şeridi */}
        <section
          aria-label="Sistem özellikleri"
          className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[var(--border-subtle)]"
        >
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Yerel SQLite Depolama
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Tüm bağlantılar, kullanıcılar ve tıklama kayıtları WAL modunda çalışan yerel SQLite veritabanında tutulur.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Yönlendirme Analitiği
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Her tıklamada işletim sistemi, tarayıcı, cihaz tipi ve ağ başlıkları kaydedilir;{' '}
              {user ? (
                <Link href="/dashboard" className="text-[var(--accent-text)] hover:underline">
                  Dashboard
                </Link>
              ) : (
                <Link href="/register" className="text-[var(--accent-text)] hover:underline">
                  hesap oluşturarak
                </Link>
              )}{' '}
              tüm metrikleri takip edebilirsiniz.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
