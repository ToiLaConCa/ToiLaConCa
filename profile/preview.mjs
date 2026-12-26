import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT || 4321);

async function buildPreviewHtml() {
  const readme = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8');

  // Rewrite <picture> blocks into explicit light or dark <img> tags so both themes display side by side
  const renderMode = (mode) =>
    readme.replace(
      /<picture>[\s\S]*?<img alt="([^"]*)" src="profile\/cards\/([^"]+?)-(?:light|dark)\.svg" width="([^"]*)"><\/picture>/g,
      (_, alt, base, width) => `<img alt="${alt}" src="/profile/cards/${base}-${mode}.svg" style="width:${width};max-width:100%;height:auto;">`
    );

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>ToiLaConCa — GitHub README Preview</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #161b22; color: #e6edf3; }
    header { position: sticky; top: 0; z-index: 10; display: flex; gap: 12px; align-items: center; justify-content: center; padding: 12px 20px; background: #0d1117; border-bottom: 1px solid #30363d; }
    button { background: #21262d; color: #e6edf3; border: 1px solid #30363d; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    button.active { background: #16A34A; border-color: #16A34A; color: #fff; }
    main { display: flex; flex-wrap: wrap; gap: 28px; justify-content: center; padding: 28px 16px 60px; }
    .pane { width: 896px; max-width: 100%; border-radius: 12px; padding: 32px; border: 1px solid; }
    .pane.light { background: #ffffff; border-color: #d0d7de; color: #1f2328; }
    .pane.dark { background: #0d1117; border-color: #30363d; color: #e6edf3; }
    .pane h2 { margin: 0 0 18px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.7; }
    .pane p { margin: 0 0 10px; line-height: 0; display: flex; justify-content: space-between; gap: 1.5%; flex-wrap: nowrap; }
    .pane p > a { display: contents; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <header>
    <button id="btn-both" class="active" onclick="setView('both')">Both</button>
    <button id="btn-light" onclick="setView('light')">Light Mode</button>
    <button id="btn-dark" onclick="setView('dark')">Dark Mode</button>
  </header>
  <main>
    <section id="pane-light" class="pane light">
      <h2>GitHub Light (896px)</h2>
      ${renderMode('light')}
    </section>
    <section id="pane-dark" class="pane dark">
      <h2>GitHub Dark (896px)</h2>
      ${renderMode('dark')}
    </section>
  </main>
  <script>
    function setView(mode) {
      document.getElementById('pane-light').classList.toggle('hidden', mode === 'dark');
      document.getElementById('pane-dark').classList.toggle('hidden', mode === 'light');
      ['both', 'light', 'dark'].forEach((m) =>
        document.getElementById('btn-' + m).classList.toggle('active', m === mode)
      );
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/' || urlPath === '/index.html') {
      const html = await buildPreviewHtml();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (urlPath.startsWith('/profile/cards/') && urlPath.endsWith('.svg')) {
      const safeName = path.basename(urlPath);
      const svg = await fs.readFile(path.join(ROOT, 'profile', 'cards', safeName), 'utf8');
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(svg);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});

server.listen(PORT, () => {
  console.log(`Preview running at http://localhost:${PORT}`);
});
