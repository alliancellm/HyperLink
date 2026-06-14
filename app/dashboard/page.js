'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/navigation';
import { createShortUrl, deleteShortUrl } from '../actions';
import Header from '../../components/Header';
import Breadcrumbs from '../../components/Breadcrumbs';
import { useAuth } from '../../contexts/AuthContext';

// Optimize Vektörel Dünya Haritası Veri Modeli - Dünya Projeksiyonu
const WORLD_MAP_PATHS = [
  { id: 'TR', name: 'Türkiye', path: 'M560,135 L580,135 L590,145 L575,150 L555,145 Z' },
  { id: 'US', name: 'Amerika Birleşik Devletleri', path: 'M110,105 L230,105 L220,155 L100,145 Z' },
  { id: 'DE', name: 'Almanya', path: 'M495,95 L510,95 L510,110 L495,110 Z' },
  { id: 'GB', name: 'Birleşik Krallık', path: 'M465,80 L480,85 L475,100 L460,95 Z' },
  { id: 'FR', name: 'Fransa', path: 'M475,110 L495,110 L490,130 L470,130 Z' },
  { id: 'IN', name: 'Hindistan', path: 'M660,175 L700,180 L690,215 L655,195 Z' },
  { id: 'CN', name: 'Çin', path: 'M700,125 L790,125 L780,175 L690,165 Z' },
  { id: 'RU', name: 'Rusya', path: 'M520,45 L840,35 L790,105 L550,95 Z' },
  { id: 'BR', name: 'Brezilya', path: 'M260,215 L320,235 L300,305 L240,255 Z' },
  { id: 'AU', name: 'Avustralya', path: 'M800,285 L880,295 L860,345 L780,335 Z' },
  { id: 'CA', name: 'Kanada', path: 'M100,70 L230,70 L220,100 L90,90 Z' },
  { id: 'MX', name: 'Meksika', path: 'M130,155 L200,155 L190,175 L120,170 Z' },
  { id: 'AR', name: 'Arjantin', path: 'M280,280 L320,290 L310,340 L270,320 Z' },
  { id: 'ZA', name: 'Güney Afrika', path: 'M520,280 L560,285 L550,320 L510,310 Z' },
  { id: 'JP', name: 'Japonya', path: 'M820,130 L840,130 L835,150 L815,145 Z' },
  { id: 'KR', name: 'Güney Kore', path: 'M795,140 L810,140 L805,155 L790,150 Z' },
  { id: 'IT', name: 'İtalya', path: 'M490,115 L500,115 L495,130 L485,125 Z' },
  { id: 'ES', name: 'İspanya', path: 'M460,120 L480,120 L475,135 L455,130 Z' },
  { id: 'NL', name: 'Hollanda', path: 'M485,95 L495,95 L495,105 L485,105 Z' },
  { id: 'PL', name: 'Polonya', path: 'M510,95 L525,95 L525,110 L510,110 Z' }
];

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [links, setLinks] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [urlInput, setUrlInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [copiedLink, setCopiedLink] = useState(null);
  
  // Silme Modal State'leri
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState(null);
  const [deletingLink, setDeletingLink] = useState(null);
  
  // Harita Etkileşim Durumları
  const [tooltip, setTooltip] = useState({ show: false, x: 0, y: 0, content: '' });
  const router = useRouter();

  useEffect(() => {
    if (user) {
      fetchDashboardData(user.id);
    }
  }, [user]);

  async function fetchDashboardData(userId, showLoading = true) {
    if (showLoading) setLoading(true);
    const { data: linksData } = await supabase
      .from('links')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    setLinks(linksData || []);

    if (linksData && linksData.length > 0) {
      const linkIds = linksData.map(l => l.id);
      const { data: analyticsData } = await supabase
        .from('analytics')
        .select('*')
        .in('link_id', linkIds);

      setAnalytics(analyticsData || []);
    }
    if (showLoading) setLoading(false);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setActionLoading(true);

    const formData = new FormData(e.target);
    const response = await createShortUrl(formData, user.id);

    setActionLoading(false);
    if (response.error) {
      setError(response.error);
    } else {
      setUrlInput('');
      // Yeni linki state'e ekle
      setLinks(prev => [response.data, ...prev]);
      setSuccess('Link başarıyla oluşturuldu!');
      setTimeout(() => setSuccess(null), 3000);
    }
  }

  async function handleCopy(shortCode) {
    const baseUrl = window.location.origin;
    const fullUrl = `${baseUrl}/${shortCode}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(shortCode);
      setTimeout(() => setCopiedLink(null), 2000);
    } catch (err) {
      setError('Panoya kopyalama başarısız oldu.');
    }
  }

  async function handleDelete(linkId) {
    setDeletingLink(linkId);
    const response = await deleteShortUrl(linkId, user.id);
    setDeletingLink(null);

    if (response.error) {
      setError(response.error);
    } else {
      setLinks(prev => prev.filter(l => l.id !== linkId));
      setDeleteModalOpen(false);
      setLinkToDelete(null);
    }
  }

  function openDeleteModal(link) {
    setLinkToDelete(link);
    setDeleteModalOpen(true);
  }

  function closeDeleteModal() {
    setDeleteModalOpen(false);
    setLinkToDelete(null);
  }

  // Veri Metrik Ayrıştırma Motorları
  const metrics = analytics.reduce((acc, curr) => {
    // OS Dağılımı (Versiyonlu)
    const osKey = `${curr.os} ${curr.os_version}`;
    acc.os[osKey] = (acc.os[osKey] || 0) + 1;

    // Tarayıcı Dağılımı (Versiyonlu)
    const browserKey = `${curr.browser} ${curr.browser_version}`;
    acc.browser[browserKey] = (acc.browser[browserKey] || 0) + 1;

    // Cihaz Tipi Dağılımı
    acc.device[curr.device_type] = (acc.device[curr.device_type] || 0) + 1;

    // Ülke Dağılımı
    acc.country[curr.country] = (acc.country[curr.country] || 0) + 1;

    return acc;
  }, { os: {}, browser: {}, device: {}, country: {} });

  const totalHits = analytics.length || 1;

  // Koroplet Renk Skalası Yoğunluk Hesaplayıcı (Choropleth Scale)
  function getCountryColor(countryId) {
    const count = metrics.country[countryId] || 0;
    if (count === 0) return 'fill-slate-800 stroke-slate-700';
    const ratio = count / totalHits;
    if (ratio > 0.5) return 'fill-blue-500 stroke-blue-400';
    if (ratio > 0.2) return 'fill-blue-600/80 stroke-blue-500';
    return 'fill-blue-700/50 stroke-blue-600';
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090d16] flex items-center justify-center text-slate-400 font-mono text-xs tracking-widest">
        METRIKLER_YUKLENIYOR...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 overflow-hidden relative selection:bg-blue-500/30 selection:text-blue-200">
      
      {/* Header */}
      <Header />
      
      {/* Arka Plan Ortam Aydınlatmaları */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-gradient-to-b from-blue-600/10 to-transparent blur-[140px] pointer-events-none" />
      <div className="absolute top-[30%] right-10 w-[350px] h-[350px] bg-indigo-600/5 blur-[100px] rounded-full pointer-events-none" />

      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-24 pb-24 space-y-8">
        
        {/* Breadcrumbs */}
        <Breadcrumbs items={[{ label: 'Dashboard' }]} />
        
        {/* Toast Notification */}
        {success && (
          <div className="fixed top-24 right-6 z-50 animate-slide-in">
            <div className="bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-md px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <span className="text-sm font-semibold text-emerald-400">{success}</span>
            </div>
          </div>
        )}

        {/* Link Kısaltma Paneli */}
        <section className="bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl p-6 md:p-8 rounded-3xl shadow-2xl shadow-black/50">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-400/80">Analiz Edilecek URL</label>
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
                    required
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/very-long-link"
                    className="w-full pl-12 pr-4 py-4 bg-slate-950/80 border border-slate-800 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none text-slate-200 transition-all duration-300 placeholder:text-slate-600 text-sm md:text-base font-medium shadow-inner"
                  />
                </div>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="sm:w-auto w-full relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-4 px-8 rounded-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-600/10 hover:scale-[1.01] active:scale-[0.99] whitespace-nowrap text-sm md:text-base"
                >
                  {actionLoading ? 'Kısaltılıyor...' : 'Kısalt ve İzle'}
                </button>
              </div>
            </div>
          </form>
          {error && (
            <div className="p-4 bg-red-500/5 border border-red-500/20 text-red-400 text-sm rounded-2xl flex items-start gap-3">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="font-medium">{error}</span>
            </div>
          )}
        </section>

        {/* Link Listesi */}
        <section className="bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-black/50 overflow-hidden">
          <div className="p-6 border-b border-slate-800/60">
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">Oluşturulan Linkler</h2>
            <p className="text-xs text-slate-500 mt-1">Kısaltılan URL'leriniz ve performans metrikleri</p>
          </div>
          <div className="max-h-[500px] overflow-y-auto divide-y divide-slate-800/60 custom-scrollbar">
            {links.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-800/50 flex items-center justify-center">
                  <svg className="w-8 h-8 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                </div>
                <p className="text-sm text-slate-500 font-medium">Henüz link oluşturmadınız</p>
                <p className="text-xs text-slate-600 mt-1">İlk linkinizi yukarıdaki formdan oluşturun</p>
              </div>
            ) : (
              links.map((link) => {
                const linkAnalytics = analytics.filter(a => a.link_id === link.id);
                const clickCount = linkAnalytics.length;
                const baseUrl = window.location.origin;
                const shortUrl = `${baseUrl}/${link.short_code}`;
                return (
                  <div 
                    key={link.id} 
                    className={`p-5 hover:bg-slate-800/30 transition-all duration-300 ${
                      deletingLink === link.id ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs font-bold text-blue-400">/{link.short_code}</span>
                          <span className="text-xs text-slate-500">{clickCount} tıklama</span>
                        </div>
                        <p className="text-sm text-slate-400 truncate font-mono">{link.original_url}</p>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="flex-1 sm:flex-none bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2 text-blue-400 font-mono text-sm truncate select-all">
                          {shortUrl}
                        </div>
                        <button
                          onClick={() => handleCopy(link.short_code)}
                          className={`px-4 py-2 rounded-xl font-semibold text-xs transition-all duration-200 flex-shrink-0 border active:scale-95 ${
                            copiedLink === link.short_code
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                          }`}
                        >
                          {copiedLink === link.short_code ? 'Kopyalandı' : 'Kopyala'}
                        </button>
                        <button
                          onClick={() => openDeleteModal(link)}
                          disabled={deletingLink === link.id}
                          className="px-3 py-2 rounded-xl font-semibold text-xs transition-all duration-200 flex-shrink-0 border bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20 hover:border-red-500/30 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Koroplet Yoğunluk Haritası Modülü */}
        <section className="bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-black/50 p-6 relative">
          <div className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Coğrafi Trafik Yoğunluğu</h2>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">Ülke bazlı toplam tıklama yoğunluk haritası</p>
          </div>
          
          <div className="w-full overflow-hidden bg-slate-950/40 border border-slate-900 rounded-2xl p-4 flex items-center justify-center relative">
            <svg 
              viewBox="0 0 900 350" 
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto max-h-[350px] select-none transition-all duration-300"
            >
              <g className="map-layer">
                {WORLD_MAP_PATHS.map((country) => (
                  <path
                    key={country.id}
                    d={country.path}
                    className={`${getCountryColor(country.id)} transition-all duration-200 cursor-pointer hover:opacity-80 hover:scale-105 transform-gpu`}
                    onMouseEnter={(e) => {
                      const count = metrics.country[country.id] || 0;
                      setTooltip({
                        show: true,
                        x: e.nativeEvent.offsetX,
                        y: e.nativeEvent.offsetY - 40,
                        content: `${country.name}: ${count} Tıklanma`
                      });
                    }}
                    onMouseLeave={() => setTooltip({ ...tooltip, show: false })}
                  />
                ))}
              </g>
            </svg>

            {/* Dinamik Tooltip Bileşeni */}
            {tooltip.show && (
              <div 
                className="absolute bg-slate-950/95 backdrop-blur-md border border-slate-800 px-4 py-2 rounded-xl text-xs font-bold shadow-2xl pointer-events-none text-blue-400 z-30 transition-transform duration-75"
                style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
              >
                {tooltip.content}
              </div>
            )}
          </div>
        </section>

        {/* Derinlemesine Analitik Dağılım Kartları */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Cihaz Tipi Dağılım Modülü */}
          <div className="bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl p-5 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Cihaz Tipleri</h3>
            </div>
            <div className="space-y-3">
              {Object.keys(metrics.device).length === 0 ? (
                <p className="text-xs text-slate-600 font-mono py-2">Veri yok</p>
              ) : (
                Object.entries(metrics.device).map(([device, count]) => {
                  const pct = Math.round((count / totalHits) * 100);
                  return (
                    <div key={device} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-300">{device}</span>
                        <span className="text-slate-500">{count} ({pct}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Tarayıcı Ailesi Dağılım Modülü */}
          <div className="bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl p-5 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
              </div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Tarayıcı Detayları</h3>
            </div>
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
              {Object.keys(metrics.browser).length === 0 ? (
                <p className="text-xs text-slate-600 font-mono py-2">Veri yok</p>
              ) : (
                Object.entries(metrics.browser).map(([browser, count]) => {
                  const pct = Math.round((count / totalHits) * 100);
                  return (
                    <div key={browser} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-300 truncate max-w-[180px]">{browser}</span>
                        <span className="text-slate-500">{count}</span>
                      </div>
                      <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* İşletim Sistemi Dağılım Modülü */}
          <div className="bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl p-5 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">İşletim Sistemleri</h3>
            </div>
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
              {Object.keys(metrics.os).length === 0 ? (
                <p className="text-xs text-slate-600 font-mono py-2">Veri yok</p>
              ) : (
                Object.entries(metrics.os).map(([os, count]) => {
                  const pct = Math.round((count / totalHits) * 100);
                  return (
                    <div key={os} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-300 truncate max-w-[180px]">{os}</span>
                        <span className="text-slate-500">{count}</span>
                      </div>
                      <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-purple-500 to-purple-400 transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </section>

        {/* Gerçek Zamanlı Trafik Günlüğü (Ağ ve Konum İnceleme) */}
        <section className="bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-black/50 overflow-hidden">
          <div className="p-5 border-b border-slate-800/60">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Canlı Bağlantı Günlüğü</h3>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">Ağ ve konum inceleme verileri</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="bg-slate-950/60 text-slate-500 border-b border-slate-900 uppercase">
                  <th className="p-4 font-bold">Kısa Kod</th>
                  <th className="p-4 font-bold">İstemci IP</th>
                  <th className="p-4 font-bold">Konum</th>
                  <th className="p-4 font-bold">Ağ Sağlayıcı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900 text-slate-300">
                {analytics.slice(0, 15).map((log) => {
                  const parentLink = links.find(l => l.id === log.link_id);
                  return (
                    <tr key={log.id} className="hover:bg-slate-950/40 transition">
                      <td className="p-4 text-blue-400 font-bold">/{parentLink?.short_code || '---'}</td>
                      <td className="p-4 text-slate-400">{log.ip}</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-400 font-sans font-bold mr-2">{log.country}</span>
                        <span className="text-slate-500">{log.city}</span>
                      </td>
                      <td className="p-4 text-slate-500 truncate max-w-[240px]">{log.isp}</td>
                    </tr>
                  );
                })}
                {analytics.length === 0 && (
                  <tr>
                    <td colSpan="4" className="p-8 text-center text-slate-600 font-medium">
                      Gelen trafik verisi bulunmuyor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Silme Onay Modal'ı */}
      {deleteModalOpen && linkToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeDeleteModal} />
          <div className="relative bg-slate-900/95 border border-slate-800 backdrop-blur-xl rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Linki Sil</h3>
                <p className="text-sm text-slate-400 mt-1">Bu işlem geri alınamaz.</p>
              </div>
            </div>
            
            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 space-y-2">
              <p className="text-xs text-slate-500 font-mono">/{linkToDelete.short_code}</p>
              <p className="text-sm text-slate-300 truncate">{linkToDelete.original_url}</p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={closeDeleteModal}
                disabled={deletingLink === linkToDelete.id}
                className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                İptal
              </button>
              <button
                onClick={() => handleDelete(linkToDelete.id)}
                disabled={deletingLink === linkToDelete.id}
                className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-semibold text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-600/10"
              >
                {deletingLink === linkToDelete.id ? 'Siliniyor...' : 'Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}