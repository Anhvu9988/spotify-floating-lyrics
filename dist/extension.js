"use strict";var H=Object.create;var I=Object.defineProperty;var W=Object.getOwnPropertyDescriptor;var j=Object.getOwnPropertyNames;var Y=Object.getPrototypeOf,G=Object.prototype.hasOwnProperty;var q=(r,e)=>{for(var t in e)I(r,t,{get:e[t],enumerable:!0})},N=(r,e,t,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let n of j(e))!G.call(r,n)&&n!==t&&I(r,n,{get:()=>e[n],enumerable:!(i=W(e,n))||i.enumerable});return r};var w=(r,e,t)=>(t=r!=null?H(Y(r)):{},N(e||!r||!r.__esModule?I(t,"default",{value:r,enumerable:!0}):t,r)),X=r=>N(I({},"__esModule",{value:!0}),r);var te={};q(te,{activate:()=>Z,deactivate:()=>ee});module.exports=X(te);var p=w(require("vscode"));var c=w(require("vscode")),K=w(require("http")),L=w(require("crypto")),J="https://accounts.spotify.com/authorize",$="https://accounts.spotify.com/api/token",S="https://api.spotify.com/v1",Q=["user-read-playback-state","user-modify-playback-state","user-read-currently-playing"].join(" "),E=8888,V=`http://127.0.0.1:${E}/callback`,z="spotify_access_token",O="spotify_refresh_token",_="spotify_token_expiry",D=class{constructor(e){this.context=e;this.secretStorage=e.secrets}secretStorage;accessToken=null;refreshTokenVal=null;tokenExpiry=0;pollTimer=null;localServer=null;onPlaybackChange=new c.EventEmitter;onAuthStatusChange=new c.EventEmitter;lastTrackId=null;async initialize(){this.accessToken=await this.secretStorage.get(z)||null,this.refreshTokenVal=await this.secretStorage.get(O)||null;let e=await this.secretStorage.get(_);this.tokenExpiry=e?parseInt(e,10):0,this.accessToken?(this.onAuthStatusChange.fire(!0),this.startPolling()):this.onAuthStatusChange.fire(!1)}get isAuthenticated(){return!!this.accessToken}generateCodeVerifier(){return L.randomBytes(48).toString("base64url")}generateCodeChallenge(e){return L.createHash("sha256").update(e).digest("base64url")}async login(){let e=c.workspace.getConfiguration("spotifyLyrics").get("clientId")?.trim();if(!e){let a=await c.window.showInputBox({title:"Spotify Client ID",prompt:"Nh\u1EADp Spotify Client ID t\u1EEB Spotify Developer Dashboard",placeHolder:"e.g. 7d8f... (Nh\u1EA5n link h\u01B0\u1EDBng d\u1EABn n\u1EBFu ch\u01B0a c\xF3)",ignoreFocusOut:!0});if(!a||!a.trim()){let s="T\u1EA1o Spotify App mi\u1EC5n ph\xED";return await c.window.showWarningMessage("C\u1EA7n c\xF3 Spotify Client ID \u0111\u1EC3 k\u1EBFt n\u1ED1i t\xE0i kho\u1EA3n Spotify c\u1EE7a b\u1EA1n.",s)===s&&c.env.openExternal(c.Uri.parse("https://developer.spotify.com/dashboard")),!1}e=a.trim(),await c.workspace.getConfiguration("spotifyLyrics").update("clientId",e,c.ConfigurationTarget.Global)}let t=this.generateCodeVerifier(),i=this.generateCodeChallenge(t),n=L.randomBytes(16).toString("hex");return new Promise(a=>{if(this.localServer)try{this.localServer.close()}catch{}this.localServer=K.createServer(async(s,l)=>{try{if(!s.url||!s.url.startsWith("/callback")){l.writeHead(404),l.end();return}let y=new URL(s.url,`http://127.0.0.1:${E}`),u=y.searchParams.get("code"),x=y.searchParams.get("error"),b=y.searchParams.get("state");if(x||!u||b!==n){l.writeHead(400,{"Content-Type":"text/html; charset=utf-8"}),l.end("<h2>\u0110\u0103ng nh\u1EADp Spotify th\u1EA5t b\u1EA1i ho\u1EB7c b\u1ECB hu\u1EF7. B\u1EA1n c\xF3 th\u1EC3 \u0111\xF3ng tab n\xE0y.</h2>"),a(!1);return}let v=await this.exchangeCodeForToken(e,u,t);l.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}),v?(l.end(`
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
                  <div class="icon">\u2713</div>
                  <h1>K\u1EBFt n\u1ED1i Spotify th\xE0nh c\xF4ng!</h1>
                  <p>B\u1EA1n c\xF3 th\u1EC3 \u0111\xF3ng c\u1EEDa s\u1ED5 tr\xECnh duy\u1EC7t n\xE0y v\xE0 quay l\u1EA1i VS Code.</p>
                </div>
              </body>
              </html>
            `),c.window.showInformationMessage("\u0110\xE3 k\u1EBFt n\u1ED1i Spotify th\xE0nh c\xF4ng! L\u1EDDi b\xE0i h\xE1t s\u1EBD hi\u1EC3n th\u1ECB ngay khi b\u1EA1n ph\xE1t nh\u1EA1c."),this.startPolling(),a(!0)):(l.end("<h2>\u0110\u1ED5i m\xE3 Token th\u1EA5t b\u1EA1i. Vui l\xF2ng th\u1EED l\u1EA1i.</h2>"),a(!1))}finally{setTimeout(()=>{this.localServer&&(this.localServer.close(),this.localServer=null)},1500)}}),this.localServer.listen(E,()=>{let s=`${J}?client_id=${encodeURIComponent(e)}&response_type=code&redirect_uri=${encodeURIComponent(V)}&code_challenge_method=S256&code_challenge=${encodeURIComponent(i)}&state=${encodeURIComponent(n)}&scope=${encodeURIComponent(Q)}`;c.env.openExternal(c.Uri.parse(s))}),this.localServer.on("error",s=>{c.window.showErrorMessage(`Kh\xF4ng th\u1EC3 m\u1EDF c\u1ED5ng x\xE1c th\u1EF1c ${E}: ${s.message}`),a(!1)})})}async exchangeCodeForToken(e,t,i){try{let n=new URLSearchParams({client_id:e,grant_type:"authorization_code",code:t,redirect_uri:V,code_verifier:i}),a=await fetch($,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:n.toString()});if(!a.ok){let l=await a.text();return console.error("Spotify token exchange error:",l),!1}let s=await a.json();return await this.saveTokens(s.access_token,s.refresh_token,s.expires_in),!0}catch(n){return console.error("exchangeCodeForToken exception",n),!1}}async saveTokens(e,t,i=3600){this.accessToken=e,await this.secretStorage.store(z,e),t&&(this.refreshTokenVal=t,await this.secretStorage.store(O,t)),this.tokenExpiry=Date.now()+i*1e3,await this.secretStorage.store(_,this.tokenExpiry.toString()),this.onAuthStatusChange.fire(!0)}async refreshAccessToken(){let e=c.workspace.getConfiguration("spotifyLyrics").get("clientId")?.trim();if(!e||!this.refreshTokenVal)return!1;try{let t=new URLSearchParams({client_id:e,grant_type:"refresh_token",refresh_token:this.refreshTokenVal}),i=await fetch($,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:t.toString()});if(!i.ok)return console.error("Refresh token failed:",await i.text()),!1;let n=await i.json();return await this.saveTokens(n.access_token,n.refresh_token,n.expires_in),!0}catch(t){return console.error("Refresh token exception:",t),!1}}async getValidToken(){return!this.accessToken||Date.now()>=this.tokenExpiry-6e4&&!await this.refreshAccessToken()?null:this.accessToken}async logout(){this.accessToken=null,this.refreshTokenVal=null,this.tokenExpiry=0,this.stopPolling(),await this.secretStorage.delete(z),await this.secretStorage.delete(O),await this.secretStorage.delete(_),this.onAuthStatusChange.fire(!1),this.onPlaybackChange.fire(null),c.window.showInformationMessage("\u0110\xE3 \u0111\u0103ng xu\u1EA5t Spotify.")}startPolling(){this.stopPolling();let e=c.workspace.getConfiguration("spotifyLyrics").get("pollInterval")||1e3;this.fetchCurrentPlayback(),this.pollTimer=setInterval(()=>{this.fetchCurrentPlayback()},e)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}async fetchCurrentPlayback(){let e=await this.getValidToken();if(!e)return null;try{let t=Date.now(),i=await fetch(`${S}/me/player/currently-playing`,{headers:{Authorization:`Bearer ${e}`}});if(i.status===204||i.status>300)return i.status===401&&await this.refreshAccessToken()?this.fetchCurrentPlayback():(this.onPlaybackChange.fire(null),null);let n=await i.json(),a=Date.now()-t;if(!n||!n.item)return this.onPlaybackChange.fire(null),null;let s=n.item,l={id:s.id||"",name:s.name||"Kh\xF4ng r\xF5 t\xEAn b\xE0i h\xE1t",artists:(s.artists||[]).map(u=>u.name),albumName:s.album?.name||"",albumArtUrl:s.album?.images?.[0]?.url||s.album?.images?.[1]?.url,durationMs:s.duration_ms||0},y={isPlaying:!!n.is_playing,progressMs:n.progress_ms||0,timestamp:t+Math.round(a/2),track:l,device:n.device?.name};return this.onPlaybackChange.fire(y),y}catch(t){return console.error("Fetch playback error",t),null}}async togglePlayPause(){let e=await this.getValidToken();if(!e){c.window.showWarningMessage("Vui l\xF2ng k\u1EBFt n\u1ED1i Spotify tr\u01B0\u1EDBc.");return}try{let t=await fetch(`${S}/me/player`,{headers:{Authorization:`Bearer ${e}`}});if(t.ok){let n=(await t.json()).is_playing?"pause":"play";await fetch(`${S}/me/player/${n}`,{method:"PUT",headers:{Authorization:`Bearer ${e}`}}),setTimeout(()=>this.fetchCurrentPlayback(),300)}}catch(t){console.error("Toggle play/pause error",t)}}async nextTrack(){let e=await this.getValidToken();if(e)try{await fetch(`${S}/me/player/next`,{method:"POST",headers:{Authorization:`Bearer ${e}`}}),setTimeout(()=>this.fetchCurrentPlayback(),600)}catch(t){console.error("Next track error",t)}}async prevTrack(){let e=await this.getValidToken();if(e)try{await fetch(`${S}/me/player/previous`,{method:"POST",headers:{Authorization:`Bearer ${e}`}}),setTimeout(()=>this.fetchCurrentPlayback(),600)}catch(t){console.error("Previous track error",t)}}dispose(){this.stopPolling(),this.localServer&&(this.localServer.close(),this.localServer=null),this.onPlaybackChange.dispose(),this.onAuthStatusChange.dispose()}};var A=class{cache=new Map;parseLrc(e){let t=e.split(`
`),i=[],n=/\[(\d{2,}):(\d{2})(?:\.(\d{2,3}))?\]/g;for(let a of t){let s=a.trim();if(!s)continue;let l=Array.from(s.matchAll(n));if(l.length===0)continue;let y=s.replace(n,"").trim();for(let u of l){let x=parseInt(u[1],10),b=parseInt(u[2],10),v=0;u[3]&&(v=u[3].length===2?parseInt(u[3],10)*10:parseInt(u[3],10));let P=x*60*1e3+b*1e3+v;i.push({timeMs:P,text:y})}}return i.sort((a,s)=>a.timeMs-s.timeMs),i.filter((a,s)=>a.text.length>0||s<i.length-1)}async getLyrics(e){let t=`${e.name.toLowerCase()}:::${e.artists.join(",").toLowerCase()}`;if(this.cache.has(t))return this.cache.get(t)||null;try{let i=await this.fetchLrclibGet(e);if(i)return this.cache.set(t,i),i;let n=this.cleanTrackTitle(e.name),a=await this.fetchLrclibSearch(n,e.artists[0]);if(a)return this.cache.set(t,a),a;if(n!==e.name){let s=await this.fetchLrclibSearch(n);if(s)return this.cache.set(t,s),s}}catch(i){console.error("Error fetching lyrics from LRCLIB:",i)}return this.cache.set(t,null),null}cleanTrackTitle(e){return e.replace(/\s*-\s*remastered(\s*\d{4})?/i,"").replace(/\s*-\s*radio edit/i,"").replace(/\s*-\s*live/i,"").replace(/\s*\(feat\..*?\)/i,"").replace(/\s*\(with.*?\)/i,"").replace(/\s*\[.*?\]/i,"").trim()}async fetchLrclibGet(e){let t=new URLSearchParams({track_name:e.name,artist_name:e.artists[0]||"",duration:Math.round(e.durationMs/1e3).toString()});e.albumName&&t.append("album_name",e.albumName);let i=await fetch(`https://lrclib.net/api/get?${t.toString()}`,{headers:{"User-Agent":"VSCode-Spotify-Floating-Lyrics/1.0.0 (https://github.com)"}});if(!i.ok)return null;let n=await i.json();return this.parseLrclibResponse(n,e)}async fetchLrclibSearch(e,t){let i=new URLSearchParams({track_name:e});t&&i.append("artist_name",t);let n=await fetch(`https://lrclib.net/api/search?${i.toString()}`,{headers:{"User-Agent":"VSCode-Spotify-Floating-Lyrics/1.0.0 (https://github.com)"}});if(!n.ok)return null;let a=await n.json();if(!Array.isArray(a)||a.length===0)return null;let l=a.find(y=>!!y.syncedLyrics)||a[0];return this.parseLrclibResponse(l,{name:e,artists:t?[t]:[l.artistName||""]})}parseLrclibResponse(e,t){if(!e)return null;if(e.syncedLyrics){let i=this.parseLrc(e.syncedLyrics);if(i.length>0)return{trackName:e.trackName||t.name||"",artistName:e.artistName||(t.artists?t.artists.join(", "):""),isSynced:!0,lines:i,plainLyrics:e.plainLyrics}}if(e.plainLyrics){let i=e.plainLyrics.split(`
`).map(n=>n.trim()).filter(n=>n.length>0).map((n,a)=>({timeMs:a*4e3,text:n}));return{trackName:e.trackName||t.name||"",artistName:e.artistName||(t.artists?t.artists.join(", "):""),isSynced:!1,lines:i,plainLyrics:e.plainLyrics}}return null}getDemoData(){let e=`
[00:01.00] \u266A \u0110ang nghe nh\u1EA1c c\xF9ng Spotify Floating Lyrics \u266A
[00:04.00] D\xF2ng ch\u1EEF l\u1EDDi b\xE0i h\xE1t s\u1EBD t\u1EF1 \u0111\u1ED9ng xu\u1EA5t hi\u1EC7n t\u1EEB d\u01B0\u1EDBi l\xEAn
[00:08.50] Chuy\u1EC3n \u0111\u1ED9ng nh\u1EB9 nh\xE0ng l\u01A1 l\u1EEDng...
[00:12.00] R\u1ED3i t\u1EEB t\u1EEB m\u1EDD d\u1EA7n bi\u1EBFn m\u1EA5t theo nh\u1ECBp \u0111i\u1EC7u
[00:16.20] Giao di\u1EC7n h\u1ED7 tr\u1EE3 c\u1EA3 thanh b\xEAn (Sidebar) v\xE0 c\u1EEDa s\u1ED5 r\u1ED9ng
[00:20.50] B\u1EA1n c\xF3 th\u1EC3 t\xF9y ch\u1EC9nh c\u1EE1 ch\u1EEF v\xE0 ki\u1EC3u hi\u1EC7u \u1EE9ng
[00:25.00] Hi\u1EC7u \u1EE9ng Rising: Ch\u1EEF bay t\u1EEB d\u01B0\u1EDBi l\xEAn r\u1ED3i tan bi\u1EBFn
[00:29.80] Hi\u1EC7u \u1EE9ng Karaoke: Cu\u1ED9n m\u01B0\u1EE3t m\xE0 t\u1EADp trung v\xE0o c\xE2u h\xE1t
[00:34.50] T\u1EF1 \u0111\u1ED9ng \u0111\u1ED3ng b\u1ED9 chu\u1EA9n x\xE1c v\u1EDBi Spotify theo t\u1EEBng mili-gi\xE2y!
[00:40.00] \u266A H\xE3y k\u1EBFt n\u1ED1i Spotify c\u1EE7a b\u1EA1n \u0111\u1EC3 th\u01B0\u1EDFng th\u1EE9c ngay \u266A
    `.trim(),t={id:"demo-track",name:"Floating Lyrics Demo",artists:["Spotify & VS Code"],albumName:"Antigravity Studio",albumArtUrl:"https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300&q=80",durationMs:48e3},i={trackName:t.name,artistName:t.artists[0],isSynced:!0,lines:this.parseLrc(e)};return{track:t,lyrics:i}}};var d=w(require("vscode"));function U(r,e){return`<!DOCTYPE html>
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
    /* MODE 1: RISING STREAM (Xu\u1EA5t hi\u1EC7n t\u1EEB d\u01B0\u1EDBi l\xEAn & m\u1EDD d\u1EA7n)   */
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
    /* MODE 2: KARAOKE FLOW (Cu\u1ED9n m\u01B0\u1EE3t d\u1EA1ng Karaoke)           */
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
    /* MODE 3: DANMAKU / BUBBLE (Bong b\xF3ng n\u1ED5i l\u01A1 l\u1EEDng)         */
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
        <div class="track-title" id="trackTitle">Ch\u01B0a k\u1EBFt n\u1ED1i Spotify</div>
        <div class="track-artist" id="trackArtist">H\xE3y b\u1EADt Spotify ho\u1EB7c ch\u1EA1y Demo</div>
      </div>
      <div class="playback-controls">
        <button class="btn-icon" id="btnPrev" title="B\xE0i tr\u01B0\u1EDBc (Prev)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
          </svg>
        </button>
        <button class="btn-icon btn-play" id="btnPlayPause" title="Ph\xE1t / T\u1EA1m d\u1EEBng">
          <svg id="playIcon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z"/>
          </svg>
          <svg id="pauseIcon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="display: none;">
            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
          </svg>
        </button>
        <button class="btn-icon" id="btnNext" title="B\xE0i k\u1EBF ti\u1EBFp (Next)">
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
        <button class="pill-btn active" id="btnModeRising" title="Ch\u1EEF xu\u1EA5t hi\u1EC7n t\u1EEB d\u01B0\u1EDBi l\xEAn r\u1ED3i m\u1EDD d\u1EA7n">Bay l\xEAn (Rising)</button>
        <button class="pill-btn" id="btnModeKaraoke" title="Cu\u1ED9n m\u01B0\u1EE3t m\xE0 ki\u1EC3u Karaoke">Karaoke</button>
        <button class="pill-btn" id="btnModeDanmaku" title="Bong b\xF3ng bay">Bong b\xF3ng</button>
      </div>

      <div class="toolbar-actions">
        <span class="status-tag" id="syncStatus">No Lyrics</span>
        <button class="mini-btn" id="btnOffsetMinus" title="Ch\u1EADm l\u1EA1i 0.5s">-0.5s</button>
        <button class="mini-btn" id="btnOffsetReset" title="\u0110\u1EB7t l\u1EA1i \u0111\u1ED9 tr\u1EC5">0s</button>
        <button class="mini-btn" id="btnOffsetPlus" title="Nhanh h\u01A1n 0.5s">+0.5s</button>
        <button class="mini-btn" id="btnFontSmaller" title="Gi\u1EA3m c\u1EE1 ch\u1EEF">A-</button>
        <button class="mini-btn" id="btnFontBigger" title="T\u0103ng c\u1EE1 ch\u1EEF">A+</button>
        <button class="mini-btn" id="btnConnect" title="K\u1EBFt n\u1ED1i Spotify / C\xE0i \u0111\u1EB7t">\u2699</button>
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
        H\xE3y m\u1EDF Spotify v\xE0 ph\xE1t m\u1ED9t b\xE0i h\xE1t, ho\u1EB7c nh\u1EA5n "Ch\u1EA1y th\u1EED Demo" b\xEAn d\u01B0\u1EDBi \u0111\u1EC3 xem hi\u1EC7u \u1EE9ng ch\u1EEF bay t\u1EEB d\u01B0\u1EDBi l\xEAn ngay l\u1EADp t\u1EE9c!
      </div>
      <div style="display: flex; gap: 10px; margin-top: 10px;">
        <button class="btn-action" id="btnRunDemo">
          \u2728 Ch\u1EA1y th\u1EED Demo ngay
        </button>
        <button class="btn-action btn-secondary" id="btnLogin">
          \u0110\u0103ng nh\u1EADp Spotify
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
      btnModeKaraoke.classList.toggle('active', mode === 'karaoke');
      btnModeDanmaku.classList.toggle('active', mode === 'danmaku');

      risingContainer.style.display = mode === 'rising' ? 'flex' : 'none';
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
      } else if (animationMode === 'danmaku') {
        spawnDanmakuLine(text);
      } else if (animationMode === 'karaoke') {
        highlightKaraokeLine(idx);
      }
    }

    // SPAWN RISING LINE (Ch\u1EEF xu\u1EA5t hi\u1EC7n t\u1EEB d\u01B0\u1EDBi l\xEAn r\u1ED3i bi\u1EBFn m\u1EA5t d\u1EA7n)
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
      el.innerHTML = '<span class="glow-spark">\u2726</span> ' + escapeHtml(text);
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
        div.innerText = line.text || '\u266A';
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
        trackTitle.innerText = 'Ch\u01B0a ph\xE1t nh\u1EA1c tr\xEAn Spotify';
        trackArtist.innerText = 'H\xE3y b\u1EADt Spotify ho\u1EB7c nh\u1EA5n Ch\u1EA1y th\u1EED Demo';
        albumArt.style.display = 'none';
        bgBlur.style.backgroundImage = 'none';
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
        isPlaying = false;
        return;
      }

      emptyState.style.display = 'none';
      if (animationMode === 'rising') risingContainer.style.display = 'flex';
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
        syncStatus.innerText = 'Kh\xF4ng t\xECm th\u1EA5y l\u1EDDi';
        syncStatus.className = 'status-tag';
        if (animationMode === 'karaoke') {
          karaokeContainer.innerHTML = '<div style="color: rgba(255,255,255,0.4); text-align: center; margin-top: 50px;">Kh\xF4ng c\xF3 l\u1EDDi b\xE0i h\xE1t cho b\xE0i n\xE0y</div>';
        }
        return;
      }

      if (lyrics.isSynced) {
        syncStatus.innerText = 'Synced \u2713';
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
</html>`}var M=class{constructor(e,t,i){this.context=e;this.spotifyService=t;this.lyricsService=i;this.spotifyService.onPlaybackChange.event(n=>{this.isDemoMode||this.handlePlaybackChange(n)}),d.workspace.onDidChangeConfiguration(n=>{n.affectsConfiguration("spotifyLyrics")&&this.broadcastConfig()})}static viewType="spotify-lyrics.sidebarView";sidebarWebviewView;standalonePanel;currentPlayback=null;currentLyrics=null;lastTrackId=null;isDemoMode=!1;demoTimer=null;demoProgressMs=0;onPlaybackUpdate=new d.EventEmitter;onLyricsUpdate=new d.EventEmitter;resolveWebviewView(e,t,i){this.sidebarWebviewView=e,e.webview.options={enableScripts:!0,localResourceRoots:[this.context.extensionUri]},e.webview.html=U(e.webview,this.context.extensionUri),this.attachMessageListener(e.webview),e.onDidDispose(()=>{this.sidebarWebviewView=void 0})}openStandalonePanel(){if(this.standalonePanel){this.standalonePanel.reveal(d.ViewColumn.Beside);return}this.standalonePanel=d.window.createWebviewPanel("spotifyLyricsPanel","Spotify Floating Lyrics",d.ViewColumn.Beside,{enableScripts:!0,retainContextWhenHidden:!0,localResourceRoots:[this.context.extensionUri]}),this.standalonePanel.iconPath=d.Uri.joinPath(this.context.extensionUri,"resources","spotify-icon.svg"),this.standalonePanel.webview.html=U(this.standalonePanel.webview,this.context.extensionUri),this.attachMessageListener(this.standalonePanel.webview),this.standalonePanel.onDidDispose(()=>{this.standalonePanel=void 0}),this.sendStateToWebview(this.standalonePanel.webview)}attachMessageListener(e){e.onDidReceiveMessage(async t=>{switch(t.command){case"ready":this.sendStateToWebview(e);break;case"togglePlayPause":this.isDemoMode?this.toggleDemoPlayPause():await this.spotifyService.togglePlayPause();break;case"nextTrack":this.isDemoMode||await this.spotifyService.nextTrack();break;case"prevTrack":this.isDemoMode||await this.spotifyService.prevTrack();break;case"login":await this.spotifyService.login();break;case"runDemo":this.startDemoMode();break;case"openSettings":d.commands.executeCommand("workbench.action.openSettings","spotifyLyrics");break;case"updateConfig":t.key&&t.value!==void 0&&await d.workspace.getConfiguration("spotifyLyrics").update(t.key,t.value,d.ConfigurationTarget.Global);break}})}async handlePlaybackChange(e){if(this.currentPlayback=e,!e||!e.track){this.currentLyrics=null,this.lastTrackId=null,this.broadcastMessage("playback",null),this.broadcastMessage("lyrics",null);return}if(this.broadcastMessage("playback",e),e.track.id!==this.lastTrackId){this.lastTrackId=e.track.id;let t=await this.lyricsService.getLyrics(e.track);this.currentLyrics=t,this.broadcastMessage("lyrics",t)}}startDemoMode(){this.isDemoMode=!0,this.spotifyService.stopPolling();let{track:e,lyrics:t}=this.lyricsService.getDemoData();this.currentLyrics=t,this.demoProgressMs=0,this.demoTimer&&clearInterval(this.demoTimer);let i=Date.now(),n=!0;this.currentPlayback={isPlaying:!0,progressMs:0,timestamp:Date.now(),track:e},this.broadcastMessage("playback",this.currentPlayback),this.broadcastMessage("lyrics",t),this.demoTimer=setInterval(()=>{!this.isDemoMode||!this.currentPlayback?.isPlaying||(this.demoProgressMs+=1e3,this.demoProgressMs>=e.durationMs&&(this.demoProgressMs=0),this.currentPlayback={isPlaying:!0,progressMs:this.demoProgressMs,timestamp:Date.now(),track:e},this.broadcastMessage("playback",this.currentPlayback))},1e3),d.window.showInformationMessage("\u0110ang ph\xE1t Ch\u1EBF \u0111\u1ED9 Demo! L\u1EDDi b\xE0i h\xE1t \u0111ang chuy\u1EC3n \u0111\u1ED9ng t\u1EEB d\u01B0\u1EDBi l\xEAn.")}toggleDemoPlayPause(){this.currentPlayback&&(this.currentPlayback.isPlaying=!this.currentPlayback.isPlaying,this.currentPlayback.timestamp=Date.now(),this.broadcastMessage("playback",this.currentPlayback))}stopDemoMode(){this.isDemoMode&&(this.isDemoMode=!1,this.demoTimer&&(clearInterval(this.demoTimer),this.demoTimer=null),this.spotifyService.startPolling())}sendStateToWebview(e){let t=d.workspace.getConfiguration("spotifyLyrics"),i={playback:this.currentPlayback||void 0,lyrics:this.currentLyrics||void 0,activeLineIndex:-1,animationMode:t.get("animationMode")||"rising",fontSize:t.get("fontSize")||24,lyricOffsetMs:t.get("lyricOffsetMs")||0,isLoggedIn:this.spotifyService.isAuthenticated,isDemoMode:this.isDemoMode};e.postMessage({type:"state",payload:i})}broadcastMessage(e,t){e==="playback"?this.onPlaybackUpdate.fire(t):e==="lyrics"&&this.onLyricsUpdate.fire(t),this.sidebarWebviewView&&this.sidebarWebviewView.webview.postMessage({type:e,payload:t}),this.standalonePanel&&this.standalonePanel.webview.postMessage({type:e,payload:t})}broadcastConfig(){let e=d.workspace.getConfiguration("spotifyLyrics"),t={fontSize:e.get("fontSize")||24,animationMode:e.get("animationMode")||"rising",lyricOffsetMs:e.get("lyricOffsetMs")||0};this.broadcastMessage("config",t)}dispose(){this.demoTimer&&(clearInterval(this.demoTimer),this.demoTimer=null),this.standalonePanel&&this.standalonePanel.dispose(),this.onPlaybackUpdate.dispose(),this.onLyricsUpdate.dispose()}};var g=w(require("vscode")),R=class{currentPlayback=null;currentLyrics=null;lastActiveLineIndex=-1;activeFloatingItems=[];activeDecorations=[];renderTimer=null;lastRenderSignature="";enabled=!0;lyricOffsetMs=0;disposables=[];constructor(){this.reloadConfig(),this.disposables.push(g.workspace.onDidChangeConfiguration(e=>{e.affectsConfiguration("spotifyLyrics")&&this.reloadConfig()}),g.window.onDidChangeActiveTextEditor(()=>{this.clearDecorations(),this.lastRenderSignature=""}),g.window.onDidChangeTextEditorVisibleRanges(()=>{this.lastRenderSignature=""}))}reloadConfig(){let e=g.workspace.getConfiguration("spotifyLyrics"),t=e.get("showInEditor",!0);this.lyricOffsetMs=e.get("lyricOffsetMs",0),this.enabled!==t&&(this.enabled=t,this.enabled?this.currentPlayback?.isPlaying&&this.startLoop():(this.stopLoop(),this.clearDecorations()))}updatePlayback(e){let t=this.currentPlayback?.isPlaying??!1,i=this.currentPlayback?.track?.id;if(this.currentPlayback=e,!e||!e.track||!e.isPlaying){t&&(this.stopLoop(),this.clearDecorations(),this.activeFloatingItems=[]);return}e.track.id!==i&&(this.lastActiveLineIndex=-1,this.activeFloatingItems=[],this.clearDecorations()),this.enabled&&!this.renderTimer&&this.startLoop()}updateLyrics(e){this.currentLyrics=e,this.lastActiveLineIndex=-1,this.activeFloatingItems=[],this.clearDecorations(),this.enabled&&this.currentPlayback?.isPlaying&&this.tick()}startLoop(){this.renderTimer||(this.tick(),this.renderTimer=setInterval(()=>this.tick(),50))}stopLoop(){this.renderTimer&&(clearInterval(this.renderTimer),this.renderTimer=null)}tick(){if(!this.enabled||!this.currentPlayback||!this.currentPlayback.isPlaying)return;let e=Date.now(),t=this.currentPlayback.progressMs+(e-this.currentPlayback.timestamp)+this.lyricOffsetMs;if(this.currentLyrics&&this.currentLyrics.lines.length>0){let o=this.currentLyrics.lines,h=-1;for(let m=0;m<o.length&&o[m].timeMs<=t;m++)h=m;if(h!==this.lastActiveLineIndex&&h>=0){this.lastActiveLineIndex=h;let m=o[h].text.trim();m&&(this.activeFloatingItems.push({text:m,spawnedAt:e,durationMs:3800,marginLeftPx:24+Math.floor(Math.random()*220),startOffset:Math.floor(Math.random()*4),riseDelta:Math.floor(Math.random()*5)-2}),this.activeFloatingItems.length>4&&this.activeFloatingItems.shift())}}this.activeFloatingItems=this.activeFloatingItems.filter(o=>e-o.spawnedAt<o.durationMs);let i=g.window.activeTextEditor;if(!i||i.document.lineCount===0||i.visibleRanges.length===0){this.activeDecorations.length>0&&this.clearDecorations();return}if(this.activeFloatingItems.length===0){this.activeDecorations.length>0&&this.clearDecorations();return}let n=i.visibleRanges[0],a=n.start.line,s=Math.min(n.end.line,i.document.lineCount-1),l=Math.max(1,s-a),y=Math.min(18,Math.max(4,Math.floor(l*.65))),u=Math.max(a,s-1),x=new Set,b=[];for(let o=this.activeFloatingItems.length-1;o>=0;o--){let h=this.activeFloatingItems[o],m=Math.min(1,Math.max(0,(e-h.spawnedAt)/h.durationMs)),B=Math.max(a,u-h.startOffset),C=Math.max(3,y+h.riseDelta),k=Math.round(B-m*C);for(k=Math.max(0,Math.min(i.document.lineCount-1,k));x.has(k)&&k>0;)k--;x.add(k);let T;m<.04?T=.55+m/.04*.45:m<.55?T=1:T=Math.max(0,1-(m-.55)/.45);let F=Math.round(T*20)/20;F<=.02||b.push({line:k,text:h.text,alpha:F,marginLeftPx:h.marginLeftPx})}let v=b.map(o=>`${o.line}:${o.alpha}:${o.marginLeftPx}:${o.text}`).join("|");if(v===this.lastRenderSignature)return;this.lastRenderSignature=v;let P=[];for(let o of b){let h=i.document.lineAt(o.line).text.length,m=new g.Position(o.line,h),B=new g.Range(m,m),C=g.window.createTextEditorDecorationType({after:{contentText:`  \u2726 ${o.text}`,color:`rgba(30, 215, 96, ${o.alpha.toFixed(2)})`,backgroundColor:`rgba(16, 20, 28, ${(o.alpha*.78).toFixed(2)})`,border:`1px solid rgba(29, 185, 84, ${(o.alpha*.35).toFixed(2)})`,margin:`0 0 0 ${o.marginLeftPx}px`,fontStyle:"italic",fontWeight:"600"},rangeBehavior:g.DecorationRangeBehavior.ClosedClosed});i.setDecorations(C,[B]),P.push(C)}for(let o of this.activeDecorations)o.dispose();this.activeDecorations=P}clearDecorations(){for(let e of this.activeDecorations)e.dispose();this.activeDecorations=[],this.lastRenderSignature=""}dispose(){this.stopLoop(),this.clearDecorations();for(let e of this.disposables)e.dispose()}};var f;async function Z(r){console.log("Activating Spotify Floating Lyrics Extension...");let e=new D(r),t=new A,i=new M(r,e,t),n=new R;r.subscriptions.push(i.onPlaybackUpdate.event(a=>{n.updatePlayback(a)}),i.onLyricsUpdate.event(a=>{n.updateLyrics(a)})),r.subscriptions.push(p.window.registerWebviewViewProvider(M.viewType,i,{webviewOptions:{retainContextWhenHidden:!0}})),f=p.window.createStatusBarItem(p.StatusBarAlignment.Right,100),f.command="spotify-lyrics.openLyricsPanel",f.text="$(music) Spotify Lyrics",f.tooltip="Nh\u1EA5n \u0111\u1EC3 m\u1EDF b\u1EA3ng l\u1EDDi b\xE0i h\xE1t chuy\u1EC3n \u0111\u1ED9ng",f.show(),r.subscriptions.push(f),e.onPlaybackChange.event(a=>{a&&a.track&&a.isPlaying?(f.text=`$(play) ${a.track.name} - ${a.track.artists[0]||""}`,f.tooltip=`\u0110ang ph\xE1t: ${a.track.name}
Nh\u1EA5n \u0111\u1EC3 xem l\u1EDDi b\xE0i h\xE1t chuy\u1EC3n \u0111\u1ED9ng`):a&&a.track?(f.text=`$(debug-pause) ${a.track.name}`,f.tooltip=`T\u1EA1m d\u1EEBng: ${a.track.name}`):(f.text="$(music) Spotify Lyrics",f.tooltip="Nh\u1EA5n \u0111\u1EC3 m\u1EDF b\u1EA3ng l\u1EDDi b\xE0i h\xE1t chuy\u1EC3n \u0111\u1ED9ng")}),r.subscriptions.push(p.commands.registerCommand("spotify-lyrics.openLyricsPanel",()=>{i.openStandalonePanel()}),p.commands.registerCommand("spotify-lyrics.login",async()=>{i.stopDemoMode(),await e.login()}),p.commands.registerCommand("spotify-lyrics.logout",async()=>{i.stopDemoMode(),await e.logout()}),p.commands.registerCommand("spotify-lyrics.togglePlayPause",async()=>{await e.togglePlayPause()}),p.commands.registerCommand("spotify-lyrics.nextTrack",async()=>{await e.nextTrack()}),p.commands.registerCommand("spotify-lyrics.prevTrack",async()=>{await e.prevTrack()}),p.commands.registerCommand("spotify-lyrics.demoMode",()=>{p.window.activeTextEditor||i.openStandalonePanel(),i.startDemoMode()}),p.commands.registerCommand("spotify-lyrics.toggleEditorLyrics",async()=>{let a=p.workspace.getConfiguration("spotifyLyrics"),s=a.get("showInEditor",!0);await a.update("showInEditor",!s,p.ConfigurationTarget.Global),p.window.showInformationMessage(s?"\u0110\xE3 t\u1EAFt hi\u1EC3n th\u1ECB l\u1EDDi b\xE0i h\xE1t tr\xEAn tr\xECnh so\u1EA1n th\u1EA3o code.":"\u0110\xE3 b\u1EADt hi\u1EC3n th\u1ECB l\u1EDDi b\xE0i h\xE1t bay tr\xEAn tr\xECnh so\u1EA1n th\u1EA3o code!")})),r.subscriptions.push(e),r.subscriptions.push(i),r.subscriptions.push(n),await e.initialize()}function ee(){f&&f.dispose()}0&&(module.exports={activate,deactivate});
