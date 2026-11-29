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
exports.SpotifyService = void 0;
const vscode = __importStar(require("vscode"));
const http = __importStar(require("http"));
const crypto = __importStar(require("crypto"));
const SPOTIFY_AUTH_ENDPOINT = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const SCOPES = [
    'user-read-playback-state',
    'user-modify-playback-state',
    'user-read-currently-playing',
].join(' ');
const REDIRECT_PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${REDIRECT_PORT}/callback`;
const SECRET_KEY_ACCESS_TOKEN = 'spotify_access_token';
const SECRET_KEY_REFRESH_TOKEN = 'spotify_refresh_token';
const SECRET_KEY_TOKEN_EXPIRY = 'spotify_token_expiry';
class SpotifyService {
    context;
    secretStorage;
    accessToken = null;
    refreshTokenVal = null;
    tokenExpiry = 0;
    pollTimer = null;
    localServer = null;
    onPlaybackChange = new vscode.EventEmitter();
    onAuthStatusChange = new vscode.EventEmitter();
    lastTrackId = null;
    lastApiError = null;
    lastHttpStatus = 0;
    constructor(context) {
        this.context = context;
        this.secretStorage = context.secrets;
    }
    async initialize() {
        this.accessToken = (await this.secretStorage.get(SECRET_KEY_ACCESS_TOKEN)) || null;
        this.refreshTokenVal = (await this.secretStorage.get(SECRET_KEY_REFRESH_TOKEN)) || null;
        const expiryStr = await this.secretStorage.get(SECRET_KEY_TOKEN_EXPIRY);
        this.tokenExpiry = expiryStr ? parseInt(expiryStr, 10) : 0;
        if (this.accessToken) {
            this.onAuthStatusChange.fire(true);
            this.startPolling();
        }
        else {
            this.onAuthStatusChange.fire(false);
        }
    }
    get isAuthenticated() {
        return !!this.accessToken;
    }
    generateCodeVerifier() {
        return crypto.randomBytes(48).toString('base64url');
    }
    generateCodeChallenge(verifier) {
        return crypto.createHash('sha256').update(verifier).digest('base64url');
    }
    async login() {
        let clientId = vscode.workspace.getConfiguration('spotifyLyrics').get('clientId')?.trim();
        if (!clientId) {
            const input = await vscode.window.showInputBox({
                title: 'Spotify Client ID',
                prompt: 'Nhập Spotify Client ID từ Spotify Developer Dashboard',
                placeHolder: 'e.g. 7d8f... (Nhấn link hướng dẫn nếu chưa có)',
                ignoreFocusOut: true,
            });
            if (!input || !input.trim()) {
                const createAccountAction = 'Tạo Spotify App miễn phí';
                const res = await vscode.window.showWarningMessage('Cần có Spotify Client ID để kết nối tài khoản Spotify của bạn.', createAccountAction);
                if (res === createAccountAction) {
                    vscode.env.openExternal(vscode.Uri.parse('https://developer.spotify.com/dashboard'));
                }
                return false;
            }
            clientId = input.trim();
            await vscode.workspace.getConfiguration('spotifyLyrics').update('clientId', clientId, vscode.ConfigurationTarget.Global);
        }
        const codeVerifier = this.generateCodeVerifier();
        const codeChallenge = this.generateCodeChallenge(codeVerifier);
        const state = crypto.randomBytes(16).toString('hex');
        return new Promise((resolve) => {
            if (this.localServer) {
                try {
                    this.localServer.close();
                }
                catch {
                    // ignore
                }
            }
            this.localServer = http.createServer(async (req, res) => {
                try {
                    if (!req.url || !req.url.startsWith('/callback')) {
                        res.writeHead(404);
                        res.end();
                        return;
                    }
                    const requestUrl = new URL(req.url, `http://127.0.0.1:${REDIRECT_PORT}`);
                    const code = requestUrl.searchParams.get('code');
                    const error = requestUrl.searchParams.get('error');
                    const returnedState = requestUrl.searchParams.get('state');
                    if (error || !code || returnedState !== state) {
                        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
                        res.end('<h2>Đăng nhập Spotify thất bại hoặc bị huỷ. Bạn có thể đóng tab này.</h2>');
                        resolve(false);
                        return;
                    }
                    // Exchange authorization code for access token using PKCE
                    const tokenSuccess = await this.exchangeCodeForToken(clientId, code, codeVerifier);
                    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                    if (tokenSuccess) {
                        res.end(`
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
                <title>Spotify Connected</title>
                <style>
                  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #121212; color: #fff; }
                  .card { text-align: center; background: #181818; padding: 40px; border-radius: 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.5); }
                  .icon { font-size: 50px; color: #1db954; margin-bottom: 16px; }
                  h1 { margin: 0 0 10px 0; color: #1db954; }
                  p { color: #b3b3b3; font-size: 16px; margin: 0; }
                </style>
              </head>
              <body>
                <div class="card">
                  <div class="icon">✓</div>
                  <h1>Kết nối Spotify thành công!</h1>
                  <p>Bạn có thể đóng cửa sổ trình duyệt này và quay lại VS Code.</p>
                </div>
              </body>
              </html>
            `);
                        vscode.window.showInformationMessage('Đã kết nối Spotify thành công! Lời bài hát sẽ hiển thị ngay khi bạn phát nhạc.');
                        this.startPolling();
                        resolve(true);
                    }
                    else {
                        res.end('<h2>Đổi mã Token thất bại. Vui lòng thử lại.</h2>');
                        resolve(false);
                    }
                }
                finally {
                    setTimeout(() => {
                        if (this.localServer) {
                            this.localServer.close();
                            this.localServer = null;
                        }
                    }, 1500);
                }
            });
            this.localServer.listen(REDIRECT_PORT, () => {
                const authUrl = `${SPOTIFY_AUTH_ENDPOINT}?client_id=${encodeURIComponent(clientId)}&response_type=code&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&code_challenge_method=S256&code_challenge=${encodeURIComponent(codeChallenge)}&state=${encodeURIComponent(state)}&scope=${encodeURIComponent(SCOPES)}`;
                vscode.env.openExternal(vscode.Uri.parse(authUrl));
            });
            this.localServer.on('error', (err) => {
                vscode.window.showErrorMessage(`Không thể mở cổng xác thực ${REDIRECT_PORT}: ${err.message}`);
                resolve(false);
            });
        });
    }
    async exchangeCodeForToken(clientId, code, codeVerifier) {
        try {
            const params = new URLSearchParams({
                client_id: clientId,
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: REDIRECT_URI,
                code_verifier: codeVerifier,
            });
            const response = await fetch(SPOTIFY_TOKEN_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: params.toString(),
            });
            if (!response.ok) {
                const errText = await response.text();
                console.error('Spotify token exchange error:', errText);
                return false;
            }
            const data = (await response.json());
            await this.saveTokens(data.access_token, data.refresh_token, data.expires_in);
            return true;
        }
        catch (e) {
            console.error('exchangeCodeForToken exception', e);
            return false;
        }
    }
    async saveTokens(accessToken, refreshToken, expiresIn = 3600) {
        this.accessToken = accessToken;
        await this.secretStorage.store(SECRET_KEY_ACCESS_TOKEN, accessToken);
        if (refreshToken) {
            this.refreshTokenVal = refreshToken;
            await this.secretStorage.store(SECRET_KEY_REFRESH_TOKEN, refreshToken);
        }
        this.tokenExpiry = Date.now() + expiresIn * 1000;
        await this.secretStorage.store(SECRET_KEY_TOKEN_EXPIRY, this.tokenExpiry.toString());
        this.onAuthStatusChange.fire(true);
    }
    async refreshAccessToken() {
        const clientId = vscode.workspace.getConfiguration('spotifyLyrics').get('clientId')?.trim();
        if (!clientId || !this.refreshTokenVal) {
            return false;
        }
        try {
            const params = new URLSearchParams({
                client_id: clientId,
                grant_type: 'refresh_token',
                refresh_token: this.refreshTokenVal,
            });
            const response = await fetch(SPOTIFY_TOKEN_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: params.toString(),
            });
            if (!response.ok) {
                console.error('Refresh token failed:', await response.text());
                return false;
            }
            const data = (await response.json());
            await this.saveTokens(data.access_token, data.refresh_token, data.expires_in);
            return true;
        }
        catch (err) {
            console.error('Refresh token exception:', err);
            return false;
        }
    }
    async getValidToken() {
        if (!this.accessToken) {
            return null;
        }
        // Refresh if within 60 seconds of expiring
        if (Date.now() >= this.tokenExpiry - 60000) {
            const refreshed = await this.refreshAccessToken();
            if (!refreshed) {
                return null;
            }
        }
        return this.accessToken;
    }
    async logout() {
        this.accessToken = null;
        this.refreshTokenVal = null;
        this.tokenExpiry = 0;
        this.stopPolling();
        await this.secretStorage.delete(SECRET_KEY_ACCESS_TOKEN);
        await this.secretStorage.delete(SECRET_KEY_REFRESH_TOKEN);
        await this.secretStorage.delete(SECRET_KEY_TOKEN_EXPIRY);
        this.onAuthStatusChange.fire(false);
        this.onPlaybackChange.fire(null);
        vscode.window.showInformationMessage('Đã đăng xuất Spotify.');
    }
    startPolling() {
        this.stopPolling();
        const interval = vscode.workspace.getConfiguration('spotifyLyrics').get('pollInterval') || 1000;
        // Immediately fetch once
        this.fetchCurrentPlayback();
        this.pollTimer = setInterval(() => {
            this.fetchCurrentPlayback();
        }, interval);
    }
    stopPolling() {
        if (this.pollTimer) {
            clearInterval(this.pollTimer);
            this.pollTimer = null;
        }
    }
    async fetchCurrentPlayback() {
        const token = await this.getValidToken();
        if (!token) {
            return null;
        }
        try {
            const requestStart = Date.now();
            const res = await fetch(`${SPOTIFY_API_BASE}/me/player/currently-playing`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            this.lastHttpStatus = res.status;
            if (res.status === 204) {
                this.lastApiError = null;
                this.onPlaybackChange.fire(null);
                return null;
            }
            if (res.status > 300) {
                if (res.status === 401) {
                    // Token expired unexpectedly, try refreshing
                    const refreshed = await this.refreshAccessToken();
                    if (refreshed) {
                        return this.fetchCurrentPlayback();
                    }
                    if (this.lastApiError !== '401') {
                        this.lastApiError = '401';
                        vscode.window.showWarningMessage('Phiên đăng nhập Spotify đã hết hạn. Vui lòng đăng nhập lại.');
                    }
                }
                else if (res.status === 403) {
                    if (this.lastApiError !== '403') {
                        this.lastApiError = '403';
                        vscode.window.showErrorMessage('Spotify từ chối truy cập (403). Hãy vào Spotify Developer Dashboard -> Settings -> User Management và thêm email tài khoản Spotify của bạn!');
                    }
                }
                else if (res.status === 429) {
                    this.lastApiError = '429 (Quá nhiều yêu cầu)';
                }
                else {
                    this.lastApiError = `HTTP ${res.status}`;
                }
                this.onPlaybackChange.fire(null);
                return null;
            }
            this.lastApiError = null;
            const data = (await res.json());
            const rtt = Date.now() - requestStart;
            if (!data || !data.item) {
                this.onPlaybackChange.fire(null);
                return null;
            }
            const item = data.item;
            const track = {
                id: item.id || '',
                name: item.name || 'Không rõ tên bài hát',
                artists: (item.artists || []).map((a) => a.name),
                albumName: item.album?.name || '',
                albumArtUrl: item.album?.images?.[0]?.url || item.album?.images?.[1]?.url,
                durationMs: item.duration_ms || 0,
            };
            const playback = {
                isPlaying: !!data.is_playing,
                progressMs: data.progress_ms || 0,
                // Compensate for half of network round-trip latency
                timestamp: requestStart + Math.round(rtt / 2),
                track,
                device: data.device?.name,
            };
            this.onPlaybackChange.fire(playback);
            return playback;
        }
        catch (e) {
            console.error('Fetch playback error', e);
            return null;
        }
    }
    async togglePlayPause() {
        const token = await this.getValidToken();
        if (!token) {
            vscode.window.showWarningMessage('Vui lòng kết nối Spotify trước.');
            return;
        }
        try {
            // First get current state
            const stateRes = await fetch(`${SPOTIFY_API_BASE}/me/player`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (stateRes.ok) {
                const state = (await stateRes.json());
                const endpoint = state.is_playing ? 'pause' : 'play';
                await fetch(`${SPOTIFY_API_BASE}/me/player/${endpoint}`, {
                    method: 'PUT',
                    headers: { Authorization: `Bearer ${token}` },
                });
                setTimeout(() => this.fetchCurrentPlayback(), 300);
            }
        }
        catch (e) {
            console.error('Toggle play/pause error', e);
        }
    }
    async nextTrack() {
        const token = await this.getValidToken();
        if (!token)
            return;
        try {
            await fetch(`${SPOTIFY_API_BASE}/me/player/next`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            });
            setTimeout(() => this.fetchCurrentPlayback(), 600);
        }
        catch (e) {
            console.error('Next track error', e);
        }
    }
    async prevTrack() {
        const token = await this.getValidToken();
        if (!token)
            return;
        try {
            await fetch(`${SPOTIFY_API_BASE}/me/player/previous`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            });
            setTimeout(() => this.fetchCurrentPlayback(), 600);
        }
        catch (e) {
            console.error('Previous track error', e);
        }
    }
    dispose() {
        this.stopPolling();
        if (this.localServer) {
            this.localServer.close();
            this.localServer = null;
        }
        this.onPlaybackChange.dispose();
        this.onAuthStatusChange.dispose();
    }
}
exports.SpotifyService = SpotifyService;
//# sourceMappingURL=spotify.js.map