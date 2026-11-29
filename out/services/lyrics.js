"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LyricsService = void 0;
class LyricsService {
    cache = new Map();
    /**
     * Parse LRC synced lyrics text into an array of LyricLine objects
     */
    parseLrc(lrcText) {
        const lines = lrcText.split('\n');
        const result = [];
        const timeRegex = /\[(\d{2,}):(\d{2})(?:\.(\d{2,3}))?\]/g;
        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line)
                continue;
            // Extract all timestamps in case a line has multiple tags: [00:12.34][00:45.67]Repeat lyric
            const matches = Array.from(line.matchAll(timeRegex));
            if (matches.length === 0)
                continue;
            const text = line.replace(timeRegex, '').trim();
            for (const match of matches) {
                const min = parseInt(match[1], 10);
                const sec = parseInt(match[2], 10);
                let ms = 0;
                if (match[3]) {
                    ms = match[3].length === 2 ? parseInt(match[3], 10) * 10 : parseInt(match[3], 10);
                }
                const totalMs = min * 60 * 1000 + sec * 1000 + ms;
                result.push({ timeMs: totalMs, text });
            }
        }
        // Sort by timestamp
        result.sort((a, b) => a.timeMs - b.timeMs);
        // Filter out completely empty intro/outro lines unless followed by text
        return result.filter((item, idx) => item.text.length > 0 || idx < result.length - 1);
    }
    /**
     * Fetch synced lyrics from LRCLIB (free, no API key required)
     */
    async getLyrics(track) {
        const cacheKey = `${track.name.toLowerCase()}:::${track.artists.join(',').toLowerCase()}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey) || null;
        }
        try {
            // 1. Try exact match first
            const exactResult = await this.fetchLrclibGet(track);
            if (exactResult) {
                this.cache.set(cacheKey, exactResult);
                return exactResult;
            }
            // 2. Try search match with cleaned track title
            const cleanedTitle = this.cleanTrackTitle(track.name);
            const searchResult = await this.fetchLrclibSearch(cleanedTitle, track.artists[0]);
            if (searchResult) {
                this.cache.set(cacheKey, searchResult);
                return searchResult;
            }
            // 3. Try fuzzy query search (great for Vietnamese / non-exact artist names)
            const fuzzyQuery = `${cleanedTitle} ${track.artists[0] || ''}`.trim();
            const fuzzyResult = await this.fetchLrclibFuzzySearch(fuzzyQuery);
            if (fuzzyResult) {
                this.cache.set(cacheKey, fuzzyResult);
                return fuzzyResult;
            }
            // 4. Try search with just track title
            const titleOnlySearch = await this.fetchLrclibSearch(cleanedTitle);
            if (titleOnlySearch) {
                this.cache.set(cacheKey, titleOnlySearch);
                return titleOnlySearch;
            }
        }
        catch (err) {
            console.error('Error fetching lyrics from LRCLIB:', err);
        }
        this.cache.set(cacheKey, null);
        return null;
    }
    cleanTrackTitle(title) {
        return title
            .replace(/\s*-\s*remastered(\s*\d{4})?/i, '')
            .replace(/\s*-\s*radio edit/i, '')
            .replace(/\s*-\s*live/i, '')
            .replace(/\s*\(feat\..*?\)/i, '')
            .replace(/\s*\(with.*?\)/i, '')
            .replace(/\s*\[.*?\]/i, '')
            .trim();
    }
    async fetchLrclibGet(track) {
        const params = new URLSearchParams({
            track_name: track.name,
            artist_name: track.artists[0] || '',
            duration: Math.round(track.durationMs / 1000).toString(),
        });
        if (track.albumName) {
            params.append('album_name', track.albumName);
        }
        const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
            headers: {
                'User-Agent': 'VSCode-Spotify-Floating-Lyrics/1.0.0 (https://github.com)',
            },
        });
        if (!res.ok) {
            return null;
        }
        const data = (await res.json());
        return this.parseLrclibResponse(data, track);
    }
    async fetchLrclibFuzzySearch(query) {
        if (!query)
            return null;
        const params = new URLSearchParams({ q: query });
        const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, {
            headers: {
                'User-Agent': 'VSCode-Spotify-Floating-Lyrics/1.0.0 (https://github.com)',
            },
        });
        if (!res.ok)
            return null;
        const list = (await res.json());
        if (!Array.isArray(list) || list.length === 0)
            return null;
        const withSynced = list.find((item) => !!item.syncedLyrics);
        const selected = withSynced || list[0];
        return this.parseLrclibResponse(selected, {
            name: selected.trackName || query,
            artists: [selected.artistName || ''],
        });
    }
    async fetchLrclibSearch(trackName, artistName) {
        const params = new URLSearchParams({
            track_name: trackName,
        });
        if (artistName) {
            params.append('artist_name', artistName);
        }
        const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, {
            headers: {
                'User-Agent': 'VSCode-Spotify-Floating-Lyrics/1.0.0 (https://github.com)',
            },
        });
        if (!res.ok) {
            return null;
        }
        const list = (await res.json());
        if (!Array.isArray(list) || list.length === 0) {
            return null;
        }
        // Prioritize results with synced lyrics
        const withSynced = list.find((item) => !!item.syncedLyrics);
        const selected = withSynced || list[0];
        return this.parseLrclibResponse(selected, {
            name: trackName,
            artists: artistName ? [artistName] : [selected.artistName || ''],
        });
    }
    parseLrclibResponse(data, trackFallback) {
        if (!data)
            return null;
        if (data.syncedLyrics) {
            const parsedLines = this.parseLrc(data.syncedLyrics);
            if (parsedLines.length > 0) {
                return {
                    trackName: data.trackName || trackFallback.name || '',
                    artistName: data.artistName || (trackFallback.artists ? trackFallback.artists.join(', ') : ''),
                    isSynced: true,
                    lines: parsedLines,
                    plainLyrics: data.plainLyrics,
                };
            }
        }
        if (data.plainLyrics) {
            // Split plain lyrics by newline as fallback
            const lines = data.plainLyrics
                .split('\n')
                .map((t) => t.trim())
                .filter((t) => t.length > 0)
                .map((text, idx) => ({
                timeMs: idx * 4000, // Estimate 4s per line if unsynced
                text,
            }));
            return {
                trackName: data.trackName || trackFallback.name || '',
                artistName: data.artistName || (trackFallback.artists ? trackFallback.artists.join(', ') : ''),
                isSynced: false,
                lines,
                plainLyrics: data.plainLyrics,
            };
        }
        return null;
    }
    /**
     * Demo lyrics generator for instant preview
     */
    getDemoData() {
        const demoLrc = `
[00:01.00] ♪ Đang nghe nhạc cùng Spotify Floating Lyrics ♪
[00:04.00] Dòng chữ lời bài hát sẽ tự động xuất hiện từ dưới lên
[00:08.50] Chuyển động nhẹ nhàng lơ lửng...
[00:12.00] Rồi từ từ mờ dần biến mất theo nhịp điệu
[00:16.20] Giao diện hỗ trợ cả thanh bên (Sidebar) và cửa sổ rộng
[00:20.50] Bạn có thể tùy chỉnh cỡ chữ và kiểu hiệu ứng
[00:25.00] Hiệu ứng Rising: Chữ bay từ dưới lên rồi tan biến
[00:29.80] Hiệu ứng Karaoke: Cuộn mượt mà tập trung vào câu hát
[00:34.50] Tự động đồng bộ chuẩn xác với Spotify theo từng mili-giây!
[00:40.00] ♪ Hãy kết nối Spotify của bạn để thưởng thức ngay ♪
    `.trim();
        const track = {
            id: 'demo-track',
            name: 'Floating Lyrics Demo',
            artists: ['Spotify & VS Code'],
            albumName: 'Antigravity Studio',
            albumArtUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300&q=80',
            durationMs: 48000,
        };
        const lyrics = {
            trackName: track.name,
            artistName: track.artists[0],
            isSynced: true,
            lines: this.parseLrc(demoLrc),
        };
        return { track, lyrics };
    }
}
exports.LyricsService = LyricsService;
//# sourceMappingURL=lyrics.js.map