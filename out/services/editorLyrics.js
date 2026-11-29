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
exports.EditorLyricsService = void 0;
const vscode = __importStar(require("vscode"));
const NEON_PALETTE = [
    [30, 215, 96], // Spotify Green
    [0, 229, 255], // Cyan Neon
    [255, 82, 168], // Hot Pink
    [179, 136, 255], // Electric Violet
    [255, 202, 40], // Warm Gold
];
function hslToRgb(h, s, l) {
    const sNorm = s / 100;
    const lNorm = l / 100;
    const k = (n) => (n + h / 30) % 12;
    const a = sNorm * Math.min(lNorm, 1 - lNorm);
    const f = (n) => lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}
class EditorLyricsService {
    currentPlayback = null;
    currentLyrics = null;
    lastActiveLineIndex = -1;
    activeFloatingItems = [];
    activeDecorations = [];
    renderTimer = null;
    lastRenderSignature = '';
    enabled = true;
    lyricOffsetMs = 0;
    editorEffect = 'neon-random';
    disposables = [];
    constructor() {
        this.reloadConfig();
        this.disposables.push(vscode.workspace.onDidChangeConfiguration((e) => {
            if (e.affectsConfiguration('spotifyLyrics')) {
                this.reloadConfig();
            }
        }), vscode.window.onDidChangeActiveTextEditor(() => {
            this.clearDecorations();
            this.lastRenderSignature = '';
        }), vscode.window.onDidChangeTextEditorVisibleRanges(() => {
            this.lastRenderSignature = '';
        }));
    }
    reloadConfig() {
        const config = vscode.workspace.getConfiguration('spotifyLyrics');
        const newEnabled = config.get('showInEditor', true);
        this.lyricOffsetMs = config.get('lyricOffsetMs', 0);
        this.editorEffect = config.get('editorEffect', 'neon-random');
        this.lastRenderSignature = '';
        if (this.enabled !== newEnabled) {
            this.enabled = newEnabled;
            if (!this.enabled) {
                this.stopLoop();
                this.clearDecorations();
            }
            else if (this.currentPlayback?.isPlaying) {
                this.startLoop();
            }
        }
    }
    updatePlayback(playback) {
        const wasPlaying = this.currentPlayback?.isPlaying ?? false;
        const prevTrackId = this.currentPlayback?.track?.id;
        this.currentPlayback = playback;
        if (!playback || !playback.track || !playback.isPlaying) {
            if (wasPlaying) {
                this.stopLoop();
                this.clearDecorations();
                this.activeFloatingItems = [];
            }
            return;
        }
        if (playback.track.id !== prevTrackId) {
            this.lastActiveLineIndex = -1;
            this.activeFloatingItems = [];
            this.clearDecorations();
        }
        if (this.enabled && !this.renderTimer) {
            this.startLoop();
        }
    }
    updateLyrics(lyrics) {
        this.currentLyrics = lyrics;
        this.lastActiveLineIndex = -1;
        this.activeFloatingItems = [];
        this.clearDecorations();
        if (!lyrics && this.enabled && this.currentPlayback?.track && this.currentPlayback.isPlaying) {
            const rgb = NEON_PALETTE[0];
            this.activeFloatingItems.push({
                text: `♪ Đang phát: ${this.currentPlayback.track.name} (Chưa có lời trên LRCLIB)`,
                spawnedAt: Date.now(),
                durationMs: 4000,
                marginLeftPx: 36,
                startOffset: 1,
                riseDelta: 0,
                rgb,
                hueOffset: 120,
            });
        }
        if (this.enabled && this.currentPlayback?.isPlaying) {
            this.tick();
        }
    }
    startLoop() {
        if (this.renderTimer)
            return;
        this.tick();
        this.renderTimer = setInterval(() => this.tick(), 50);
    }
    stopLoop() {
        if (this.renderTimer) {
            clearInterval(this.renderTimer);
            this.renderTimer = null;
        }
    }
    tick() {
        if (!this.enabled || !this.currentPlayback || !this.currentPlayback.isPlaying) {
            return;
        }
        const now = Date.now();
        const currentMs = this.currentPlayback.progressMs +
            (now - this.currentPlayback.timestamp) +
            this.lyricOffsetMs;
        // 1. Check if a new lyric line should spawn
        if (this.currentLyrics && this.currentLyrics.lines.length > 0) {
            const lines = this.currentLyrics.lines;
            let newIndex = -1;
            for (let i = 0; i < lines.length; i++) {
                if (lines[i].timeMs <= currentMs) {
                    newIndex = i;
                }
                else {
                    break;
                }
            }
            if (newIndex !== this.lastActiveLineIndex && newIndex >= 0) {
                this.lastActiveLineIndex = newIndex;
                const text = lines[newIndex].text.trim();
                if (text) {
                    const rgb = NEON_PALETTE[Math.floor(Math.random() * NEON_PALETTE.length)];
                    this.activeFloatingItems.push({
                        text,
                        spawnedAt: now,
                        durationMs: 3800,
                        marginLeftPx: 24 + Math.floor(Math.random() * 220),
                        startOffset: Math.floor(Math.random() * 4),
                        riseDelta: Math.floor(Math.random() * 5) - 2,
                        rgb,
                        hueOffset: Math.floor(Math.random() * 360),
                    });
                    if (this.activeFloatingItems.length > 4) {
                        this.activeFloatingItems.shift();
                    }
                }
            }
        }
        // 2. Prune expired items
        this.activeFloatingItems = this.activeFloatingItems.filter((item) => now - item.spawnedAt < item.durationMs);
        // 3. Render in active TextEditor
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document.lineCount === 0 || editor.visibleRanges.length === 0) {
            if (this.activeDecorations.length > 0) {
                this.clearDecorations();
            }
            return;
        }
        if (this.activeFloatingItems.length === 0) {
            if (this.activeDecorations.length > 0) {
                this.clearDecorations();
            }
            return;
        }
        const visibleRange = editor.visibleRanges[0];
        const topLine = visibleRange.start.line;
        const bottomLine = Math.min(visibleRange.end.line, editor.document.lineCount - 1);
        const visibleSpan = Math.max(1, bottomLine - topLine);
        const riseLines = Math.min(18, Math.max(4, Math.floor(visibleSpan * 0.65)));
        const startLine = Math.max(topLine, bottomLine - 1);
        const usedLines = new Set();
        const frameSpecs = [];
        // Render newest at the bottom, older higher up
        for (let i = this.activeFloatingItems.length - 1; i >= 0; i--) {
            const item = this.activeFloatingItems[i];
            const progress = Math.min(1, Math.max(0, (now - item.spawnedAt) / item.durationMs));
            const itemStartLine = Math.max(topLine, startLine - item.startOffset);
            const itemRiseLines = Math.max(3, riseLines + item.riseDelta);
            let targetLine = Math.round(itemStartLine - progress * itemRiseLines);
            targetLine = Math.max(0, Math.min(editor.document.lineCount - 1, targetLine));
            // Avoid two lyrics colliding on the exact same line
            while (usedLines.has(targetLine) && targetLine > 0) {
                targetLine--;
            }
            usedLines.add(targetLine);
            // Opacity curve: instant crisp fade in (0..0.04), stay bright (0.04..0.55), fade out (0.55..1.0)
            let alpha;
            if (progress < 0.04) {
                alpha = 0.55 + (progress / 0.04) * 0.45;
            }
            else if (progress < 0.55) {
                alpha = 1.0;
            }
            else {
                alpha = Math.max(0, 1.0 - (progress - 0.55) / 0.45);
            }
            // Quantize alpha to reduce unnecessary decoration churn
            const quantizedAlpha = Math.round(alpha * 20) / 20;
            if (quantizedAlpha <= 0.02)
                continue;
            let displayText = item.text;
            let marginLeftPx = item.marginLeftPx;
            let rgb = item.rgb;
            if (this.editorEffect === 'classic') {
                rgb = [30, 215, 96];
            }
            else if (this.editorEffect === 'wave') {
                marginLeftPx = Math.max(12, item.marginLeftPx + Math.round(Math.sin(progress * Math.PI * 3) * 36));
            }
            else if (this.editorEffect === 'typewriter') {
                if (progress < 0.3) {
                    const charCount = Math.max(1, Math.ceil((progress / 0.3) * item.text.length));
                    displayText = item.text.slice(0, charCount) + '▌';
                }
            }
            else if (this.editorEffect === 'rainbow') {
                rgb = hslToRgb((item.hueOffset + progress * 220) % 360, 90, 65);
            }
            frameSpecs.push({
                line: targetLine,
                text: displayText,
                alpha: quantizedAlpha,
                marginLeftPx,
                rgb,
            });
        }
        const signature = frameSpecs
            .map((s) => `${s.line}:${s.alpha}:${s.marginLeftPx}:${s.rgb.join(',')}:${s.text}`)
            .join('|');
        if (signature === this.lastRenderSignature) {
            return;
        }
        this.lastRenderSignature = signature;
        const newDecorations = [];
        for (const spec of frameSpecs) {
            const lineLength = editor.document.lineAt(spec.line).text.length;
            const pos = new vscode.Position(spec.line, lineLength);
            const range = new vscode.Range(pos, pos);
            const [r, g, b] = spec.rgb;
            const decoType = vscode.window.createTextEditorDecorationType({
                after: {
                    contentText: `  ✦ ${spec.text}`,
                    color: `rgba(${r}, ${g}, ${b}, ${spec.alpha.toFixed(2)})`,
                    backgroundColor: `rgba(16, 20, 28, ${(spec.alpha * 0.78).toFixed(2)})`,
                    border: `1px solid rgba(${r}, ${g}, ${b}, ${(spec.alpha * 0.4).toFixed(2)})`,
                    margin: `0 0 0 ${spec.marginLeftPx}px`,
                    fontStyle: 'italic',
                    fontWeight: '600',
                },
                rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
            });
            editor.setDecorations(decoType, [range]);
            newDecorations.push(decoType);
        }
        // Dispose previous frame decorations after applying new ones to prevent flicker
        for (const oldDeco of this.activeDecorations) {
            oldDeco.dispose();
        }
        this.activeDecorations = newDecorations;
    }
    clearDecorations() {
        for (const deco of this.activeDecorations) {
            deco.dispose();
        }
        this.activeDecorations = [];
        this.lastRenderSignature = '';
    }
    dispose() {
        this.stopLoop();
        this.clearDecorations();
        for (const d of this.disposables) {
            d.dispose();
        }
    }
}
exports.EditorLyricsService = EditorLyricsService;
//# sourceMappingURL=editorLyrics.js.map