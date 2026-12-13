const CACHE_NAME = "skopsiapa-offline-v5";

// 64px version of /stem-logo.png, inlined so the offline page needs no network.
const LOGO_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAMfSURBVHhe7ZddTxNBFIa3u22XdinKR2xoDCZC/MDolTd6ryGK8C9IvPA3mBhIMGrCzzBGVArdnW0ppWCMQQ1XxjuvMBgv1GiUwu7MMbO7bbfTxQC2tZDzJG96Zjqzc8703dmtJCEIgiAIgiAIgiAIgiAIgiCIA8sPDVrF/nHL6B+3zNQty0xWRfpGWbbvpkWSo5WYy/BEkk4fyya9Me64apwcda/jxixX+1ke67S5Kuv64or8uXlxNjVmLafGtgqDQ2Jde2Yn02nAugyQVwCWFIA8j712Jfb3BfU3SU4+nnhclvO9ArAqA3yQwdYTRKxrz/x60XWZmtENWJKAzUkAaa4QwHzIiZnTbo2C1+J5uLk4mpcAchLAsgSUhL+wfHymRPrPiXXti625k0OWHv0IBWcTGEuHGEtLzI194u2gPn87SOK8oDk1fXz9WkFGAv4jwaIMjKjrNtHu/Eif6RNrOTC/08MDthl7z3e2ZhN2TTKg3QSBIQEUJaAZxaZmx/OSnrgh5t4wfs5eOmGTjjVYCXE71iXTKlVtHgJqhD9TEnu0bXRfEPNtCuzl1YStdyzxXQ90QcNUtne1DxZ8Njej72wSu/2dDPeIOTYdpo+o1IjNw4rcOCfseo9Xbc70sEUN9ZlF4iNiTi0HAGRLjz2GvO92EA+zusIC2jV9vkONn+jc5kXH5ptUVx9uG8nW2Hw/UD3+iidaV9QB5di8IDnPckrCjs1h9WK3uG7bQHXtXiMOxeppLluURGYt0vX/bb4XaEabPNAGzPlOc25zXdmkpvqglO05L67R1lBdm+IFlIuqu8cD2hWbL8pAjchb1+YD7Wvzv0FJYsp9GoTqixUExLO5Lu9QI/LUMruui9c7dDBDm4SitwFBRXObL1ZeWj5Rot6HQu+/vZu3E8Eb4L2bc5vn+Lt5dM024xPfCqeOi/MPPTVnQNnm/J+YrmxToj6xiHZNnHOkgIw2DSveaV7gNo9sUDM2XTJ6z4pjjyT2QuddeK0AJeob2+yc+Jo7fUwcc6RhuVTvznL3FbEfQRAEQRAEQRAEQRAEQRAEQdqTPyW/YIjsXe/GAAAAAElFTkSuQmCC";

const OFFLINE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#181816" />
  <link rel="icon" type="image/png" href="${LOGO_URI}" />
  <title>You're Offline</title>
  <style>
    :root { color-scheme: dark light; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: #181816;
      color: #eeede8;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      position: relative;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }
    @media (prefers-color-scheme: light) {
      body { background: #faf9f6; color: #1b1a17; }
      .card { background: rgba(255, 255, 255, 0.88) !important; border-color: rgba(27, 26, 23, 0.1) !important; box-shadow: 0 24px 48px -12px rgba(27, 26, 23, 0.12) !important; }
      .brand span { color: #1b1a17 !important; }
      .title { color: #1b1a17 !important; }
      .message { color: #706c63 !important; }
      .btn-secondary { color: #1b1a17 !important; border-color: rgba(27, 26, 23, 0.14) !important; background: rgba(27, 26, 23, 0.04) !important; }
      .btn-secondary:hover { background: rgba(27, 26, 23, 0.08) !important; }
    }
    .brand {
      position: absolute;
      top: 20px;
      left: 20px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      line-height: 1;
      text-decoration: none;
      z-index: 20;
      opacity: 0.92;
    }
    .brand span {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: #eeede8;
    }
    .bg-glow {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 480px;
      height: 480px;
      transform: translate(-50%, -50%);
      border-radius: 9999px;
      background: rgba(226, 166, 71, 0.08);
      filter: blur(120px);
      pointer-events: none;
    }
    .card {
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 380px;
      border-radius: 24px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(34, 33, 30, 0.85);
      padding: 32px 24px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.55);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      text-align: center;
    }
    .icon-wrap {
      width: 56px;
      height: 56px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 16px;
      border: 1px solid rgba(244, 63, 94, 0.25);
      background: rgba(244, 63, 94, 0.1);
      color: #f43f5e;
      box-shadow: 0 0 24px -4px rgba(244, 63, 94, 0.2);
    }
    .title {
      margin-top: 16px;
      font-size: 17px;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: #eeede8;
    }
    .message {
      margin: 8px auto 0;
      font-size: 12.5px;
      line-height: 1.6;
      color: #9b978d;
      max-width: 300px;
    }
    .actions {
      margin-top: 20px;
      display: flex;
      gap: 8px;
      flex-direction: row;
    }
    .btn-primary {
      height: 40px;
      flex: 1;
      width: auto;
      border-radius: 12px;
      background: #e2a647;
      color: #181816;
      font-size: 12.5px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border: none;
      cursor: pointer;
      text-decoration: none;
      transition: opacity 0.15s, transform 0.1s;
    }
    .btn-primary:hover { opacity: 0.9; }
    .btn-primary:active { transform: scale(0.97); }
    .btn-secondary {
      height: 40px;
      flex: 1;
      width: auto;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.05);
      color: #eeede8;
      font-size: 12.5px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      cursor: pointer;
      text-decoration: none;
      transition: background 0.15s, transform 0.1s;
    }
    .btn-secondary:hover { background: rgba(255, 255, 255, 0.1); }
    .btn-secondary:active { transform: scale(0.97); }
    @media (min-width: 480px) {
      .actions { flex-direction: row; }
      .btn-primary, .btn-secondary { flex: 1; width: auto; }
      .brand { top: 24px; left: 32px; }
      .card { padding: 36px 32px; }
    }
  </style>
</head>
<body>
  <a href="/" class="brand">
    <img src="${LOGO_URI}" width="22" height="22" alt="" />
    <span>SkopSiapa</span>
  </a>

  <div class="bg-glow"></div>

  <main class="card">
    <div class="icon-wrap" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 20h.01"/>
        <path d="M8.5 16.429a5 5 0 0 1 7 0"/>
        <path d="M5 12.859a10 10 0 0 1 5.17-2.69"/>
        <path d="M19 12.859a10 10 0 0 0-2.007-1.523"/>
        <path d="M2 8.82a15 15 0 0 1 4.177-2.643"/>
        <path d="M22 8.82a15 15 0 0 0-11.288-3.764"/>
        <line x1="2" y1="2" x2="22" y2="22"/>
      </svg>
    </div>
    <h1 class="title">No connection</h1>
    <p class="message">You appear to be offline. Reconnect to the internet and try again.</p>
    <div class="actions">
      <button type="button" class="btn-primary" onclick="window.location.reload()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
          <path d="M21 3v5h-5"/>
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
          <path d="M8 16H3v5"/>
        </svg>
        <span>Retry</span>
      </button>
      <a href="/" class="btn-secondary">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
        <span>Home</span>
      </a>
    </div>
  </main>
</body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.put(
        "/__skopsiapa_offline_fallback__",
        new Response(OFFLINE_HTML, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          },
        }),
      );
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
    }),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(async () => {
      const cached = await caches.match("/__skopsiapa_offline_fallback__");
      return cached || new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }),
  );
});
