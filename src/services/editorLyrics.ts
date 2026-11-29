import * as vscode from 'vscode';
import { LyricData, PlaybackState } from '../types';

interface FloatingLyricItem {
  text: string;
  spawnedAt: number;
  durationMs: number;
  marginLeftPx: number;
  startOffset: number;
  riseDelta: number;
}

export class EditorLyricsService implements vscode.Disposable {
  private currentPlayback: PlaybackState | null = null;
  private currentLyrics: LyricData | null = null;
  private lastActiveLineIndex: number = -1;
  private activeFloatingItems: FloatingLyricItem[] = [];
  private activeDecorations: vscode.TextEditorDecorationType[] = [];
  private renderTimer: NodeJS.Timeout | null = null;
  private lastRenderSignature: string = '';
  private enabled: boolean = true;
  private lyricOffsetMs: number = 0;

  private readonly disposables: vscode.Disposable[] = [];

  constructor() {
    this.reloadConfig();

    this.disposables.push(
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration('spotifyLyrics')) {
          this.reloadConfig();
        }
      }),
      vscode.window.onDidChangeActiveTextEditor(() => {
        this.clearDecorations();
        this.lastRenderSignature = '';
      }),
      vscode.window.onDidChangeTextEditorVisibleRanges(() => {
        this.lastRenderSignature = '';
      })
    );
  }

  private reloadConfig(): void {
    const config = vscode.workspace.getConfiguration('spotifyLyrics');
    const newEnabled = config.get<boolean>('showInEditor', true);
    this.lyricOffsetMs = config.get<number>('lyricOffsetMs', 0);

    if (this.enabled !== newEnabled) {
      this.enabled = newEnabled;
      if (!this.enabled) {
        this.stopLoop();
        this.clearDecorations();
      } else if (this.currentPlayback?.isPlaying) {
        this.startLoop();
      }
    }
  }

  public updatePlayback(playback: PlaybackState | null): void {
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

  public updateLyrics(lyrics: LyricData | null): void {
    this.currentLyrics = lyrics;
    this.lastActiveLineIndex = -1;
    this.activeFloatingItems = [];
    this.clearDecorations();
    if (this.enabled && this.currentPlayback?.isPlaying) {
      this.tick();
    }
  }

  private startLoop(): void {
    if (this.renderTimer) return;
    this.tick();
    this.renderTimer = setInterval(() => this.tick(), 50);
  }

  private stopLoop(): void {
    if (this.renderTimer) {
      clearInterval(this.renderTimer);
      this.renderTimer = null;
    }
  }

  private tick(): void {
    if (!this.enabled || !this.currentPlayback || !this.currentPlayback.isPlaying) {
      return;
    }

    const now = Date.now();
    const currentMs =
      this.currentPlayback.progressMs +
      (now - this.currentPlayback.timestamp) +
      this.lyricOffsetMs;

    // 1. Check if a new lyric line should spawn
    if (this.currentLyrics && this.currentLyrics.lines.length > 0) {
      const lines = this.currentLyrics.lines;
      let newIndex = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].timeMs <= currentMs) {
          newIndex = i;
        } else {
          break;
        }
      }

      if (newIndex !== this.lastActiveLineIndex && newIndex >= 0) {
        this.lastActiveLineIndex = newIndex;
        const text = lines[newIndex].text.trim();
        if (text) {
          this.activeFloatingItems.push({
            text,
            spawnedAt: now,
            durationMs: 3800,
            marginLeftPx: 24 + Math.floor(Math.random() * 220),
            startOffset: Math.floor(Math.random() * 4),
            riseDelta: Math.floor(Math.random() * 5) - 2,
          });
          if (this.activeFloatingItems.length > 4) {
            this.activeFloatingItems.shift();
          }
        }
      }
    }

    // 2. Prune expired items
    this.activeFloatingItems = this.activeFloatingItems.filter(
      (item) => now - item.spawnedAt < item.durationMs
    );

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

    const usedLines = new Set<number>();
    const frameSpecs: Array<{ line: number; text: string; alpha: number; marginLeftPx: number }> = [];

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
      let alpha: number;
      if (progress < 0.04) {
        alpha = 0.55 + (progress / 0.04) * 0.45;
      } else if (progress < 0.55) {
        alpha = 1.0;
      } else {
        alpha = Math.max(0, 1.0 - (progress - 0.55) / 0.45);
      }
      // Quantize alpha to reduce unnecessary decoration churn
      const quantizedAlpha = Math.round(alpha * 20) / 20;
      if (quantizedAlpha <= 0.02) continue;

      frameSpecs.push({
        line: targetLine,
        text: item.text,
        alpha: quantizedAlpha,
        marginLeftPx: item.marginLeftPx,
      });
    }

    const signature = frameSpecs.map((s) => `${s.line}:${s.alpha}:${s.marginLeftPx}:${s.text}`).join('|');
    if (signature === this.lastRenderSignature) {
      return;
    }
    this.lastRenderSignature = signature;

    const newDecorations: vscode.TextEditorDecorationType[] = [];
    for (const spec of frameSpecs) {
      const lineLength = editor.document.lineAt(spec.line).text.length;
      const pos = new vscode.Position(spec.line, lineLength);
      const range = new vscode.Range(pos, pos);

      const decoType = vscode.window.createTextEditorDecorationType({
        after: {
          contentText: `  ✦ ${spec.text}`,
          color: `rgba(30, 215, 96, ${spec.alpha.toFixed(2)})`,
          backgroundColor: `rgba(16, 20, 28, ${(spec.alpha * 0.78).toFixed(2)})`,
          border: `1px solid rgba(29, 185, 84, ${(spec.alpha * 0.35).toFixed(2)})`,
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

  private clearDecorations(): void {
    for (const deco of this.activeDecorations) {
      deco.dispose();
    }
    this.activeDecorations = [];
    this.lastRenderSignature = '';
  }

  public dispose(): void {
    this.stopLoop();
    this.clearDecorations();
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
