"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWebviewContent = getWebviewContent;
function getWebviewContent(webview, extensionUri) {
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Spotify Floating Lyrics</title>
  <style>
    :root {
      --bg-color: #0b0e14;
      --card-bg: rgba(255, 255, 255, 0.05);
      --card-border: rgba(255, 255, 255, 0.08);
      --accent: #1db954;
      --accent-glow: rgba(29, 185, 84, 0.4);
      --text-primary: #ffffff;
      --text-secondary: #9aa0a6;
      --text-muted: #5f6368;
      --font-size: 24px;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      user-select: none;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: var(--bg-color);
      color: var(--text-primary);
      height: 100vh;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
    }

    /* Ambient Background Glow */
    .bg-blur {
      position: absolute;
      top: -20%;
      left: -20%;
      width: 140%;
      height: 140%;
      background-size: cover;
      background-position: center;
      filter: blur(60px) brightness(0.22) saturate(1.8);
      opacity: 0.8;
      z-index: 0;
      transition: background-image 1.2s ease-in-out;
      pointer-events: none;
    }

    /* Header & Player Bar */
    header {
      position: relative;
      z-index: 10;
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 12px 16px;
      background: rgba(15, 17, 23, 0.75);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid var(--card-border);
    }

    .track-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .album-cover {
      width: 52px;
      height: 52px;
      border-radius: 8px;
      object-fit: cover;
      background: #1e1e1e;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
      flex-shrink: 0;
      transition: transform 0.3s ease;
    }

    .album-cover.playing {
      animation: pulseCover 3s infinite alternate ease-in-out;
    }

    @keyframes pulseCover {
      0% { transform: scale(1); box-shadow: 0 4px 14px rgba(29, 185, 84, 0.2); }
      100% { transform: scale(1.04); box-shadow: 0 6px 20px rgba(29, 185, 84, 0.45); }
    }

    .track-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .track-title {
      font-size: 15px;
      font-weight: 600;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      letter-spacing: 0.3px;
    }

    .track-artist {
      font-size: 12px;
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .playback-controls {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .btn-icon {
      background: transparent;
      border: none;
      color: var(--text-secondary);
      cursor: pointer;
      padding: 6px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
    }

    .btn-icon:hover {
      color: #fff;
      background: rgba(255, 255, 255, 0.1);
    }

    .btn-play {
      background: var(--accent);
      color: #000;
      width: 32px;
      height: 32px;
    }

    .btn-play:hover {
      background: #1ed760;
      transform: scale(1.08);
      color: #000;
    }

    /* Progress row */
    .progress-row {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 11px;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }

    .progress-bar-container {
      flex: 1;
      height: 4px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 2px;
      overflow: hidden;
      cursor: pointer;
    }

    .progress-bar-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #1db954, #3fe77b);
      border-radius: 2px;
      transition: width 0.15s linear;
    }

    /* Sub Toolbar */
    .sub-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
    }

    .mode-pills {
      display: flex;
      background: rgba(0, 0, 0, 0.35);
      padding: 2px;
      border-radius: 6px;
      border: 1px solid var(--card-border);
    }

    .pill-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 11px;
      cursor: pointer;
      transition: all 0.2s;
    }

    .pill-btn.active {
      background: rgba(29, 185, 84, 0.25);
      color: #1db954;
      font-weight: 600;
    }

    .toolbar-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .mini-btn {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--card-border);
      color: var(--text-secondary);
      border-radius: 4px;
      padding: 2px 7px;
      font-size: 11px;
      cursor: pointer;
      transition: all 0.2s;
    }

    .mini-btn:hover {
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }

    /* LYRICS MAIN STAGE */
    main#lyricsStage {
      position: relative;
      flex: 1;
      z-index: 5;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      /* Smooth top and bottom transparent fade gradient */
      mask-image: linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%);
      -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%);
    }

    /* ======================================================== */
    /* MODE 1: RISING STREAM (Xuất hiện từ dưới lên & mờ dần)   */
    /* ======================================================== */
    .mode-rising-container {
      position: absolute;
      inset: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
      pointer-events: none;
    }

    /* Rising Lyric Line Element */
    .rising-item {
      position: absolute;
      bottom: 5%;
      width: 90%;
      max-width: 800px;
      text-align: center;
      font-size: var(--font-size);
      font-weight: 700;
      line-height: 1.45;
      padding: 12px 20px;
      border-radius: 12px;
      will-change: transform, opacity, filter;
      animation: floatUpAndFade 4.8s cubic-bezier(0.18, 0.89, 0.32, 1) forwards;
      text-shadow: 0 4px 20px rgba(0, 0, 0, 0.8), 0 0 16px var(--accent-glow);
    }

    @keyframes floatUpAndFade {
      0% {
        opacity: 0.3;
        transform: translateY(45px) scale(0.95);
        filter: blur(2px);
        color: rgba(255, 255, 255, 0.7);
      }
      6% {
        opacity: 1;
        transform: translateY(0px) scale(1.05);
        filter: blur(0px);
        color: #ffffff;
      }
      35% {
        opacity: 1;
        transform: translateY(-40px) scale(1);
        filter: blur(0px);
        color: #e5ffe9;
      }
      65% {
        opacity: 0.85;
        transform: translateY(-110px) scale(0.98);
        filter: blur(0.5px);
        color: rgba(255, 255, 255, 0.8);
      }
      85% {
        opacity: 0.35;
        transform: translateY(-190px) scale(0.95);
        filter: blur(3px);
        color: rgba(255, 255, 255, 0.4);
      }
      100% {
        opacity: 0;
        transform: translateY(-260px) scale(0.9);
        filter: blur(8px);
        color: rgba(255, 255, 255, 0);
      }
    }

    /* Highlight badge for the active line */
    .rising-item .glow-spark {
      display: inline-block;
      margin-right: 8px;
      color: #1db954;
      animation: spinGlow 2s infinite linear;
    }

    @keyframes spinGlow {
      0% { transform: scale(1); }
      50% { transform: scale(1.3); filter: drop-shadow(0 0 8px #1db954); }
      100% { transform: scale(1); }
    }

    /* ======================================================== */
    /* MODE 2: KARAOKE FLOW (Cuộn mượt dạng Karaoke)           */
    /* ======================================================== */
    .mode-karaoke-container {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.3, 1);
      will-change: transform;
    }

    .karaoke-line {
      font-size: calc(var(--font-size) * 0.85);
      font-weight: 500;
      color: rgba(255, 255, 255, 0.35);
      padding: 14px 24px;
      text-align: center;
      max-width: 850px;
      border-radius: 8px;
      transition: all 0.35s ease;
      cursor: pointer;
    }

    .karaoke-line.active {
      font-size: var(--font-size);
      font-weight: 700;
      color: #ffffff;
      transform: scale(1.08);
      text-shadow: 0 0 24px var(--accent-glow), 0 2px 10px rgba(0, 0, 0, 0.9);
      background: radial-gradient(ellipse at center, rgba(29, 185, 84, 0.15) 0%, transparent 70%);
    }

    .karaoke-line.passed {
      color: rgba(255, 255, 255, 0.2);
      transform: scale(0.96);
      filter: blur(0.5px);
    }

    /* ======================================================== */
    /* MODE 3: DANMAKU / BUBBLE (Bong bóng nổi lơ lửng)         */
    /* ======================================================== */
    .danmaku-item {
      position: absolute;
      bottom: -10%;
      font-size: calc(var(--font-size) * 0.9);
      font-weight: 600;
      padding: 10px 18px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.12);
      backdrop-filter: blur(8px);
      border-radius: 20px;
      color: #fff;
      animation: floatDanmaku 6s linear forwards;
      white-space: nowrap;
      pointer-events: none;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
    }

    @keyframes floatDanmaku {
      0% {
        opacity: 0;
        transform: translateY(0) translateX(0) scale(0.85);
      }
      15% {
        opacity: 0.95;
        transform: translateY(-80px) translateX(-15px) scale(1);
      }
      50% {
        opacity: 0.9;
        transform: translateY(-240px) translateX(20px) scale(1.02);
      }
      80% {
        opacity: 0.6;
        transform: translateY(-420px) translateX(-10px) scale(0.98);
      }
      100% {
        opacity: 0;
        transform: translateY(-560px) translateX(10px) scale(0.9);
      }
    }

    /* ======================================================== */
    /* MODE 4: WAVE (Sóng lượn bồng bềnh từ dưới lên)           */
    /* ======================================================== */
    .wave-item {
      position: absolute;
      bottom: 4%;
      max-width: 75%;
      font-size: var(--font-size);
      font-weight: 700;
      padding: 10px 18px;
      border-radius: 14px;
      background: linear-gradient(135deg, rgba(0, 229, 255, 0.14), rgba(29, 185, 84, 0.16));
      border: 1px solid rgba(0, 229, 255, 0.35);
      color: #e0f7fa;
      text-shadow: 0 0 18px rgba(0, 229, 255, 0.7);
      animation: floatWave 4.6s ease-in-out forwards;
      pointer-events: none;
    }

    @keyframes floatWave {
      0% { opacity: 0.4; transform: translateY(40px) translateX(0px) rotate(-1.5deg); }
      10% { opacity: 1; transform: translateY(0px) translateX(22px) rotate(1deg); }
      35% { opacity: 1; transform: translateY(-90px) translateX(-24px) rotate(-1.5deg); }
      65% { opacity: 0.8; transform: translateY(-180px) translateX(24px) rotate(1.5deg); }
      100% { opacity: 0; transform: translateY(-290px) translateX(-12px) rotate(0deg); filter: blur(5px); }
    }

    /* ======================================================== */
    /* MODE 5: TYPEWRITER (Gõ chữ rồi bay lên mờ dần)           */
    /* ======================================================== */
    .typewriter-item {
      position: absolute;
      bottom: 6%;
      max-width: 80%;
      font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
      font-size: calc(var(--font-size) * 0.9);
      font-weight: 600;
      padding: 10px 16px;
      border-radius: 8px;
      background: rgba(15, 20, 28, 0.82);
      border-left: 3px solid #1db954;
      color: #a7ffeb;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
      animation: floatTypewriter 4.5s ease-out forwards;
      pointer-events: none;
    }

    @keyframes floatTypewriter {
      0% { opacity: 0.85; transform: translateY(20px); }
      35% { opacity: 1; transform: translateY(0px); }
      75% { opacity: 0.75; transform: translateY(-140px); }
      100% { opacity: 0; transform: translateY(-250px); filter: blur(4px); }
    }

    /* Empty state */
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 16px;
      padding: 40px 20px;
      z-index: 20;
    }

    .empty-icon {
      width: 64px;
      height: 64px;
      color: var(--accent);
      opacity: 0.85;
      animation: pulseCover 2.5s infinite alternate ease-in-out;
    }

    .empty-title {
      font-size: 18px;
      font-weight: 600;
      color: #fff;
    }

    .empty-subtitle {
      font-size: 13px;
      color: var(--text-secondary);
      max-width: 380px;
      line-height: 1.5;
    }

    .btn-action {
      background: var(--accent);
      color: #000;
      border: none;
      font-weight: 600;
      padding: 8px 18px;
      border-radius: 20px;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .btn-action:hover {
      background: #1ed760;
      transform: scale(1.04);
    }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
    }

    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.18);
    }

    /* Instrumental Indicator */
    .instrumental-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      background: rgba(29, 185, 84, 0.15);
      border: 1px solid rgba(29, 185, 84, 0.3);
      border-radius: 24px;
      color: #1db954;
      font-size: 14px;
      font-weight: 600;
      animation: pulseCover 2s infinite alternate;
    }

    /* Synced status indicator */
    .status-tag {
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-muted);
    }

    .status-tag.synced {
      background: rgba(29, 185, 84, 0.18);
      color: #1db954;
    }
  </style>
