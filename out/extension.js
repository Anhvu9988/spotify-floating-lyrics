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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const spotify_1 = require("./services/spotify");
const lyrics_1 = require("./services/lyrics");
const lyricsViewProvider_1 = require("./views/lyricsViewProvider");
const editorLyrics_1 = require("./services/editorLyrics");
let statusBarItem;
async function activate(context) {
    console.log('Activating Spotify Floating Lyrics Extension...');
    const spotifyService = new spotify_1.SpotifyService(context);
    const lyricsService = new lyrics_1.LyricsService();
    const lyricsViewManager = new lyricsViewProvider_1.LyricsViewManager(context, spotifyService, lyricsService);
    const editorLyricsService = new editorLyrics_1.EditorLyricsService();
    context.subscriptions.push(lyricsViewManager.onPlaybackUpdate.event((playback) => {
        editorLyricsService.updatePlayback(playback);
    }), lyricsViewManager.onLyricsUpdate.event((lyrics) => {
        editorLyricsService.updateLyrics(lyrics);
    }));
    // Register Webview View Provider for Sidebar
    context.subscriptions.push(vscode.window.registerWebviewViewProvider(lyricsViewProvider_1.LyricsViewManager.viewType, lyricsViewManager, {
        webviewOptions: { retainContextWhenHidden: true },
    }));
    // Status Bar Item
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'spotify-lyrics.openLyricsPanel';
    statusBarItem.text = '$(music) Spotify Lyrics';
    statusBarItem.tooltip = 'Nhấn để mở bảng lời bài hát chuyển động';
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);
    // Update status bar on playback changes
    spotifyService.onPlaybackChange.event((playback) => {
        if (playback && playback.track && playback.isPlaying) {
            statusBarItem.text = `$(play) ${playback.track.name} - ${playback.track.artists[0] || ''}`;
            statusBarItem.tooltip = `Đang phát: ${playback.track.name}\nNhấn để xem lời bài hát chuyển động`;
        }
        else if (playback && playback.track) {
            statusBarItem.text = `$(debug-pause) ${playback.track.name}`;
            statusBarItem.tooltip = `Tạm dừng: ${playback.track.name}`;
        }
        else {
            statusBarItem.text = '$(music) Spotify Lyrics';
            statusBarItem.tooltip = 'Nhấn để mở bảng lời bài hát chuyển động';
        }
    });
    // Register Commands
    context.subscriptions.push(vscode.commands.registerCommand('spotify-lyrics.openLyricsPanel', () => {
        lyricsViewManager.openStandalonePanel();
    }), vscode.commands.registerCommand('spotify-lyrics.login', async () => {
        lyricsViewManager.stopDemoMode();
        await spotifyService.login();
    }), vscode.commands.registerCommand('spotify-lyrics.logout', async () => {
        lyricsViewManager.stopDemoMode();
        await spotifyService.logout();
    }), vscode.commands.registerCommand('spotify-lyrics.togglePlayPause', async () => {
        await spotifyService.togglePlayPause();
    }), vscode.commands.registerCommand('spotify-lyrics.nextTrack', async () => {
        await spotifyService.nextTrack();
    }), vscode.commands.registerCommand('spotify-lyrics.prevTrack', async () => {
        await spotifyService.prevTrack();
    }), vscode.commands.registerCommand('spotify-lyrics.demoMode', () => {
        if (!vscode.window.activeTextEditor) {
            lyricsViewManager.openStandalonePanel();
        }
        lyricsViewManager.startDemoMode();
    }), vscode.commands.registerCommand('spotify-lyrics.toggleEditorLyrics', async () => {
        const config = vscode.workspace.getConfiguration('spotifyLyrics');
        const current = config.get('showInEditor', true);
        await config.update('showInEditor', !current, vscode.ConfigurationTarget.Global);
        vscode.window.showInformationMessage(!current
            ? 'Đã bật hiển thị lời bài hát bay trên trình soạn thảo code!'
            : 'Đã tắt hiển thị lời bài hát trên trình soạn thảo code.');
    }), vscode.commands.registerCommand('spotify-lyrics.cycleEditorEffect', async () => {
        const effects = [
            { id: 'neon-random', label: 'Neon Đa Sắc (Ngẫu nhiên)' },
            { id: 'wave', label: 'Sóng Lượn (Wave)' },
            { id: 'typewriter', label: 'Gõ Chữ (Typewriter)' },
            { id: 'rainbow', label: 'Cầu Vồng Chuyển Màu (Rainbow)' },
            { id: 'classic', label: 'Spotify Xanh Cổ Điển' },
        ];
        const config = vscode.workspace.getConfiguration('spotifyLyrics');
        const current = config.get('editorEffect', 'neon-random');
        const currentIndex = effects.findIndex((e) => e.id === current);
        const next = effects[(currentIndex + 1) % effects.length];
        await config.update('editorEffect', next.id, vscode.ConfigurationTarget.Global);
        vscode.window.showInformationMessage(`Hiệu ứng chữ bay trên code: ${next.label}`);
    }), vscode.commands.registerCommand('spotify-lyrics.status', async () => {
        if (!spotifyService.isAuthenticated) {
            vscode.window.showWarningMessage('Chưa đăng nhập Spotify. Hãy chạy lệnh "Spotify Lyrics: Đăng nhập tài khoản Spotify".');
            return;
        }
        const pb = await spotifyService.fetchCurrentPlayback();
        if (spotifyService.lastApiError) {
            vscode.window.showErrorMessage(`Lỗi Spotify API: ${spotifyService.lastApiError}`);
            return;
        }
        if (!pb || !pb.track) {
            vscode.window.showInformationMessage(`Đã kết nối Spotify (HTTP ${spotifyService.lastHttpStatus || 204}), nhưng hiện không có bài hát nào đang phát (hoặc đang ở Private Session / phát file cục bộ).`);
            return;
        }
        vscode.window.showInformationMessage(`Đã kết nối! ${pb.isPlaying ? 'Đang phát' : 'Tạm dừng'}: "${pb.track.name}" - ${pb.track.artists.join(', ')}`);
    }));
    // Cleanups
    context.subscriptions.push(spotifyService);
    context.subscriptions.push(lyricsViewManager);
    context.subscriptions.push(editorLyricsService);
    // Initialize Spotify Auth / Session
    await spotifyService.initialize();
}
function deactivate() {
    if (statusBarItem) {
        statusBarItem.dispose();
    }
}
//# sourceMappingURL=extension.js.map