"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.LyricsViewManager = void 0;
const vscode = __importStar(require("vscode"));
const webviewContent_1 = require("./webviewContent");
class LyricsViewManager {
    context;
    spotifyService;
    lyricsService;
    static viewType = 'spotify-lyrics.sidebarView';
    sidebarWebviewView;
    standalonePanel;
    currentPlayback = null;
    currentLyrics = null;
    lastTrackId = null;
    isDemoMode = false;
    demoTimer = null;
    demoProgressMs = 0;
    onPlaybackUpdate = new vscode.EventEmitter();
    onLyricsUpdate = new vscode.EventEmitter();
    constructor(context, spotifyService, lyricsService) {
        this.context = context;
        this.spotifyService = spotifyService;
        this.lyricsService = lyricsService;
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
    resolveWebviewView(webviewView, context, _token) {
        this.sidebarWebviewView = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this.context.extensionUri],
        };
        webviewView.webview.html = (0, webviewContent_1.getWebviewContent)(webviewView.webview, this.context.extensionUri);
        this.attachMessageListener(webviewView.webview);
        webviewView.onDidDispose(() => {
            this.sidebarWebviewView = undefined;
        });
    }
    openStandalonePanel() {
        if (this.standalonePanel) {
            this.standalonePanel.reveal(vscode.ViewColumn.Beside);
            return;
        }
        this.standalonePanel = vscode.window.createWebviewPanel('spotifyLyricsPanel', 'Spotify Floating Lyrics', vscode.ViewColumn.Beside, {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [this.context.extensionUri],
        });
        this.standalonePanel.iconPath = vscode.Uri.joinPath(this.context.extensionUri, 'resources', 'spotify-icon.svg');
        this.standalonePanel.webview.html = (0, webviewContent_1.getWebviewContent)(this.standalonePanel.webview, this.context.extensionUri);
        this.attachMessageListener(this.standalonePanel.webview);
        this.standalonePanel.onDidDispose(() => {
            this.standalonePanel = undefined;
        });
        // Send initial state immediately
        this.sendStateToWebview(this.standalonePanel.webview);
    }
    attachMessageListener(webview) {
        webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'ready':
                    this.sendStateToWebview(webview);
                    break;
                case 'togglePlayPause':
                    if (this.isDemoMode) {
                        this.toggleDemoPlayPause();
                    }
                    else {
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
    async handlePlaybackChange(playback) {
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
    startDemoMode() {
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
            if (!this.isDemoMode || !this.currentPlayback?.isPlaying)
                return;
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
    toggleDemoPlayPause() {
        if (!this.currentPlayback)
            return;
        this.currentPlayback.isPlaying = !this.currentPlayback.isPlaying;
        this.currentPlayback.timestamp = Date.now();
        this.broadcastMessage('playback', this.currentPlayback);
    }
    stopDemoMode() {
        if (this.isDemoMode) {
            this.isDemoMode = false;
            if (this.demoTimer) {
                clearInterval(this.demoTimer);
                this.demoTimer = null;
            }
            this.spotifyService.startPolling();
        }
    }
    sendStateToWebview(webview) {
        const config = vscode.workspace.getConfiguration('spotifyLyrics');
        const state = {
            playback: this.currentPlayback || undefined,
            lyrics: this.currentLyrics || undefined,
            activeLineIndex: -1,
            animationMode: config.get('animationMode') || 'rising',
            fontSize: config.get('fontSize') || 24,
            lyricOffsetMs: config.get('lyricOffsetMs') || 0,
            isLoggedIn: this.spotifyService.isAuthenticated,
            isDemoMode: this.isDemoMode,
        };
        webview.postMessage({ type: 'state', payload: state });
    }
    broadcastMessage(type, payload) {
        if (type === 'playback') {
            this.onPlaybackUpdate.fire(payload);
        }
        else if (type === 'lyrics') {
            this.onLyricsUpdate.fire(payload);
        }
        if (this.sidebarWebviewView) {
            this.sidebarWebviewView.webview.postMessage({ type, payload });
        }
        if (this.standalonePanel) {
            this.standalonePanel.webview.postMessage({ type, payload });
        }
    }
    broadcastConfig() {
        const config = vscode.workspace.getConfiguration('spotifyLyrics');
        const payload = {
            fontSize: config.get('fontSize') || 24,
            animationMode: config.get('animationMode') || 'rising',
            lyricOffsetMs: config.get('lyricOffsetMs') || 0,
        };
        this.broadcastMessage('config', payload);
    }
    dispose() {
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
exports.LyricsViewManager = LyricsViewManager;
//# sourceMappingURL=lyricsViewProvider.js.map