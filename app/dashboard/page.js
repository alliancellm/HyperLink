'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/navigation';
import { createShortUrl } from '../actions';

// Optimize Vektörel Dünya Haritası Veri Modeli koordinat projeksiyon izdüşümleri
const WORLD_MAP_PATHS = [
  { id: 'TR', name: 'Türkiye', path: 'M570,140 L590,140 L600,150 L585,155 L565,150 Z' },
  { id: 'US', name: 'Amerika Birleşik Devletleri', path: 'M120,110 L240,110 L230,160 L100,150 Z' },
  { id: 'DE', name: 'Almanya', path: 'M505,100 L520,100 L520,115 L505,115 Z' },
  { id: 'GB', name: 'Birleşik Krallık', path: 'M475,85 L490,90 L485,105 L470,100 Z' },
  { id: 'FR', name: 'Fransa', path: 'M485,115 L505,115 L500,135 L480,135 Z' },
  { id: 'IN', name: 'Hindistan', path: 'M670,180 L710,185 L700,220 L665,200 Z' },
  { id: 'CN', name: 'Çin', path: 'M710,130 L800,130 L790,180 L700,170 Z' },
  { id: 'RU', name: 'Rusya', path: 'M530,50 L850,40 L800,110 L560,100 Z' },
  { id: 'BR', name: 'Brezilya', path: 'M270,220 L330,240 L310,310 L250,260 Z' },
  { id: 'AU', name: 'Avustralya', path: 'M810,290 L890,300 L870,350 L790,340 Z' }
];

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [links, setLinks] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [urlInput, setUrlInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Harita Etkileşim Durumları
  const [tooltip, setTooltip] = useState({ show: false, x: 0, y: 0, content: '' });

  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
    } else {
      setUser(user);
      await fetchDashboardData(user.id);
    }
  }

  const router = useRouter();

  async function fetchDashboardData(userId) {
    setLoading(true);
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
    setLoading(false);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError(null);
    setActionLoading(true);

    const formData = new FormData(e.target);
    const response = await createShortUrl(formData, user.id);

    setActionLoading(false);
    if (response.error) {
      setError(response.error);
    } else {
      setUrlInput('');
      fetchDashboardData(user.id);
    }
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
    <div className="min-h-screen bg-[#060913] text-slate-100 p-4 md:p-8 font-sans antialiased selection:bg-blue-500/30">
      
      {/* Kontrol Paneli Üst Bilgi Alanı */}
      <header className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-900 pb-6 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
            <h1 className="text-xl font-black tracking-tight uppercase">Gelişmiş Analitik Paneli</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-mono">{user?.email} • Canlı Takip Aktif</p>
        </div>
        <button
          onClick={async () => { await supabase.auth.signOut(); router.push('/login'); }}
          className="px-4 py-2 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-bold tracking-wide transition-all"
        >
          OTURUMU KAPAT
        </button>
      </header>

      <main className="max-w-7xl mx-auto space-y-8">
        
        {/* Link Kısaltma Paneli */}
        <section className="bg-slate-900/20 border border-slate-800/60 backdrop-blur-md p-6 rounded-2xl shadow-xl">
          <form onSubmit={handleCreate} className="flex flex-col md:flex-row gap-3">
            <input
              type="url"
              name="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Analiz edilecek uzun URL adresini tanımlayın"
              className="flex-1 px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none text-sm font-medium"
            />
            <button
              type="submit"
              disabled={actionLoading}
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-3 rounded-xl text-xs uppercase tracking-wider transition disabled:opacity-50"
            >
              {actionLoading ? 'ISLENIYOR...' : 'KISALT VE IZLE'}
            </button>
          </form>
          {error && <p className="text-xs text-red-400 mt-2 font-medium">{error}</p>}
        </section>

        {/* Koroplet Yoğunluk Haritası Modülü */}
        <section className="bg-slate-900/10 border border-slate-800/60 rounded-3xl p-6 relative">
          <div className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Coğrafi Trafik Yoğunluğu (Koroplet)</h2>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">Ülke bazlı toplam tıklama yoğunluk haritası</p>
          </div>
          
          <div className="w-full overflow-hidden bg-slate-950/40 border border-slate-900 rounded-2xl p-4 flex items-center justify-center">
            <svg 
              viewBox="0 0 1000 400" 
              className="w-full h-auto max-h-[380px] select-none transition-all duration-300"
            >
              <g className="map-layer">
                {WORLD_MAP_PATHS.map((country) => (
                  <path
                    key={country.id}
                    d={country.path}
                    className={`${getCountryColor(country.id)} transition-all duration-200 cursor-pointer hover:opacity-80`}
                    onMouseEnter={(e) => {
                      const rect = e.target.getBoundingClientRect();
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
                className="absolute bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold shadow-2xl pointer-events-none text-blue-400 z-30 transition-transform duration-75"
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
          <div className="bg-slate-900/10 border border-slate-800/60 p-5 rounded-2xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Cihaz Tipleri</h3>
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
                      <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Tarayıcı Ailesi Dağılım Modülü */}
          <div className="bg-slate-900/10 border border-slate-800/60 p-5 rounded-2xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Tarayıcı Detayları</h3>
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
                      <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* İşletim Sistemi Dağılım Modülü */}
          <div className="bg-slate-900/10 border border-slate-800/60 p-5 rounded-2xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">İşletim Sistemleri</h3>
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
                      <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </section>

        {/* Gerçek Zamanlı Trafik Günlüğü (Ağ ve Konum İnceleme) */}
        <section className="bg-slate-900/10 border border-slate-800/60 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-900">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Canlı Bağlantı Günlüğü ve Ağ İnceleme</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="bg-slate-950/60 text-slate-500 border-b border-slate-900 uppercase">
                  <th className="p-4 font-bold">Kısa Kod</th>
                  <th className="p-4 font-bold">İstemci IP</th>
                  <th className="p-4 font-bold">Konum (Ülke / Şehir)</th>
                  <th className="p-4 font-bold">Ağ Sağlayıcı (ISP)</th>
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
    </div>
  );
}