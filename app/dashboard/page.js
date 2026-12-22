'use client';

import { useEffect, useState, useCallback, useMemo, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import {
  createShortUrl,
  deleteShortUrl,
  getDashboardDataAction,
} from '../actions';
import Header from '../../components/Header';
import Breadcrumbs from '../../components/Breadcrumbs';
import { useAuth } from '../../contexts/AuthContext';
import Highcharts from 'highcharts/highmaps';
import HighchartsReact from 'highcharts-react-official';
import worldMap from '@highcharts/map-collection/custom/world.topo.json';

if (typeof Highcharts === 'object') {
  Highcharts.setOptions({
    accessibility: {
      enabled: false,
    },
  });
}

const emptySubscribe = () => () => {};

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const [links, setLinks] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [copiedLink, setCopiedLink] = useState(null);
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ''
  );
  const mounted = Boolean(origin);

  // Silme Modal State'leri
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState(null);
  const [deletingLink, setDeletingLink] = useState(null);

  const router = useRouter();

  const fetchDashboardData = useCallback(
    async () => {
      setRefreshing(true);

      try {
        const res = await getDashboardDataAction();
        if (res?.unauthorized) {
          router.replace('/login');
          return;
        }
        if (res?.error) {
          setError(res.error);
        } else {
          setLinks(res?.links || []);
          setAnalytics(res?.analytics || []);
        }
      } catch {
        setError('Dashboard verileri yüklenirken hata oluştu.');
      } finally {
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }

    let active = true;

    async function loadInitialData() {
      try {
        const res = await getDashboardDataAction();
        if (!active) return;
        if (res?.unauthorized) {
          router.replace('/login');
          return;
        }
        if (res?.error) {
          setError(res.error);
        } else {
          setLinks(res?.links || []);
          setAnalytics(res?.analytics || []);
        }
      } catch {
        if (active) {
          setError('Dashboard verileri yüklenirken hata oluştu.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, [authLoading, user, router]);

  async function handleCreate(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setActionLoading(true);

    const formData = new FormData(e.target);
    const response = await createShortUrl(formData);

    setActionLoading(false);
    if (response.error) {
      setError(response.error);
    } else if (response.data) {
      setUrlInput('');
      setLinks((prev) => [response.data, ...prev]);
      setSuccess('Link başarıyla oluşturuldu!');
      setTimeout(() => setSuccess(null), 3000);
    }
  }

  async function handleCopy(shortCode) {
    const fullUrl = `${origin || window.location.origin}/${shortCode}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(shortCode);
      setTimeout(() => setCopiedLink(null), 2000);
    } catch {
      setError('Panoya kopyalama başarısız oldu.');
    }
  }

  async function handleDelete(linkId) {
    setDeletingLink(linkId);
    const response = await deleteShortUrl(linkId);
    setDeletingLink(null);

    if (response.error) {
      setError(response.error);
    } else {
      setLinks((prev) => prev.filter((l) => l.id !== linkId));
      setAnalytics((prev) => prev.filter((a) => a.link_id !== linkId));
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

  // Veri Metrik Ayrıştırma Motoru
  const metrics = useMemo(() => {
    return analytics.reduce(
      (acc, curr) => {
        const osKey = `${curr.os || 'Diğer'} ${curr.os_version || ''}`.trim();
        acc.os[osKey] = (acc.os[osKey] || 0) + 1;

        const browserKey = `${curr.browser || 'Diğer'} ${curr.browser_version || ''}`.trim();
        acc.browser[browserKey] = (acc.browser[browserKey] || 0) + 1;

        const deviceKey = curr.device_type || 'Bilinmiyor';
        acc.device[deviceKey] = (acc.device[deviceKey] || 0) + 1;

        const countryRaw = (curr.country || '').trim();
        if (/^[a-zA-Z]{2}$/.test(countryRaw)) {
          const code = countryRaw.toLowerCase();
          acc.country[code] = (acc.country[code] || 0) + 1;
        }

        return acc;
      },
      { os: {}, browser: {}, device: {}, country: {} }
    );
  }, [analytics]);

  const totalHits = analytics.length || 1;

  // Tamamen yerel @highcharts/map-collection TopoJSON ile harita konfigürasyonu
  const mapOptions = useMemo(() => {
    const countryValues = Object.values(metrics.country);
    const maxVal = countryValues.length > 0 ? Math.max(...countryValues, 1) : 1;

    return {
      chart: {
        map: worldMap,
        backgroundColor: 'transparent',
        height: 350,
      },
      title: {
        text: null,
      },
      mapNavigation: {
        enabled: false,
      },
      colorAxis: {
        min: 0,
        max: maxVal,
        stops: [
          [0, '#1e293b'],
          [0.2, '#1e40af'],
          [0.5, '#2563eb'],
          [1, '#3b82f6'],
        ],
        labels: {
          style: {
            color: '#94a3b8',
          },
        },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        borderRadius: 12,
        style: {
          color: '#60a5fa',
          fontSize: '12px',
          fontWeight: 'bold',
        },
        formatter: function () {
          const count = this.point.value ?? 0;
          return `${this.point.name}: ${count} Tıklanma`;
        },
      },
      series: [
        {
          type: 'map',
          joinBy: ['hc-key', 'hc-key'],
          data: Object.entries(metrics.country).map(([code, count]) => ({
            'hc-key': code,
            value: count,
          })),
          name: 'Tıklanma',
          states: {
            hover: {
              color: '#60a5fa',
              borderColor: '#93c5fd',
            },
          },
          borderColor: '#334155',
          borderWidth: 0.5,
          nullColor: '#1e293b',
        },
      ],
      credits: {
        enabled: false,
      },
    };
  }, [metrics.country]);

  if (authLoading || loading || !user) {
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
        <section className="bg-slate-900/30 border border-slate-800/60 backdrop-blur-2xl p-6 md:p-8 rounded-3xl shadow-2xl shadow-black/50 space-y-4">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-400/80">
                Analiz Edilecek URL
              </label>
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
          <div className="p-6 border-b border-slate-800/60 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">Oluşturulan Linkler</h2>
              <p className="text-xs text-slate-500 mt-1">Kısaltılan URL&apos;leriniz ve performans metrikleri</p>
            </div>
            <button
              type="button"
              onClick={() => fetchDashboardData()}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/80 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition disabled:opacity-50"
            >
              {refreshing ? 'Yenileniyor...' : 'Yenile'}
            </button>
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
                const linkAnalytics = analytics.filter((a) => a.link_id === link.id);
                const clickCount = Math.max(linkAnalytics.length, link.clicks || 0);
                const shortUrl = origin ? `${origin}/${link.short_code}` : `/${link.short_code}`;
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
                          <span className="px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs font-bold text-blue-400">
                            /{link.short_code}
                          </span>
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
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">
              Ülke bazlı toplam tıklama yoğunluk haritası (yerel harita verisi)
            </p>
          </div>

          <div className="w-full overflow-hidden bg-slate-950/40 border border-slate-900 rounded-2xl p-4">
            {mounted && (
              <HighchartsReact
                highcharts={Highcharts}
                options={mapOptions}
                constructorType={'mapChart'}
              />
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
                        <span className="text-slate-500">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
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
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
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
                        <div
                          className="h-full bg-gradient-to-r from-purple-500 to-purple-400 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Gerçek Zamanlı Trafik Günlüğü */}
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
                  const parentLink = links.find((l) => l.id === log.link_id);
                  return (
                    <tr key={log.id} className="hover:bg-slate-950/40 transition">
                      <td className="p-4 text-blue-400 font-bold">/{parentLink?.short_code || '---'}</td>
                      <td className="p-4 text-slate-400">{log.ip}</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-400 font-sans font-bold mr-2">
                          {log.country}
                        </span>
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