</head>
<body>

  <!-- Ambient Blurred Background -->
  <div class="bg-blur" id="bgBlur"></div>

  <!-- Header: Current Track & Controls -->
  <header id="header">
    <div class="track-row">
      <img id="albumArt" class="album-cover" src="" alt="Album Art" style="display: none;">
      <div class="track-info">
        <div class="track-title" id="trackTitle">Chưa kết nối Spotify</div>
        <div class="track-artist" id="trackArtist">Hãy bật Spotify hoặc chạy Demo</div>
      </div>
      <div class="playback-controls">
        <button class="btn-icon" id="btnPrev" title="Bài trước (Prev)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
          </svg>
        </button>
        <button class="btn-icon btn-play" id="btnPlayPause" title="Phát / Tạm dừng">
          <svg id="playIcon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z"/>
          </svg>
          <svg id="pauseIcon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="display: none;">
            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
          </svg>
        </button>
        <button class="btn-icon" id="btnNext" title="Bài kế tiếp (Next)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Progress Bar -->
    <div class="progress-row">
      <span id="currentTimeText">0:00</span>
      <div class="progress-bar-container" id="progressBar">
        <div class="progress-bar-fill" id="progressFill"></div>
      </div>
      <span id="durationTimeText">0:00</span>
    </div>

    <!-- Secondary Controls & Mode Switcher -->
    <div class="sub-toolbar">
      <div class="mode-pills">
        <button class="pill-btn active" id="btnModeRising" title="Chữ xuất hiện từ dưới lên rồi mờ dần">Bay lên</button>
        <button class="pill-btn" id="btnModeWave" title="Chữ bay lên uốn lượn theo sóng">Sóng lượn</button>
        <button class="pill-btn" id="btnModeTypewriter" title="Gõ từng chữ rồi bay lên">Gõ chữ</button>
        <button class="pill-btn" id="btnModeDanmaku" title="Bong bóng bay">Bong bóng</button>
        <button class="pill-btn" id="btnModeKaraoke" title="Cuộn mượt mà kiểu Karaoke">Karaoke</button>
      </div>

      <div class="toolbar-actions">
        <span class="status-tag" id="syncStatus">No Lyrics</span>
        <button class="mini-btn" id="btnOffsetMinus" title="Chậm lại 0.5s">-0.5s</button>
        <button class="mini-btn" id="btnOffsetReset" title="Đặt lại độ trễ">0s</button>
        <button class="mini-btn" id="btnOffsetPlus" title="Nhanh hơn 0.5s">+0.5s</button>
        <button class="mini-btn" id="btnFontSmaller" title="Giảm cỡ chữ">A-</button>
        <button class="mini-btn" id="btnFontBigger" title="Tăng cỡ chữ">A+</button>
        <button class="mini-btn" id="btnConnect" title="Kết nối Spotify / Cài đặt">⚙</button>
      </div>
    </div>
  </header>

  <!-- Lyrics Visual Stage -->
  <main id="lyricsStage">
    <!-- Empty / Welcome state -->
    <div class="empty-state" id="emptyState">
      <svg class="empty-icon" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.563.387-.857.207-2.35-1.436-5.308-1.76-8.793-.963-.335.077-.67-.133-.746-.468-.077-.335.132-.67.467-.746 3.809-.871 7.077-.506 9.722 1.113.294.18.387.563.207.857zm1.225-2.723c-.226.368-.71.482-1.078.256-2.69-1.653-6.79-2.133-9.972-1.168-.413.125-.852-.11-.977-.524-.125-.413.11-.852.524-.977 3.633-1.103 8.146-.569 11.247 1.335.368.226.482.71.256 1.078zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71c-.494.15-1.018-.13-1.168-.623-.15-.493.13-1.018.624-1.168 3.532-1.072 9.404-.866 13.115 1.337.445.264.59.838.327 1.282-.264.444-.838.59-1.28.326z"/>
      </svg>
      <div class="empty-title">Spotify Floating Lyrics</div>
      <div class="empty-subtitle">
        Hãy mở Spotify và phát một bài hát, hoặc nhấn "Chạy thử Demo" bên dưới để xem hiệu ứng chữ bay từ dưới lên ngay lập tức!
      </div>
      <div style="display: flex; gap: 10px; margin-top: 10px;">
        <button class="btn-action" id="btnRunDemo">
          ✨ Chạy thử Demo ngay
        </button>
        <button class="btn-action btn-secondary" id="btnLogin">
          Đăng nhập Spotify
        </button>
      </div>
    </div>

    <!-- Mode 1: Rising Container -->
    <div class="mode-rising-container" id="risingContainer" style="display: none;"></div>

    <!-- Mode 2: Karaoke Container -->
    <div class="mode-karaoke-container" id="karaokeContainer" style="display: none;"></div>

    <!-- Mode 3: Danmaku Container -->
    <div class="mode-rising-container" id="danmakuContainer" style="display: none;"></div>
  </main>

  <script>
    const vscode = acquireVsCodeApi();

    // State
    let currentPlayback = null;
    let currentLyrics = null;
    let animationMode = 'rising';
    let fontSize = 24;
    let lyricOffsetMs = 0;
    let activeLineIndex = -1;
    let lastRenderedLineIndex = -1;
    let lastProgressMs = 0;
    let lastTimestamp = 0;
    let isPlaying = false;
    let animFrameId = null;

    // DOM Elements
    const bgBlur = document.getElementById('bgBlur');
    const albumArt = document.getElementById('albumArt');
    const trackTitle = document.getElementById('trackTitle');
    const trackArtist = document.getElementById('trackArtist');
    const playIcon = document.getElementById('playIcon');
    const pauseIcon = document.getElementById('pauseIcon');
    const currentTimeText = document.getElementById('currentTimeText');
    const durationTimeText = document.getElementById('durationTimeText');
    const progressFill = document.getElementById('progressFill');
    const syncStatus = document.getElementById('syncStatus');
    const emptyState = document.getElementById('emptyState');
    const risingContainer = document.getElementById('risingContainer');
    const karaokeContainer = document.getElementById('karaokeContainer');
    const danmakuContainer = document.getElementById('danmakuContainer');
    const lyricsStage = document.getElementById('lyricsStage');

    const btnModeRising = document.getElementById('btnModeRising');
    const btnModeWave = document.getElementById('btnModeWave');
    const btnModeTypewriter = document.getElementById('btnModeTypewriter');
    const btnModeKaraoke = document.getElementById('btnModeKaraoke');
    const btnModeDanmaku = document.getElementById('btnModeDanmaku');

    // Controls
    document.getElementById('btnPlayPause').addEventListener('click', () => {
      vscode.postMessage({ command: 'togglePlayPause' });
    });
    document.getElementById('btnNext').addEventListener('click', () => {
      vscode.postMessage({ command: 'nextTrack' });
    });
    document.getElementById('btnPrev').addEventListener('click', () => {
      vscode.postMessage({ command: 'prevTrack' });
    });
    document.getElementById('btnRunDemo').addEventListener('click', () => {
      vscode.postMessage({ command: 'runDemo' });
    });
    document.getElementById('btnLogin').addEventListener('click', () => {
      vscode.postMessage({ command: 'login' });
    });
    document.getElementById('btnConnect').addEventListener('click', () => {
      vscode.postMessage({ command: 'openSettings' });
    });

    // Font adjustments
    document.getElementById('btnFontBigger').addEventListener('click', () => {
      setFontSize(fontSize + 2);
    });
    document.getElementById('btnFontSmaller').addEventListener('click', () => {
      setFontSize(Math.max(14, fontSize - 2));
    });

    function setFontSize(size) {
      fontSize = size;
      document.documentElement.style.setProperty('--font-size', size + 'px');
      vscode.postMessage({ command: 'updateConfig', key: 'fontSize', value: size });
    }

    // Offset adjustments
    document.getElementById('btnOffsetPlus').addEventListener('click', () => updateOffset(500));
    document.getElementById('btnOffsetMinus').addEventListener('click', () => updateOffset(-500));
    document.getElementById('btnOffsetReset').addEventListener('click', () => setOffset(0));

    function updateOffset(delta) {
      setOffset(lyricOffsetMs + delta);
    }

    function setOffset(val) {
      lyricOffsetMs = val;
      const label = (val >= 0 ? '+' : '') + (val / 1000).toFixed(1) + 's';
      document.getElementById('btnOffsetReset').innerText = label;
      vscode.postMessage({ command: 'updateConfig', key: 'lyricOffsetMs', value: val });
    }

    // Mode Switcher
    function setAnimationMode(mode) {
      animationMode = mode;
      btnModeRising.classList.toggle('active', mode === 'rising');
      btnModeWave.classList.toggle('active', mode === 'wave');
      btnModeTypewriter.classList.toggle('active', mode === 'typewriter');
      btnModeKaraoke.classList.toggle('active', mode === 'karaoke');
      btnModeDanmaku.classList.toggle('active', mode === 'danmaku');

      const usesRisingStage = mode === 'rising' || mode === 'wave' || mode === 'typewriter';
      risingContainer.style.display = usesRisingStage ? 'flex' : 'none';
      karaokeContainer.style.display = mode === 'karaoke' ? 'flex' : 'none';
      danmakuContainer.style.display = mode === 'danmaku' ? 'flex' : 'none';

      // Clear previous mode elements
      risingContainer.innerHTML = '';
      danmakuContainer.innerHTML = '';
      lastRenderedLineIndex = -1;

      if (mode === 'karaoke' && currentLyrics && currentLyrics.lines) {
        renderKaraokeList();
      }

      vscode.postMessage({ command: 'updateConfig', key: 'animationMode', value: mode });
    }

    btnModeRising.addEventListener('click', () => setAnimationMode('rising'));
    btnModeWave.addEventListener('click', () => setAnimationMode('wave'));
    btnModeTypewriter.addEventListener('click', () => setAnimationMode('typewriter'));
    btnModeKaraoke.addEventListener('click', () => setAnimationMode('karaoke'));
    btnModeDanmaku.addEventListener('click', () => setAnimationMode('danmaku'));

    // Format time (ms -> mm:ss)
    function formatTime(ms) {
      if (!ms || ms < 0) return '0:00';
      const totalSec = Math.floor(ms / 1000);
      const min = Math.floor(totalSec / 60);
      const sec = totalSec % 60;
      return min + ':' + (sec < 10 ? '0' : '') + sec;
    }

    // High frequency ticker loop for smooth animations and perfect sync
    function tick() {
      if (currentPlayback) {
        let currentMs = lastProgressMs;
        if (isPlaying) {
          const delta = Date.now() - lastTimestamp;
          currentMs += delta;
        }

        const duration = currentPlayback.track ? currentPlayback.track.durationMs : 0;
        if (duration > 0) {
          const clampedMs = Math.min(currentMs, duration);
          currentTimeText.innerText = formatTime(clampedMs);
          const percent = Math.min(100, Math.max(0, (clampedMs / duration) * 100));
          progressFill.style.width = percent + '%';
        }

        // Lyric sync calculation
        const syncMs = currentMs + lyricOffsetMs;
        updateActiveLyric(syncMs);
      }

      animFrameId = requestAnimationFrame(tick);
    }

    function updateActiveLyric(currentMs) {
      if (!currentLyrics || !currentLyrics.lines || currentLyrics.lines.length === 0) {
        return;
      }

      const lines = currentLyrics.lines;
      let newIndex = -1;

      // Find the active line for current timestamp
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].timeMs <= currentMs) {
          newIndex = i;
        } else {
          break;
        }
      }

      if (newIndex !== activeLineIndex) {
        activeLineIndex = newIndex;
        onActiveLineChange(activeLineIndex);
      }
    }

    function onActiveLineChange(idx) {
      if (idx < 0 || !currentLyrics || !currentLyrics.lines[idx]) return;
      const line = currentLyrics.lines[idx];
      const text = line.text.trim();
      if (!text) return;

      // Avoid repeating the exact line rapidly
      if (lastRenderedLineIndex === idx) return;
      lastRenderedLineIndex = idx;

      if (animationMode === 'rising') {
        spawnRisingLine(text);
      } else if (animationMode === 'wave') {
        spawnWaveLine(text);
      } else if (animationMode === 'typewriter') {
        spawnTypewriterLine(text);
      } else if (animationMode === 'danmaku') {
        spawnDanmakuLine(text);
      } else if (animationMode === 'karaoke') {
        highlightKaraokeLine(idx);
      }
    }

    // SPAWN WAVE LINE
    function spawnWaveLine(text) {
      if (risingContainer.children.length > 6) {
        risingContainer.removeChild(risingContainer.firstElementChild);
      }
      const el = document.createElement('div');
      el.className = 'wave-item';
      el.style.left = (6 + Math.random() * 42) + '%';
      el.style.bottom = (3 + Math.random() * 12) + '%';
      el.innerHTML = '🌊 ' + escapeHtml(text);
      risingContainer.appendChild(el);
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 4600);
    }

    // SPAWN TYPEWRITER LINE
    function spawnTypewriterLine(text) {
      if (risingContainer.children.length > 5) {
        risingContainer.removeChild(risingContainer.firstElementChild);
      }
      const el = document.createElement('div');
      el.className = 'typewriter-item';
      el.style.left = (6 + Math.random() * 35) + '%';
      el.style.bottom = (4 + Math.random() * 14) + '%';
      risingContainer.appendChild(el);

      let charIdx = 0;
      const stepMs = Math.max(15, Math.min(45, Math.floor(900 / Math.max(1, text.length))));
      const typeTimer = setInterval(() => {
        charIdx++;
        if (charIdx >= text.length) {
          el.innerText = text;
          clearInterval(typeTimer);
        } else {
          el.innerText = text.slice(0, charIdx) + '▌';
        }
      }, stepMs);

      setTimeout(() => {
        clearInterval(typeTimer);
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 4500);
    }

    // SPAWN RISING LINE (Chữ xuất hiện từ dưới lên rồi biến mất dần)
    function spawnRisingLine(text) {
      // Remove older elements if too many to keep DOM super light
      if (risingContainer.children.length > 5) {
        risingContainer.removeChild(risingContainer.firstElementChild);
      }

      const el = document.createElement('div');
      el.className = 'rising-item';
      el.style.width = 'auto';
      el.style.maxWidth = '75%';
      el.style.left = (5 + Math.random() * 40) + '%';
      el.style.bottom = (2 + Math.random() * 14) + '%';
      el.innerHTML = '<span class="glow-spark">✦</span> ' + escapeHtml(text);
      risingContainer.appendChild(el);

      // Automatically clean up after animation finishes (4.8s)
      setTimeout(() => {
        if (el.parentNode) {
          el.parentNode.removeChild(el);
        }
      }, 4800);
    }

    // SPAWN DANMAKU LINE
    function spawnDanmakuLine(text) {
      if (danmakuContainer.children.length > 8) {
        danmakuContainer.removeChild(danmakuContainer.firstElementChild);
      }

      const el = document.createElement('div');
      el.className = 'danmaku-item';
      // Randomize horizontal position slightly
      const randomLeft = 10 + Math.random() * 50;
      el.style.left = randomLeft + '%';
      el.innerText = text;
      danmakuContainer.appendChild(el);

      setTimeout(() => {
        if (el.parentNode) {
          el.parentNode.removeChild(el);
        }
      }, 6000);
    }

    // RENDER KARAOKE
    function renderKaraokeList() {
      karaokeContainer.innerHTML = '';
      if (!currentLyrics || !currentLyrics.lines) return;

      currentLyrics.lines.forEach((line, index) => {
        const div = document.createElement('div');
        div.className = 'karaoke-line';
        div.id = 'karaoke-line-' + index;
        div.innerText = line.text || '♪';
        div.addEventListener('click', () => {
          // Future: seek to timeMs
        });
        karaokeContainer.appendChild(div);
      });

      if (activeLineIndex >= 0) {
        highlightKaraokeLine(activeLineIndex);
      }
    }

    function highlightKaraokeLine(idx) {
      const allLines = karaokeContainer.querySelectorAll('.karaoke-line');
      allLines.forEach((el, i) => {
        if (i === idx) {
          el.classList.add('active');
          el.classList.remove('passed');
        } else if (i < idx) {
          el.classList.remove('active');
          el.classList.add('passed');
        } else {
          el.classList.remove('active');
          el.classList.remove('passed');
        }
      });

      const activeEl = document.getElementById('karaoke-line-' + idx);
      if (activeEl) {
        // Scroll so active line is near vertical center of lyricsStage
        const stageHeight = lyricsStage.clientHeight;
        const lineOffsetTop = activeEl.offsetTop;
        const lineHeight = activeEl.clientHeight;
        const targetScroll = -(lineOffsetTop - stageHeight / 2 + lineHeight / 2);
        karaokeContainer.style.transform = 'translateY(' + targetScroll + 'px)';
      }
    }

    function escapeHtml(str) {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    // Listen to messages from extension host
    window.addEventListener('message', (event) => {
      const message = event.data;
      switch (message.type) {
        case 'state':
          handleStateUpdate(message.payload);
          break;
        case 'playback':
          handlePlaybackUpdate(message.payload);
          break;
        case 'lyrics':
          handleLyricsUpdate(message.payload);
          break;
        case 'config':
          handleConfigUpdate(message.payload);
          break;
      }
    });

    function handleStateUpdate(state) {
      if (state.animationMode) {
        setAnimationMode(state.animationMode);
      }
      if (state.fontSize) {
        fontSize = state.fontSize;
        document.documentElement.style.setProperty('--font-size', fontSize + 'px');
      }
      if (typeof state.lyricOffsetMs === 'number') {
        setOffset(state.lyricOffsetMs);
      }
      if (state.playback) {
        handlePlaybackUpdate(state.playback);
      }
      if (state.lyrics) {
        handleLyricsUpdate(state.lyrics);
      }
    }

    function handlePlaybackUpdate(playback) {
      currentPlayback = playback;
      if (!playback || !playback.track) {
        emptyState.style.display = 'flex';
        risingContainer.style.display = 'none';
        karaokeContainer.style.display = 'none';
        danmakuContainer.style.display = 'none';
        trackTitle.innerText = 'Chưa phát nhạc trên Spotify';
        trackArtist.innerText = 'Hãy bật Spotify hoặc nhấn Chạy thử Demo';
        albumArt.style.display = 'none';
        bgBlur.style.backgroundImage = 'none';
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
        isPlaying = false;
        return;
      }

      emptyState.style.display = 'none';
      if (animationMode === 'rising' || animationMode === 'wave' || animationMode === 'typewriter') {
        risingContainer.style.display = 'flex';
      }
      else if (animationMode === 'karaoke') karaokeContainer.style.display = 'flex';
      else if (animationMode === 'danmaku') danmakuContainer.style.display = 'flex';

      const track = playback.track;
      trackTitle.innerText = track.name;
      trackArtist.innerText = track.artists.join(', ');
      durationTimeText.innerText = formatTime(track.durationMs);

      if (track.albumArtUrl) {
        albumArt.src = track.albumArtUrl;
        albumArt.style.display = 'block';
        bgBlur.style.backgroundImage = 'url(' + track.albumArtUrl + ')';
      } else {
        albumArt.style.display = 'none';
      }

      isPlaying = playback.isPlaying;
      lastProgressMs = playback.progressMs;
      lastTimestamp = playback.timestamp || Date.now();

      playIcon.style.display = isPlaying ? 'none' : 'block';
      pauseIcon.style.display = isPlaying ? 'block' : 'none';
      albumArt.classList.toggle('playing', isPlaying);
    }

    function handleLyricsUpdate(lyrics) {
      currentLyrics = lyrics;
      activeLineIndex = -1;
      lastRenderedLineIndex = -1;

      if (!lyrics) {
        syncStatus.innerText = 'Không tìm thấy lời';
        syncStatus.className = 'status-tag';
        if (animationMode === 'karaoke') {
          karaokeContainer.innerHTML = '<div style="color: rgba(255,255,255,0.4); text-align: center; margin-top: 50px;">Không có lời bài hát cho bài này</div>';
        }
        return;
      }

      if (lyrics.isSynced) {
        syncStatus.innerText = 'Synced ✓';
        syncStatus.className = 'status-tag synced';
      } else {
        syncStatus.innerText = 'Plain Text';
        syncStatus.className = 'status-tag';
      }

      if (animationMode === 'karaoke') {
        renderKaraokeList();
      }
    }

    function handleConfigUpdate(config) {
      if (config.fontSize) {
        fontSize = config.fontSize;
        document.documentElement.style.setProperty('--font-size', fontSize + 'px');
      }
      if (config.animationMode && config.animationMode !== animationMode) {
        setAnimationMode(config.animationMode);
      }
      if (typeof config.lyricOffsetMs === 'number') {
        setOffset(config.lyricOffsetMs);
      }
    }

    // Start requestAnimationFrame ticker
    tick();

    // Signal ready
    vscode.postMessage({ command: 'ready' });
  </script>
</body>
</html>`;
}
//# sourceMappingURL=webviewContent.js.map