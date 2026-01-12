// TypeScript tipleri

export interface VideoInfo {
    index: number;
    videoId: string;
    title: string;
    duration: string; // hh:mm:ss formatında
    seconds: number;
    status: 'available' | 'unavailable' | 'private' | 'deleted';
}

export interface PlaylistStats {
    totalVideos: number;
    availableVideos: number;
    unavailableVideos: number;
    totalDuration: number; // saniye cinsinden
    averageDuration: number;
    longestVideo: VideoInfo | null;
    shortestVideo: VideoInfo | null;
}

export interface RangeStats {
    startIndex: number;
    endIndex: number;
    videoCount: number;
    totalDuration: number;
    averageDuration: number;
    percentageOfPlaylist: number;
}

export interface PlaylistResult {
    playlistId: string;
    playlistTitle: string;
    videos: VideoInfo[];
    stats: PlaylistStats;
    fetchedAt: string;
}

export interface CalculationRequest {
    playlistInput: string; // URL veya ID
    startIndex?: number;
    endIndex?: number;
}

export interface CalculationResponse {
    success: boolean;
    data?: PlaylistResult;
    rangeStats?: RangeStats;
    error?: string;
}

// YouTube API yanıt tipleri
export interface YouTubePlaylistItem {
    snippet: {
        title: string;
        resourceId: {
            videoId: string;
        };
    };
    status?: {
        privacyStatus: string;
    };
}

export interface YouTubePlaylistItemsResponse {
    items: YouTubePlaylistItem[];
    nextPageToken?: string;
    pageInfo: {
        totalResults: number;
    };
}

export interface YouTubeVideoDetails {
    id: string;
    snippet?: {
        title: string;
    };
    contentDetails?: {
        duration: string;
    };
}

export interface YouTubeVideosResponse {
    items: YouTubeVideoDetails[];
}
