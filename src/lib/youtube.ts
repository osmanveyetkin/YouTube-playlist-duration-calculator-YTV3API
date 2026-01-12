// YouTube API yardımcı fonksiyonları

import {
    VideoInfo,
    YouTubePlaylistItemsResponse,
    YouTubeVideosResponse,
    YouTubePlaylistItem,
} from './types';

// Basit bellek içi cache (10 dakikalık TTL)
const cache = new Map<string, { data: unknown; expiry: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 dakika

function getFromCache<T>(key: string): T | null {
    const cached = cache.get(key);
    if (cached && cached.expiry > Date.now()) {
        return cached.data as T;
    }
    cache.delete(key);
    return null;
}

function setCache(key: string, data: unknown): void {
    cache.set(key, { data, expiry: Date.now() + CACHE_TTL });
}

/**
 * Farklı URL formatlarından playlist ID'sini çıkarır
 * Desteklenen formatlar:
 * - https://www.youtube.com/playlist?list=PL...
 * - https://youtube.com/playlist?list=PL...
 * - https://www.youtube.com/watch?v=xxx&list=PL...
 * - Sadece "PL..." veya "UU..." gibi ID'ler
 */
export function extractPlaylistId(input: string): string | null {
    if (!input || typeof input !== 'string') {
        return null;
    }

    const trimmed = input.trim();

    // URL ise parse et
    if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
        try {
            const url = new URL(trimmed);
            const listParam = url.searchParams.get('list');
            if (listParam) {
                return listParam;
            }
        } catch {
            // URL parse hatası - devam et
        }
    }

    // Playlist ID formatı kontrolü
    // PL, UU, FL, OL, RD, LL ile başlayan ID'ler geçerli
    const playlistIdPattern = /^(PL|UU|FL|OL|RD|LL)[a-zA-Z0-9_-]+$/;
    if (playlistIdPattern.test(trimmed)) {
        return trimmed;
    }

    // URL'den regex ile çıkarmayı dene
    const regexMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    if (regexMatch) {
        return regexMatch[1];
    }

    return null;
}

/**
 * ISO 8601 duration formatını (PT#H#M#S) saniyeye çevirir
 * Örnekler:
 * - PT1H2M3S -> 3723 saniye
 * - PT5M30S -> 330 saniye
 * - PT45S -> 45 saniye
 * - P1DT12H -> 129600 saniye (1 gün 12 saat)
 */
export function parseISO8601Duration(duration: string): number {
    if (!duration) return 0;

    const regex = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/;
    const matches = duration.match(regex);

    if (!matches) return 0;

    const days = parseInt(matches[1] || '0', 10);
    const hours = parseInt(matches[2] || '0', 10);
    const minutes = parseInt(matches[3] || '0', 10);
    const seconds = parseInt(matches[4] || '0', 10);

    return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}

/**
 * Saniyeyi hh:mm:ss formatına çevirir
 */
export function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
        return `${hours.toString().padStart(2, '0')}:${minutes
            .toString()
            .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`;
}

/**
 * Saniyeyi farklı formatlarda döndürür
 */
export function formatDurationDetailed(seconds: number): {
    formatted: string;
    totalMinutes: number;
    totalHours: number;
    totalDays: number;
} {
    return {
        formatted: formatDuration(seconds),
        totalMinutes: Math.round((seconds / 60) * 100) / 100,
        totalHours: Math.round((seconds / 3600) * 100) / 100,
        totalDays: Math.round((seconds / 86400) * 1000) / 1000,
    };
}

/**
 * Playlist'teki tüm videoları çeker (sayfalama ile)
 * maxResults=50 ile sayfalama yapılır
 */
