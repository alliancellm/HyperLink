'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createShortUrl } from './actions';

export default function Home() {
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
    } catch (err) {
      setError('Panoya kopyalama başarısız oldu.');
    }
  }

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 overflow-hidden relative selection:bg-blue-500/30 selection:text-blue-200">
      
      {/* Üst Navigasyon Çubuğu */}
      <header className="relative z-20 max-w-7xl mx-auto px-6 h-20 flex items-center justify-between border-b border-slate-900">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
          </div>
          <span className="font-black text-xl tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Hyperlink</span>
        </div>
        
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors duration-200">
            Giriş Yap
          </Link>
          <Link href="/register" className="text-sm font-semibold bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 px-4 py-2 rounded-xl transition-all duration-200">
            Kayıt Ol
          </Link>
        </div>
      </header>

      {/* Arka Plan Ortam Aydınlatmaları */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-gradient-to-b from-blue-600/10 to-transparent blur-[140px] pointer-events-none" />
      <div className="absolute top-[40%] right-10 w-[350px] h-[350px] bg-indigo-600/5 blur-[100px] rounded-full pointer-events-none" />
      
      {/* Ana İçerik */}
      <main className="relative z-10 max-w-5xl mx-auto px-6 pt-16 pb-24 flex flex-col items-center">
        
        {/* Kahraman (Hero) / Banner Bölümü */}
        <section className="text-center max-w-3xl space-y-6 mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-500/5 border border-blue-500/15 rounded-full backdrop-blur-md animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span className="text-[11px] font-bold tracking-wider uppercase text-blue-400">Gelişmiş Analitik Platformu</span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.1] text-white">
            Bağlantılarınızı Kısaltın,{' '}
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Derinlemesine Analiz Edin
            </span>
          </h1>
          
          <p className="text-base sm:text-lg text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
            Sadece linklerinizi küçültmekle kalmayın. Tıklayan kullanıcıların işletim sistemlerini, tarayıcılarını ve gelişmiş teknik metriklerini modern grafiklerle anlık olarak takip edin.
          </p>
        </section>

        {/* URL Kısaltıcı Form Modülü */}
        <section className="w-full max-w-2xl bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl p-6 md:p-8 rounded-3xl shadow-2xl shadow-black/50 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-400/80">Uzun URL Adresiniz</label>
              <div className="relative group flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-400 transition-colors duration-200">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                    </svg>
                  </div>
                  <input
                    type="url"
                    name="url"
                    placeholder="https://example.com/very-long-and-complex-link"
                    required
                    className="w-full pl-12 pr-4 py-4 bg-slate-950/80 border border-slate-800 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none text-slate-200 transition-all duration-300 placeholder:text-slate-600 text-sm md:text-base font-medium shadow-inner"
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={loading}
                  className="sm:w-auto w-full relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-4 px-8 rounded-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-600/10 hover:scale-[1.01] active:scale-[0.99] whitespace-nowrap text-sm md:text-base"
                >
                  {loading ? 'Kısaltılıyor...' : 'Kısalt ve Başlat'}
                </button>
              </div>
            </div>
          </form>

          {/* Hata Durumu */}
          {error && (
            <div className="p-4 bg-red-500/5 border border-red-500/20 text-red-400 text-sm rounded-2xl flex items-start gap-3">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div className="space-y-0.5">
                <span className="block font-semibold">İşlem Başarısız</span>
                <span className="text-slate-400 text-xs">{error}</span>
              </div>
            </div>
          )}

          {/* Başarı Sonucu */}
          {result && (
            <div className="p-5 bg-gradient-to-b from-slate-950 to-slate-950/60 border border-slate-800 rounded-2xl space-y-3 shadow-inner">
              <span className="block text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Kısaltılmış Bağlantı Hazır
              </span>
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <div className="flex-1 min-w-0 bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-blue-400 font-mono text-sm md:text-base truncate select-all">
                  {result}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-200 flex-shrink-0 border active:scale-95 text-center ${
                    copied
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {copied ? 'Kopyalandı' : 'Kopyala'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Küçük Özellikler Bilgilendirme Kartları */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-4xl mt-20 border-t border-slate-900 pt-12">
          <div className="bg-slate-950/40 border border-slate-900 p-5 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
              </svg>
            </div>
            <h3 className="font-bold text-sm text-slate-200">Gelişmiş Metrik Takibi</h3>
            <p className="text-xs text-slate-400 leading-relaxed">Ziyaretçilerin işletim sistemlerini, tarayıcı modellerini ve tıklama hacimlerini izleyin.</p>
          </div>

          <div className="bg-slate-950/40 border border-slate-900 p-5 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="font-bold text-sm text-slate-200">Güvenli ve İzole Altyapı</h3>
            <p className="text-xs text-slate-400 leading-relaxed">Supabase tabanlı Row Level Security mimarisi sayesinde verileriniz sadece size özel kalır.</p>
          </div>

          <div className="bg-slate-950/40 border border-slate-900 p-5 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="font-bold text-sm text-slate-200">Anlık Yönlendirme</h3>
            <p className="text-xs text-slate-400 leading-relaxed">Kenar ağ mimarisi sayesinde oluşturulan kısa kodlar hedef adrese milisaniyeler içinde ulaşır.</p>
          </div>
        </section>
      </main>
    </div>
  );
}