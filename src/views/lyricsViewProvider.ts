import * as vscode from 'vscode';
import { getWebviewContent } from './webviewContent';
import { SpotifyService } from '../services/spotify';
import { LyricsService } from '../services/lyrics';
import { PlaybackState, LyricData, AnimationMode, WebviewState } from '../types';

export class LyricsViewManager implements vscode.WebviewViewProvider {
  public static readonly viewType = 'spotify-lyrics.sidebarView';

  private sidebarWebviewView?: vscode.WebviewView;
  private standalonePanel?: vscode.WebviewPanel;

  private currentPlayback: PlaybackState | null = null;
  private currentLyrics: LyricData | null = null;
  private lastTrackId: string | null = null;

  private isDemoMode: boolean = false;
  private demoTimer: NodeJS.Timeout | null = null;
  private demoProgressMs: number = 0;

  public readonly onPlaybackUpdate = new vscode.EventEmitter<PlaybackState | null>();
  public readonly onLyricsUpdate = new vscode.EventEmitter<LyricData | null>();

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly spotifyService: SpotifyService,
    private readonly lyricsService: LyricsService
  ) {
    // Listen to Spotify playback changes
    this.spotifyService.onPlaybackChange.event((playback) => {
      if (!this.isDemoMode) {
        this.handlePlaybackChange(playback);
      }
    });

    // Listen to settings changes
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('spotifyLyrics')) {
        this.broadcastConfig();
      }
    });
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void {
    this.sidebarWebviewView = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.context.extensionUri],
    };

    webviewView.webview.html = getWebviewContent(webviewView.webview, this.context.extensionUri);

    this.attachMessageListener(webviewView.webview);

    webviewView.onDidDispose(() => {
      this.sidebarWebviewView = undefined;
    });
  }

  public openStandalonePanel(): void {
    if (this.standalonePanel) {
      this.standalonePanel.reveal(vscode.ViewColumn.Beside);
      return;
    }

    this.standalonePanel = vscode.window.createWebviewPanel(
      'spotifyLyricsPanel',
      'Spotify Floating Lyrics',
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [this.context.extensionUri],
      }
    );

    this.standalonePanel.iconPath = vscode.Uri.joinPath(this.context.extensionUri, 'resources', 'spotify-icon.svg');
    this.standalonePanel.webview.html = getWebviewContent(this.standalonePanel.webview, this.context.extensionUri);

    this.attachMessageListener(this.standalonePanel.webview);

    this.standalonePanel.onDidDispose(() => {
      this.standalonePanel = undefined;
    });

    // Send initial state immediately
    this.sendStateToWebview(this.standalonePanel.webview);
  }

  private attachMessageListener(webview: vscode.Webview): void {
    webview.onDidReceiveMessage(async (message) => {
      switch (message.command) {
        case 'ready':
          this.sendStateToWebview(webview);
          break;
        case 'togglePlayPause':
          if (this.isDemoMode) {
            this.toggleDemoPlayPause();
          } else {
            await this.spotifyService.togglePlayPause();
          }
          break;
        case 'nextTrack':
          if (!this.isDemoMode) {
            await this.spotifyService.nextTrack();
          }
          break;
        case 'prevTrack':
          if (!this.isDemoMode) {
            await this.spotifyService.prevTrack();
          }
          break;
        case 'login':
          await this.spotifyService.login();
          break;
        case 'runDemo':
          this.startDemoMode();
          break;
        case 'openSettings':
          vscode.commands.executeCommand('workbench.action.openSettings', 'spotifyLyrics');
          break;
        case 'updateConfig':
          if (message.key && message.value !== undefined) {
            await vscode.workspace
              .getConfiguration('spotifyLyrics')
              .update(message.key, message.value, vscode.ConfigurationTarget.Global);
          }
          break;
      }
    });
  }

  private async handlePlaybackChange(playback: PlaybackState | null): Promise<void> {
    this.currentPlayback = playback;

    if (!playback || !playback.track) {
      this.currentLyrics = null;
      this.lastTrackId = null;
      this.broadcastMessage('playback', null);
      this.broadcastMessage('lyrics', null);
      return;
    }

    this.broadcastMessage('playback', playback);

    // If track changed, fetch new lyrics
    if (playback.track.id !== this.lastTrackId) {
      this.lastTrackId = playback.track.id;
      const lyrics = await this.lyricsService.getLyrics(playback.track);
      this.currentLyrics = lyrics;
      this.broadcastMessage('lyrics', lyrics);
    }
  }

  public startDemoMode(): void {
    this.isDemoMode = true;
    this.spotifyService.stopPolling();

    const { track, lyrics } = this.lyricsService.getDemoData();
    this.currentLyrics = lyrics;
    this.demoProgressMs = 0;

    if (this.demoTimer) {
      clearInterval(this.demoTimer);
    }

    const startTime = Date.now();
    let isPlaying = true;

    this.currentPlayback = {
      isPlaying: true,
      progressMs: 0,
      timestamp: Date.now(),
      track: track,
    };

    this.broadcastMessage('playback', this.currentPlayback);
    this.broadcastMessage('lyrics', lyrics);

    this.demoTimer = setInterval(() => {
      if (!this.isDemoMode || !this.currentPlayback?.isPlaying) return;

      this.demoProgressMs += 1000;
      if (this.demoProgressMs >= track.durationMs) {
        this.demoProgressMs = 0; // Loop demo
      }

      this.currentPlayback = {
        isPlaying: true,
        progressMs: this.demoProgressMs,
        timestamp: Date.now(),
        track: track,
      };

      this.broadcastMessage('playback', this.currentPlayback);
    }, 1000);

    vscode.window.showInformationMessage('Đang phát Chế độ Demo! Lời bài hát đang chuyển động từ dưới lên.');
  }

  private toggleDemoPlayPause(): void {
    if (!this.currentPlayback) return;
    this.currentPlayback.isPlaying = !this.currentPlayback.isPlaying;
    this.currentPlayback.timestamp = Date.now();
    this.broadcastMessage('playback', this.currentPlayback);
  }

  public stopDemoMode(): void {
    if (this.isDemoMode) {
      this.isDemoMode = false;
      if (this.demoTimer) {
        clearInterval(this.demoTimer);
        this.demoTimer = null;
      }
      this.spotifyService.startPolling();
    }
  }

  private sendStateToWebview(webview: vscode.Webview): void {
    const config = vscode.workspace.getConfiguration('spotifyLyrics');
    const state: WebviewState = {
      playback: this.currentPlayback || undefined,
      lyrics: this.currentLyrics || undefined,
      activeLineIndex: -1,
      animationMode: config.get<AnimationMode>('animationMode') || 'rising',
      fontSize: config.get<number>('fontSize') || 24,
      lyricOffsetMs: config.get<number>('lyricOffsetMs') || 0,
      isLoggedIn: this.spotifyService.isAuthenticated,
      isDemoMode: this.isDemoMode,
    };

    webview.postMessage({ type: 'state', payload: state });
  }

  private broadcastMessage(type: string, payload: any): void {
    if (type === 'playback') {
      this.onPlaybackUpdate.fire(payload);
    } else if (type === 'lyrics') {
      this.onLyricsUpdate.fire(payload);
    }

    if (this.sidebarWebviewView) {
      this.sidebarWebviewView.webview.postMessage({ type, payload });
    }
    if (this.standalonePanel) {
      this.standalonePanel.webview.postMessage({ type, payload });
    }
  }

  private broadcastConfig(): void {
    const config = vscode.workspace.getConfiguration('spotifyLyrics');
    const payload = {
      fontSize: config.get<number>('fontSize') || 24,
      animationMode: config.get<AnimationMode>('animationMode') || 'rising',
      lyricOffsetMs: config.get<number>('lyricOffsetMs') || 0,
    };
    this.broadcastMessage('config', payload);
  }

  public dispose(): void {
    if (this.demoTimer) {
      clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
    if (this.standalonePanel) {
      this.standalonePanel.dispose();
    }
    this.onPlaybackUpdate.dispose();
    this.onLyricsUpdate.dispose();
  }
}
