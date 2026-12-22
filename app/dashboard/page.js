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

function getTopKey(record) {
  const entries = Object.entries(record);
  if (entries.length === 0) return '—';
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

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

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState(null);
  const [deletingLink, setDeletingLink] = useState(null);

  const router = useRouter();

  const fetchDashboardData = useCallback(async () => {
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
  }, [router]);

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

  useEffect(() => {
    if (!deleteModalOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !deletingLink) {
        setDeleteModalOpen(false);
        setLinkToDelete(null);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [deleteModalOpen, deletingLink]);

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
      setSuccess('Bağlantı oluşturuldu.');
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
    if (deletingLink) return;
    setDeleteModalOpen(false);
    setLinkToDelete(null);
  }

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

  const totalClicks = analytics.length;
  const totalHitsDivisor = totalClicks || 1;
  const topDevice = useMemo(() => getTopKey(metrics.device), [metrics.device]);
  const topBrowser = useMemo(() => getTopKey(metrics.browser), [metrics.browser]);

  const mapOptions = useMemo(() => {
    const countryValues = Object.values(metrics.country);
    const maxVal = countryValues.length > 0 ? Math.max(...countryValues, 1) : 1;

    return {
      chart: {
        map: worldMap,
        backgroundColor: 'transparent',
        height: 320,
      },
      title: { text: null },
      mapNavigation: { enabled: false },
      colorAxis: {
        min: 0,
        max: maxVal,
        stops: [
          [0, '#161a20'],
          [0.35, '#1e3a8a'],
          [0.7, '#2563eb'],
          [1, '#60a5fa'],
        ],
        labels: {
          style: { color: '#9ba3ae', fontSize: '11px' },
        },
      },
      tooltip: {
        backgroundColor: '#111418',
        borderColor: '#303742',
        borderRadius: 6,
        style: {
          color: '#f0f3f6',
          fontSize: '12px',
          fontWeight: '500',
        },
        formatter: function () {
          const count = this.point.value ?? 0;
          return `${this.point.name}: ${count} tıklama`;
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
          name: 'Tıklama',
          states: {
            hover: {
              color: '#60a5fa',
              borderColor: '#93c5fd',
            },
          },
          borderColor: '#22272f',
          borderWidth: 0.5,
          nullColor: '#161a20',
        },
      ],
      credits: { enabled: false },
    };
  }, [metrics.country]);

  if (authLoading || loading || !user) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--text-secondary)] font-mono text-xs">
        Metrikler yükleniyor...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <Header />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Üst Başlık ve Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <Breadcrumbs items={[{ label: 'Dashboard' }]} />
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              Bağlantı ve Analitik Paneli
            </h1>
          </div>
          <button
            type="button"
            onClick={() => fetchDashboardData()}
            disabled={refreshing}
            className="self-start sm:self-auto px-3.5 py-1.5 rounded-md text-xs font-medium border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors disabled:opacity-50"
          >
            {refreshing ? 'Yenileniyor...' : 'Verileri Yenile'}
          </button>
        </div>

        {/* Özet Metrik Şeridi */}
        <section
          aria-label="Özet metrikler"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Toplam Bağlantı</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
              {links.length}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Toplam Tıklama</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
              {totalClicks}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Baskın Cihaz</p>
            <p className="mt-1 text-lg font-medium text-[var(--text-primary)] truncate">
              {topDevice}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Baskın Tarayıcı</p>
            <p className="mt-1 text-lg font-medium text-[var(--text-primary)] truncate">
              {topBrowser}
            </p>
          </div>
        </section>

        {/* Yeni Link Oluşturma Çubuğu */}
        <section
          aria-labelledby="create-link-label"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3"
        >
          <form onSubmit={handleCreate} className="space-y-2">
            <label
              id="create-link-label"
              htmlFor="dashboard-url-input"
              className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Yeni Kısa Bağlantı
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="dashboard-url-input"
                type="url"
                name="url"
                required
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/uzun-baglanti"
                className="flex-1 px-3.5 py-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none transition-colors"
              />
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {actionLoading ? 'Kısaltılıyor...' : 'Kısalt ve İzle'}
              </button>
            </div>
          </form>

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2 rounded-md border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-xs text-[var(--danger-text)]"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="px-3.5 py-2 rounded-md border border-[var(--success)]/40 bg-[var(--success)]/10 text-xs text-[var(--success-text)]"
            >
              {success}
            </div>
          )}
        </section>

        {/* Link Listesi */}
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Oluşturulan Bağlantılar
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
              {links.length} kayıt
            </span>
          </div>

          <div className="max-h-[420px] overflow-y-auto divide-y divide-[var(--border-subtle)] custom-scrollbar">
            {links.length === 0 ? (
              <div className="px-4 py-10 text-center space-y-1">
                <p className="text-sm text-[var(--text-secondary)]">Henüz bağlantı oluşturmadınız.</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Yukarıdaki alandan ilk kısa bağlantınızı oluşturabilirsiniz.
                </p>
              </div>
            ) : (
              links.map((link) => {
                const linkAnalytics = analytics.filter((a) => a.link_id === link.id);
                const clickCount = Math.max(linkAnalytics.length, link.clicks || 0);
                const shortUrl = origin ? `${origin}/${link.short_code}` : `/${link.short_code}`;
                return (
                  <div
                    key={link.id}
                    className={`px-4 py-3 hover:bg-[var(--bg-hover)] transition-colors ${
                      deletingLink === link.id ? 'opacity-40' : 'opacity-100'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2.5">
                          <a
                            href={shortUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-sm font-medium text-[var(--accent-text)] hover:underline"
                          >
                            /{link.short_code}
                          </a>
                          <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                            {clickCount} tıklama
                          </span>
                        </div>
                        <p className="text-xs font-mono text-[var(--text-secondary)] truncate">
                          {link.original_url}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(link.short_code)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                            copiedLink === link.short_code
                              ? 'border-[var(--success)]/50 bg-[var(--success)]/10 text-[var(--success-text)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--text-muted)]'
                          }`}
                        >
                          {copiedLink === link.short_code ? 'Kopyalandı' : 'Kopyala'}
                        </button>
                        <button
                          type="button"
                          aria-label={`/${link.short_code} bağlantısını sil`}
                          onClick={() => openDeleteModal(link)}
                          disabled={deletingLink === link.id}
                          className="px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--danger)]/40 text-[var(--danger-text)] hover:bg-[var(--danger)]/10 transition-colors disabled:opacity-50"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Coğrafi Yoğunluk Haritası */}
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Coğrafi Trafik Yoğunluğu
            </h2>
          </div>
          <div className="p-4">
            {mounted && (
              <HighchartsReact
                highcharts={Highcharts}
                options={mapOptions}
                constructorType={'mapChart'}
              />
            )}
          </div>
        </section>

        {/* Cihaz, Tarayıcı ve İşletim Sistemi Dağılımları */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Cihaz Tipleri
            </h3>
            <div className="space-y-2.5">
              {Object.keys(metrics.device).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] font-mono">Veri yok</p>
              ) : (
                Object.entries(metrics.device).map(([device, count]) => {
                  const pct = Math.round((count / totalHitsDivisor) * 100);
                  return (
                    <div key={device} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono tabular-nums">
                        <span className="text-[var(--text-primary)]">{device}</span>
                        <span className="text-[var(--text-muted)]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[var(--bg-elevated)] rounded-sm overflow-hidden">
                        <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Tarayıcılar
            </h3>
            <div className="space-y-2.5 max-h-[200px] overflow-y-auto pr-1 custom-scrollbar">
              {Object.keys(metrics.browser).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] font-mono">Veri yok</p>
              ) : (
                Object.entries(metrics.browser).map(([browser, count]) => {
                  const pct = Math.round((count / totalHitsDivisor) * 100);
                  return (
                    <div key={browser} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono tabular-nums gap-2">
                        <span className="text-[var(--text-primary)] truncate">{browser}</span>
                        <span className="text-[var(--text-muted)] flex-shrink-0">{count}</span>
                      </div>
                      <div className="w-full h-1.5 bg-[var(--bg-elevated)] rounded-sm overflow-hidden">
                        <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              İşletim Sistemleri
            </h3>
            <div className="space-y-2.5 max-h-[200px] overflow-y-auto pr-1 custom-scrollbar">
              {Object.keys(metrics.os).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] font-mono">Veri yok</p>
              ) : (
                Object.entries(metrics.os).map(([os, count]) => {
                  const pct = Math.round((count / totalHitsDivisor) * 100);
                  return (
                    <div key={os} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono tabular-nums gap-2">
                        <span className="text-[var(--text-primary)] truncate">{os}</span>
                        <span className="text-[var(--text-muted)] flex-shrink-0">{count}</span>
                      </div>
                      <div className="w-full h-1.5 bg-[var(--bg-elevated)] rounded-sm overflow-hidden">
                        <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Canlı Bağlantı Günlüğü */}
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Son Bağlantı Kayıtları
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
              Son {Math.min(analytics.length, 15)} kayıt
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] uppercase">
                  <th className="px-4 py-2.5 font-medium">Kısa Kod</th>
                  <th className="px-4 py-2.5 font-medium">İstemci IP</th>
                  <th className="px-4 py-2.5 font-medium">Konum</th>
                  <th className="px-4 py-2.5 font-medium">Ağ Sağlayıcı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
                {analytics.slice(0, 15).map((log) => {
                  const parentLink = links.find((l) => l.id === log.link_id);
                  return (
                    <tr key={log.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                      <td className="px-4 py-2.5 text-[var(--accent-text)] font-medium">
                        /{parentLink?.short_code || '---'}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">{log.ip}</td>
                      <td className="px-4 py-2.5">
                        <span className="text-[var(--text-primary)] mr-2">{log.country}</span>
                        <span className="text-[var(--text-muted)]">{log.city}</span>
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)] truncate max-w-[240px]">
                        {log.isp}
                      </td>
                    </tr>
                  );
                })}
                {analytics.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-[var(--text-muted)] font-sans">
                      Henüz gelen trafik kaydı bulunmuyor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Silme Onay Diyaloğu */}
      {deleteModalOpen && linkToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-black/70" onClick={closeDeleteModal} />
          <div className="relative w-full max-w-md rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 space-y-4 shadow-xl">
            <div className="space-y-1">
              <h3 id="delete-dialog-title" className="text-base font-semibold text-[var(--text-primary)]">
                Bağlantıyı Sil
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Bu işlem geri alınamaz ve bağlantıya ait analitik kayıtları da siler.
              </p>
            </div>

            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1">
              <p className="text-xs font-mono text-[var(--accent-text)]">/{linkToDelete.short_code}</p>
              <p className="text-xs font-mono text-[var(--text-secondary)] truncate">
                {linkToDelete.original_url}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deletingLink === linkToDelete.id}
                className="px-4 py-2 rounded-md text-xs font-medium border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors disabled:opacity-50"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={() => handleDelete(linkToDelete.id)}
                disabled={deletingLink === linkToDelete.id}
                className="px-4 py-2 rounded-md text-xs font-medium bg-[var(--danger)] hover:opacity-90 text-white transition-opacity disabled:opacity-50"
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
