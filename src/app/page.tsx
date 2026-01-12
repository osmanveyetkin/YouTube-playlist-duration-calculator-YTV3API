'use client';

import { useState, useEffect, useCallback } from 'react';
import { CalculationResponse, VideoInfo, RangeStats } from '@/lib/types';
import { useSearchParams, useRouter } from 'next/navigation';

// Saniyeyi farklı formatlarda göster
function formatDurationDetailed(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const formatted =
    hours > 0
      ? `${hours.toString().padStart(2, '0')}:${minutes
        .toString()
        .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      : `${minutes.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`;

  return {
    formatted,
    totalMinutes: Math.round((seconds / 60) * 100) / 100,
    totalHours: Math.round((seconds / 3600) * 100) / 100,
    totalDays: Math.round((seconds / 86400) * 1000) / 1000,
  };
}

export default function Home() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [playlistInput, setPlaylistInput] = useState('');
  const [startIndex, setStartIndex] = useState<number | ''>('');
  const [endIndex, setEndIndex] = useState<number | ''>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CalculationResponse | null>(null);
  const [rangeStats, setRangeStats] = useState<RangeStats | null>(null);
  const [tablePage, setTablePage] = useState(1);
  const itemsPerPage = 25;

  // URL'den parametreleri oku
  useEffect(() => {
    const listParam = searchParams.get('list');
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    if (listParam) {
      setPlaylistInput(listParam);
      if (startParam) setStartIndex(parseInt(startParam) || '');
      if (endParam) setEndIndex(parseInt(endParam) || '');

      // Otomatik hesapla
      setTimeout(() => {
        handleCalculate(listParam, parseInt(startParam || '') || undefined, parseInt(endParam || '') || undefined);
      }, 500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // URL'i güncelle
  const updateURL = useCallback((playlist: string, start?: number, end?: number) => {
    const params = new URLSearchParams();
    if (playlist) params.set('list', playlist);
    if (start) params.set('start', start.toString());
    if (end) params.set('end', end.toString());

    const newURL = params.toString() ? `?${params.toString()}` : '/';
    router.replace(newURL, { scroll: false });
  }, [router]);

  // Hesaplama fonksiyonu
  const handleCalculate = async (playlist?: string, start?: number, end?: number) => {
    const input = playlist || playlistInput;
    const s = start ?? (startIndex || undefined);
    const e = end ?? (endIndex || undefined);

    if (!input.trim()) {
      setError('Lütfen bir playlist URL veya ID girin.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setRangeStats(null);
    setTablePage(1);

    try {
      const response = await fetch('/api/playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playlistInput: input,
          startIndex: s,
          endIndex: e,
        }),
      });

      const data: CalculationResponse = await response.json();

      if (!data.success) {
        setError(data.error || 'Bilinmeyen hata');
        return;
      }

      setResult(data);
      setRangeStats(data.rangeStats || null);
      updateURL(input, s, e);
    } catch {
      setError('Bağlantı hatası. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  // Aralık değiştiğinde yeniden hesapla
  const handleRangeChange = (start?: number, end?: number) => {
    if (result?.data?.videos) {
      const videos = result.data.videos;
      const s = start && start > 0 ? start : 1;
      const e = end && end > 0 ? Math.min(end, videos.length) : videos.length;

      if (s <= e && s <= videos.length) {
        const rangeVideos = videos.slice(s - 1, e);
        const rangeAvailable = rangeVideos.filter((v) => v.status === 'available');
        const rangeDuration = rangeAvailable.reduce((sum, v) => sum + v.seconds, 0);
        const totalDuration = result.data.stats.totalDuration;

        setRangeStats({
          startIndex: s,
          endIndex: Math.min(e, videos.length),
          videoCount: rangeVideos.length,
          totalDuration: rangeDuration,
          averageDuration:
            rangeAvailable.length > 0
              ? Math.round(rangeDuration / rangeAvailable.length)
              : 0,
          percentageOfPlaylist:
            totalDuration > 0
              ? Math.round((rangeDuration / totalDuration) * 10000) / 100
              : 0,
        });
      }

      updateURL(playlistInput, start, end);
    }
  };

  // Hızlı seçim
  const handleQuickSelect = (type: 'all' | 'first10' | 'last10') => {
    if (!result?.data?.videos) return;

    const total = result.data.videos.length;
    let start: number | '' = '';
    let end: number | '' = '';

    switch (type) {
      case 'all':
        start = '';
        end = '';
        break;
      case 'first10':
        start = 1;
        end = Math.min(10, total);
        break;
      case 'last10':
        start = Math.max(1, total - 9);
        end = total;
        break;
    }

    setStartIndex(start);
    setEndIndex(end);
    handleRangeChange(start || undefined, end || undefined);
  };

  // CSV oluştur
  const exportCSV = () => {
    if (!result?.data?.videos) return;

    const headers = ['#', 'Video ID', 'Başlık', 'Süre', 'Saniye', 'Durum'];
    const rows = result.data.videos.map((v) => [
      v.index,
      v.videoId,
      `"${v.title.replace(/"/g, '""')}"`,
      v.duration,
      v.seconds,
      v.status === 'available' ? 'Mevcut' : 'Kullanılamıyor',
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `playlist_${result.data.playlistId}_videos.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Sonuçları kopyala
  const copyResults = () => {
    if (!result?.data) return;

    const stats = result.data.stats;
    const duration = formatDurationDetailed(stats.totalDuration);

    let text = `📋 YouTube Playlist: ${result.data.playlistTitle}\n\n`;
    text += `📊 Toplam Video: ${stats.totalVideos}\n`;
    text += `✅ Izlenebilir: ${stats.availableVideos}\n`;
    text += `❌ Kullanılamaz: ${stats.unavailableVideos}\n\n`;
    text += `⏱️ Toplam Süre: ${duration.formatted}\n`;
    text += `   • ${duration.totalMinutes} dakika\n`;
    text += `   • ${duration.totalHours} saat\n`;
    text += `   • ${duration.totalDays} gün\n`;

    if (rangeStats) {
      const rangeDuration = formatDurationDetailed(rangeStats.totalDuration);
      text += `\n📌 Seçilen Aralık (${rangeStats.startIndex}-${rangeStats.endIndex}):\n`;
      text += `   • ${rangeStats.videoCount} video\n`;
      text += `   • ${rangeDuration.formatted}\n`;
      text += `   • Playlistin %${rangeStats.percentageOfPlaylist}'i\n`;
    }

    navigator.clipboard.writeText(text);
    alert('Sonuçlar panoya kopyalandı!');
  };

  // Sayfalama için videoları filtrele
  const getPaginatedVideos = () => {
    if (!result?.data?.videos) return [];
    const start = (tablePage - 1) * itemsPerPage;
    return result.data.videos.slice(start, start + itemsPerPage);
  };

  const totalPages = result?.data?.videos
    ? Math.ceil(result.data.videos.length / itemsPerPage)
    : 0;

  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            YouTube Playlist Süre Hesaplayıcı
          </h1>
          <p className="text-[var(--muted)] text-lg">
            Oynatma listelerinin toplam süresini ve video detaylarını hesaplayın
          </p>
        </div>

        {/* Input Section */}
        <div className="glass-card mb-8 fade-in">
          <div className="mb-6">
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">
              Playlist URL veya ID
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="https://www.youtube.com/playlist?list=PL... veya PL..."
              value={playlistInput}
              onChange={(e) => setPlaylistInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCalculate()}
            />
          </div>

          {/* Range Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-[var(--muted)] mb-2">
              Aralık Seçimi (opsiyonel)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <div className="range-inputs">
                <input
                  type="number"
                  className="input-field"
                  placeholder="Başlangıç"
                  min={1}
                  value={startIndex}
                  onChange={(e) => {
                    const val = e.target.value ? parseInt(e.target.value) : '';
                    setStartIndex(val);
                    if (result) handleRangeChange(val || undefined, endIndex || undefined);
                  }}
                />
                <span className="range-separator">—</span>
                <input
                  type="number"
                  className="input-field"
                  placeholder="Bitiş"
                  min={1}
                  value={endIndex}
                  onChange={(e) => {
                    const val = e.target.value ? parseInt(e.target.value) : '';
                    setEndIndex(val);
                    if (result) handleRangeChange(startIndex || undefined, val || undefined);
                  }}
                />
              </div>
              {result?.data?.videos && (
                <div className="flex gap-2">
                  <button
                    className={`btn-quick ${!startIndex && !endIndex ? 'active' : ''}`}
                    onClick={() => handleQuickSelect('all')}
                  >
                    Tümü
                  </button>
                  <button className="btn-quick" onClick={() => handleQuickSelect('first10')}>
                    İlk 10
                  </button>
                  <button className="btn-quick" onClick={() => handleQuickSelect('last10')}>
                    Son 10
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            className="btn-primary w-full md:w-auto"
            onClick={() => handleCalculate()}
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="spinner" />
                Hesaplanıyor...
              </>
            ) : (
              <>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" />
                </svg>
                Hesapla
              </>
            )}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="error-message mb-6 fade-in">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            {error}
          </div>
        )}

        {/* Results */}
        {result?.data && (
          <div className="fade-in">
            {/* Playlist Title */}
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-[var(--foreground)]">
                {result.data.playlistTitle}
              </h2>
              <p className="text-sm text-[var(--muted)]">
                ID: {result.data.playlistId}
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {/* Total Duration */}
              <div className="stat-card highlight col-span-2 md:col-span-1">
                <div className="stat-label">Toplam Süre</div>
                <div className="stat-value">
                  {formatDurationDetailed(result.data.stats.totalDuration).formatted}
                </div>
                <div className="stat-sub">
                  {formatDurationDetailed(result.data.stats.totalDuration).totalHours} saat
                </div>
              </div>

              {/* Selected Range */}
              {rangeStats && (
                <div className="stat-card highlight col-span-2 md:col-span-1">
                  <div className="stat-label">
                    Seçilen Aralık ({rangeStats.startIndex}-{rangeStats.endIndex})
                  </div>
                  <div className="stat-value">
                    {formatDurationDetailed(rangeStats.totalDuration).formatted}
                  </div>
                  <div className="stat-sub">
                    %{rangeStats.percentageOfPlaylist} · {rangeStats.videoCount} video
                  </div>
                </div>
              )}

              {/* Video Count */}
              <div className="stat-card">
                <div className="stat-label">Video Sayısı</div>
                <div className="stat-value">{result.data.stats.totalVideos}</div>
                <div className="stat-sub">
                  {result.data.stats.unavailableVideos > 0 && (
                    <span className="text-[var(--error)]">
                      {result.data.stats.unavailableVideos} kullanılamıyor
                    </span>
                  )}
                </div>
              </div>

              {/* Average Duration */}
              <div className="stat-card">
                <div className="stat-label">Ortalama Süre</div>
                <div className="stat-value">
                  {formatDurationDetailed(result.data.stats.averageDuration).formatted}
                </div>
              </div>

              {/* Longest Video */}
              {result.data.stats.longestVideo && (
                <div className="stat-card">
                  <div className="stat-label">En Uzun Video</div>
                  <div className="stat-value text-lg">
                    {result.data.stats.longestVideo.duration}
                  </div>
                  <div className="stat-sub truncate" title={result.data.stats.longestVideo.title}>
                    {result.data.stats.longestVideo.title.slice(0, 30)}...
                  </div>
                </div>
              )}

              {/* Shortest Video */}
              {result.data.stats.shortestVideo && (
                <div className="stat-card">
                  <div className="stat-label">En Kısa Video</div>
                  <div className="stat-value text-lg">
                    {result.data.stats.shortestVideo.duration}
                  </div>
                  <div className="stat-sub truncate" title={result.data.stats.shortestVideo.title}>
                    {result.data.stats.shortestVideo.title.slice(0, 30)}...
                  </div>
                </div>
              )}
            </div>

            {/* Export Buttons */}
            <div className="flex gap-3 mb-6">
              <button className="btn-secondary" onClick={exportCSV}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                CSV İndir
              </button>
              <button className="btn-secondary" onClick={copyResults}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                Sonuçları Kopyala
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  alert('Paylaşılabilir link kopyalandı!');
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                Link Paylaş
              </button>
            </div>

            {/* Video Table */}
            <div className="glass-card">
              <h3 className="text-lg font-semibold mb-4">Video Listesi</h3>
              <div className="table-wrapper">
                <table className="video-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Video ID</th>
                      <th>Başlık</th>
                      <th>Süre</th>
                      <th>Saniye</th>
                      <th>Durum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getPaginatedVideos().map((video: VideoInfo) => (
                      <tr
                        key={video.videoId}
                        className={video.status !== 'available' ? 'unavailable' : ''}
                      >
                        <td className="index">{video.index}</td>
                        <td>
                          <a
                            href={`https://youtube.com/watch?v=${video.videoId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[var(--primary)] hover:underline"
                          >
                            {video.videoId}
                          </a>
                        </td>
                        <td className="title" title={video.title}>
                          {video.title}
                        </td>
                        <td className="duration">{video.duration}</td>
                        <td>{video.seconds}</td>
                        <td>
                          <span className={`status ${video.status}`}>
                            {video.status === 'available' ? 'Mevcut' : 'Kullanılamıyor'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                    disabled={tablePage === 1}
                  >
                    ← Önceki
                  </button>
                  <span>
                    Sayfa {tablePage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setTablePage((p) => Math.min(totalPages, p + 1))}
                    disabled={tablePage === totalPages}
                  >
                    Sonraki →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="text-center text-[var(--muted)] text-sm mt-12">
          <p>YouTube Data API v3 kullanılarak geliştirildi</p>
        </footer>
      </div>
    </main>
  );
}
