// API Route - Playlist analizi

import { NextRequest, NextResponse } from 'next/server';
import {
    extractPlaylistId,
    analyzePlaylist,
    formatDurationDetailed,
} from '@/lib/youtube';
import {
    CalculationResponse,
    PlaylistStats,
    RangeStats,
    VideoInfo,
} from '@/lib/types';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { playlistInput, startIndex, endIndex } = body;

        // API key kontrolü
        const apiKey = process.env.YOUTUBE_API_KEY;
        if (!apiKey) {
            return NextResponse.json<CalculationResponse>(
                {
                    success: false,
                    error: 'YouTube API anahtarı yapılandırılmamış. Lütfen .env.local dosyasını kontrol edin.',
                },
                { status: 500 }
            );
        }

        // Playlist ID çıkar
        const playlistId = extractPlaylistId(playlistInput);
        if (!playlistId) {
            return NextResponse.json<CalculationResponse>(
                {
                    success: false,
                    error: 'Geçersiz playlist URL veya ID formatı. Lütfen geçerli bir YouTube playlist linki girin.',
                },
                { status: 400 }
            );
        }

        // Playlist'i analiz et
        const { videos, title } = await analyzePlaylist(playlistId, apiKey);

        if (videos.length === 0) {
            return NextResponse.json<CalculationResponse>(
                {
                    success: false,
                    error: 'Playlist boş veya tüm videolar kullanılamıyor.',
                },
                { status: 404 }
            );
        }

        // İstatistikleri hesapla
        const availableVideos = videos.filter((v) => v.status === 'available');
        const totalDuration = availableVideos.reduce((sum, v) => sum + v.seconds, 0);

        const stats: PlaylistStats = {
            totalVideos: videos.length,
            availableVideos: availableVideos.length,
            unavailableVideos: videos.length - availableVideos.length,
            totalDuration,
            averageDuration:
                availableVideos.length > 0
                    ? Math.round(totalDuration / availableVideos.length)
                    : 0,
            longestVideo:
                availableVideos.length > 0
                    ? availableVideos.reduce((max, v) =>
                        v.seconds > max.seconds ? v : max
                    )
                    : null,
            shortestVideo:
                availableVideos.length > 0
                    ? availableVideos.reduce((min, v) =>
                        v.seconds < min.seconds ? v : min
                    )
                    : null,
        };

        // Aralık istatistiklerini hesapla
        let rangeStats: RangeStats | undefined;

        const start = startIndex && startIndex > 0 ? startIndex : 1;
        const end =
            endIndex && endIndex > 0 ? Math.min(endIndex, videos.length) : videos.length;

        if (start <= end && start <= videos.length) {
            const rangeVideos = videos.slice(start - 1, end);
            const rangeAvailable = rangeVideos.filter((v) => v.status === 'available');
            const rangeDuration = rangeAvailable.reduce((sum, v) => sum + v.seconds, 0);

            rangeStats = {
                startIndex: start,
                endIndex: Math.min(end, videos.length),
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
            };
        }

        return NextResponse.json<CalculationResponse>({
            success: true,
            data: {
                playlistId,
                playlistTitle: title,
                videos,
                stats,
                fetchedAt: new Date().toISOString(),
            },
            rangeStats,
        });
    } catch (error) {
        console.error('Playlist analiz hatası:', error);

        let errorMessage = 'Beklenmeyen bir hata oluştu.';

        if (error instanceof Error) {
            if (error.message.includes('playlistNotFound')) {
                errorMessage = 'Playlist bulunamadı. Lütfen playlist ID\'sini kontrol edin.';
            } else if (error.message.includes('quotaExceeded')) {
                errorMessage = 'YouTube API kotası aşıldı. Lütfen daha sonra tekrar deneyin.';
            } else if (error.message.includes('forbidden')) {
                errorMessage = 'Bu playlist\'e erişim izni yok. Playlist gizli veya özel olabilir.';
            } else {
                errorMessage = error.message;
            }
        }

        return NextResponse.json<CalculationResponse>(
            {
                success: false,
                error: errorMessage,
            },
            { status: 500 }
        );
    }
}
