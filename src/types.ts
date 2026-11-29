export interface TrackInfo {
  id: string;
  name: string;
  artists: string[];
  albumName: string;
  albumArtUrl?: string;
  durationMs: number;
}

export interface PlaybackState {
  isPlaying: boolean;
  progressMs: number;
  timestamp: number;
  track?: TrackInfo;
  device?: string;
}

export interface LyricLine {
  timeMs: number;
  text: string;
}

export interface LyricData {
  trackName: string;
  artistName: string;
  isSynced: boolean;
  lines: LyricLine[];
  plainLyrics?: string;
}

export type AnimationMode = 'rising' | 'karaoke' | 'danmaku' | 'wave' | 'typewriter';

export type EditorEffect = 'neon-random' | 'wave' | 'typewriter' | 'rainbow' | 'classic';

export interface WebviewState {
  playback?: PlaybackState;
  lyrics?: LyricData;
  activeLineIndex: number;
  animationMode: AnimationMode;
  fontSize: number;
  lyricOffsetMs: number;
  isLoggedIn: boolean;
  isDemoMode: boolean;
  error?: string;
}