export async function fetchPlaylistItems(
    playlistId: string,
    apiKey: string
): Promise<{ items: YouTubePlaylistItem[]; title: string }> {
    const cacheKey = `playlist_items_${playlistId}`;
    const cached = getFromCache<{ items: YouTubePlaylistItem[]; title: string }>(cacheKey);
    if (cached) {
        return cached;
    }

    const allItems: YouTubePlaylistItem[] = [];
    let nextPageToken: string | undefined;
    let playlistTitle = '';

    do {
        const params = new URLSearchParams({
            part: 'snippet,status',
            playlistId,
            maxResults: '50',
            key: apiKey,
        });

        if (nextPageToken) {
            params.append('pageToken', nextPageToken);
        }

        const response = await fetch(
            `https://www.googleapis.com/youtube/v3/playlistItems?${params}`
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(
                error.error?.message || `API Hatası: ${response.status}`
            );
        }

        const data: YouTubePlaylistItemsResponse = await response.json();

        // İlk sayfada playlist başlığını al
        if (!playlistTitle && data.items.length > 0) {
            // Playlist başlığı için ayrı bir istek yapmamız gerekiyor
            const playlistResponse = await fetch(
                `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${playlistId}&key=${apiKey}`
            );
            if (playlistResponse.ok) {
                const playlistData = await playlistResponse.json();
                if (playlistData.items?.[0]?.snippet?.title) {
                    playlistTitle = playlistData.items[0].snippet.title;
                }
            }
        }

        allItems.push(...data.items);
        nextPageToken = data.nextPageToken;
    } while (nextPageToken);

    const result = { items: allItems, title: playlistTitle || 'Bilinmeyen Playlist' };
    setCache(cacheKey, result);
    return result;
}

/**
 * Video ID'lerinin süre bilgilerini toplu olarak çeker
 * Maksimum 50 ID per istek (API limiti)
 */
export async function fetchVideoDetails(
    videoIds: string[],
    apiKey: string
): Promise<Map<string, { duration: number; title: string }>> {
    const result = new Map<string, { duration: number; title: string }>();

    // 50'lik paketlere böl
    const batches: string[][] = [];
    for (let i = 0; i < videoIds.length; i += 50) {
        batches.push(videoIds.slice(i, i + 50));
    }

    for (const batch of batches) {
        const cacheKey = `videos_${batch.sort().join(',')}`;
        const cached = getFromCache<Map<string, { duration: number; title: string }>>(cacheKey);

        if (cached) {
            cached.forEach((value, key) => result.set(key, value));
            continue;
        }

        const params = new URLSearchParams({
            part: 'contentDetails,snippet',
            id: batch.join(','),
            key: apiKey,
        });

        const response = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?${params}`
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(
                error.error?.message || `API Hatası: ${response.status}`
            );
        }

        const data: YouTubeVideosResponse = await response.json();
        const batchResult = new Map<string, { duration: number; title: string }>();

        for (const video of data.items) {
            const duration = parseISO8601Duration(
                video.contentDetails?.duration || 'PT0S'
            );
            const title = video.snippet?.title || 'Başlık Yok';
            batchResult.set(video.id, { duration, title });
            result.set(video.id, { duration, title });
        }

        setCache(cacheKey, batchResult);
    }

    return result;
}

/**
 * Playlist'i analiz eder ve tüm video bilgilerini döndürür
 */
export async function analyzePlaylist(
    playlistId: string,
    apiKey: string
): Promise<{ videos: VideoInfo[]; title: string }> {
    // Playlist öğelerini çek
    const { items, title } = await fetchPlaylistItems(playlistId, apiKey);

    // Video ID'lerini topla (dedupe için Set kullan)
    const seenIds = new Set<string>();
    const orderedItems: { videoId: string; title: string; index: number }[] = [];

    items.forEach((item, index) => {
        const videoId = item.snippet.resourceId.videoId;
        if (!seenIds.has(videoId)) {
            seenIds.add(videoId);
            orderedItems.push({
                videoId,
                title: item.snippet.title,
                index: index + 1,
            });
        }
    });

    // Video detaylarını toplu olarak çek
    const videoIds = orderedItems.map((i) => i.videoId);
    const videoDetails = await fetchVideoDetails(videoIds, apiKey);

    // Video bilgilerini oluştur
    const videos: VideoInfo[] = orderedItems.map((item) => {
        const details = videoDetails.get(item.videoId);

        if (!details) {
            // Video bulunamadı (private/deleted)
            return {
                index: item.index,
                videoId: item.videoId,
                title: item.title,
                duration: '00:00',
                seconds: 0,
                status: 'unavailable' as const,
            };
        }

        return {
            index: item.index,
            videoId: item.videoId,
            title: details.title || item.title,
            duration: formatDuration(details.duration),
            seconds: details.duration,
            status: 'available' as const,
        };
    });

    return { videos, title };
}
