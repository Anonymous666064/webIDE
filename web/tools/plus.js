/* WebIDE Plus
   1) Live preview dock (codi.link style): renders the open project's HTML/CSS/JS as you type,
      a 3-box HTML/CSS/JS playground, and a URL viewer. Runs in a sandboxed, opaque-origin frame
      (/preview-frame.html) so CDNs, inline scripts and external pages work without touching the IDE.
   2) Multi-language runner: JavaScript runs locally in the sandbox; 30+ other languages
      (Python, C, C++, Java, Rust, Go, C#, Ruby, PHP, TypeScript, Bash, ...) run on Wandbox.
   3) Extended browser shell: run/python/node/gcc/... , cloud (remote bash), echo > file, cp, mv,
      grep, wc, tail, history, open, preview, realshell. The real OS shell is the local companion.
   Shortcuts: Alt+P toggle preview, Alt+R run the active file. */
(function () {
  'use strict';
  const host = window.webideHost;
  if (!host || !host.plus) return;
  const P = host.plus;
  const toast = m => { try { host.toast(m); } catch { console.log(m); } };

  // ---------------------------------------------------------------- languages
  const LANGS = [
    { id: 'javascript', label: 'JavaScript (local)', ext: ['js', 'mjs', 'cjs'], local: true, alias: ['node', 'js', 'nodejs'] },
    { id: 'python', label: 'Python', ext: ['py'], wb: 'Python', alias: ['python', 'python3', 'py'] },
    { id: 'typescript', label: 'TypeScript', ext: ['ts'], wb: 'TypeScript', alias: ['ts', 'tsc', 'ts-node', 'deno'] },
    { id: 'c', label: 'C', ext: ['c'], wb: 'C', alias: ['gcc', 'cc', 'clang'] },
    { id: 'cpp', label: 'C++', ext: ['cpp', 'cc', 'cxx', 'c++'], wb: 'C++', alias: ['g++', 'clang++', 'c++'] },
    { id: 'csharp', label: 'C#', ext: ['cs'], wb: 'C#', alias: ['csharp', 'dotnet', 'mono', 'csc'] },
    { id: 'java', label: 'Java', ext: ['java'], wb: 'Java', alias: ['java', 'javac'] },
    { id: 'rust', label: 'Rust', ext: ['rs'], wb: 'Rust', alias: ['rustc', 'rust', 'cargo'] },
    { id: 'go', label: 'Go', ext: ['go'], wb: 'Go', alias: ['go'] },
    { id: 'ruby', label: 'Ruby', ext: ['rb'], wb: 'Ruby', alias: ['ruby', 'rb'] },
    { id: 'php', label: 'PHP', ext: ['php'], wb: 'PHP', alias: ['php'] },
    { id: 'lua', label: 'Lua', ext: ['lua'], wb: 'Lua', alias: ['lua'] },
    { id: 'perl', label: 'Perl', ext: ['pl'], wb: 'Perl', alias: ['perl'] },
    { id: 'bash', label: 'Bash', ext: ['sh', 'bash'], wb: 'Bash script', alias: ['bash', 'sh'] },
    { id: 'swift', label: 'Swift', ext: ['swift'], wb: 'Swift', alias: ['swift'] },
    { id: 'kotlin-less-scala', label: 'Scala', ext: ['scala'], wb: 'Scala', alias: ['scala'] },
    { id: 'haskell', label: 'Haskell', ext: ['hs'], wb: 'Haskell', alias: ['runghc', 'ghc', 'haskell'] },
    { id: 'r', label: 'R', ext: ['r'], wb: 'R', alias: ['rscript', 'r'] },
    { id: 'julia', label: 'Julia', ext: ['jl'], wb: 'Julia', alias: ['julia'] },
    { id: 'zig', label: 'Zig', ext: ['zig'], wb: 'Zig', alias: ['zig'] },
    { id: 'nim', label: 'Nim', ext: ['nim'], wb: 'Nim', alias: ['nim'] },
    { id: 'elixir', label: 'Elixir', ext: ['ex', 'exs'], wb: 'Elixir', alias: ['elixir'] },
    { id: 'erlang', label: 'Erlang', ext: ['erl'], wb: 'Erlang', alias: ['erl', 'escript'] },
    { id: 'ocaml', label: 'OCaml', ext: ['ml'], wb: 'OCaml', alias: ['ocaml'] },
    { id: 'd', label: 'D', ext: ['d'], wb: 'D', alias: ['dmd'] },
    { id: 'pascal', label: 'Pascal', ext: ['pas'], wb: 'Pascal', alias: ['fpc'] },
    { id: 'lisp', label: 'Common Lisp', ext: ['lisp', 'lsp', 'cl'], wb: 'Lisp', alias: ['sbcl', 'clisp'] },
    { id: 'crystal', label: 'Crystal', ext: ['cr'], wb: 'Crystal', alias: ['crystal'] },
    { id: 'groovy', label: 'Groovy', ext: ['groovy'], wb: 'Groovy', alias: ['groovy'] },
    { id: 'sql', label: 'SQL (SQLite)', ext: ['sql'], wb: 'SQL', alias: ['sqlite3', 'sqlite'] },
    { id: 'node-remote', label: 'Node.js (Wandbox)', ext: [], wb: 'JavaScript', alias: [] },
  ];
  const FALLBACK = { 'C': 'gcc-13.2.0-c', 'C++': 'gcc-13.2.0', 'C#': 'mono-6.12.0.199', 'Erlang': 'erlang-27.1', 'Elixir': 'elixir-1.17.3', 'Haskell': 'ghc-9.10.1', 'D': 'dmd-2.109.1', 'Java': 'openjdk-jdk-22+36', 'Rust': 'rust-1.100.0', 'Python': 'cpython-3.15.2', 'Ruby': 'ruby-4.0.2', 'Scala': 'scala-3.5.1', 'Groovy': 'groovy-4.0.23', 'JavaScript': 'nodejs-20.17.0', 'Swift': 'swift-6.0.1', 'Perl': 'perl-5.44.0', 'PHP': 'php-8.3.12', 'Lua': 'lua-5.4.7', 'SQL': 'sqlite-3.46.1', 'Pascal': 'fpc-3.2.2', 'Lisp': 'sbcl-2.4.9', 'OCaml': 'ocaml-5.2.0', 'Go': 'go-1.27.4', 'Bash script': 'bash', 'Crystal': 'crystal-1.13.3', 'Nim': 'nim-2.4.2', 'R': 'r-4.4.1', 'TypeScript': 'typescript-5.6.2', 'Julia': 'julia-1.10.5', 'Zig': 'zig-0.16.0' };
  const WANDBOX = 'https://wandbox.org/api';
  let compilers = null;
  async function compilerFor(wbLang) {
    if (!compilers) {
      compilers = { ...FALLBACK };
      try {
        const r = await fetch(WANDBOX + '/list.json');
        if (r.ok) {
          const seen = new Set();
          for (const c of await r.json()) {
            if (seen.has(c.language) || /head/.test(c.name)) continue;
            seen.add(c.language); compilers[c.language] = c.name;
          }
        }
      } catch {}
    }
    return compilers[wbLang] || FALLBACK[wbLang];
  }
  const extOf = rel => ((rel || '').split('/').pop().match(/\.([^.]+)$/) || [, ''])[1].toLowerCase();
  const dirOf = rel => (rel || '').split('/').slice(0, -1).join('/');
  const langByExt = ext => LANGS.find(l => l.ext.includes(ext));
  const langByAlias = a => LANGS.find(l => l.alias.includes(String(a).toLowerCase()));
  const langById = id => LANGS.find(l => l.id === id);

  // ---------------------------------------------------------------- sandbox frames
  const handlers = new Map(); // run/render id -> { onLog, onDone }
  let seq = 0;
  const nextId = () => 'wp' + Date.now().toString(36) + (++seq);
  const frames = [];
  function makeFrame(cls) {
    const f = document.createElement('iframe');
    f.className = cls;
    f.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads allow-pointer-lock allow-presentation');
    f.setAttribute('allow', 'clipboard-read; clipboard-write; fullscreen; autoplay; camera; microphone; geolocation');
    f.title = 'Preview';
    const st = { f, ready: false, queue: [] };
    st.post = msg => { if (st.ready) f.contentWindow.postMessage(msg, '*'); else st.queue.push(msg); };
    f.src = '/preview-frame.html';
    frames.push(st);
    return st;
  }
  addEventListener('message', e => {
    const m = e.data;
    if (!m || typeof m !== 'object' || !m.__wp) return;
    if (m.__wp === 'ready') {
      const st = frames.find(s => s.f.contentWindow === e.source);
      if (st) { st.ready = true; for (const q of st.queue.splice(0)) st.f.contentWindow.postMessage(q, '*'); }
      return;
    }
    const h = handlers.get(m.id);
    if (!h) return;
    if (m.__wp === 'log') h.onLog?.(m.level, m.text);
    else if (m.__wp === 'done') h.onDone?.();
  });

  // ---------------------------------------------------------------- execution
  let runnerFrame = null;
  function runLocalJs(code, onOut) {
    if (!runnerFrame) { runnerFrame = makeFrame('wp-runner'); document.body.append(runnerFrame.f); }
    const id = nextId();
    return new Promise(resolve => {
      let finished = false;
      const finish = () => { if (finished) return; finished = true; setTimeout(() => resolve({ code: 0 }), 250); };
      handlers.set(id, {
        onLog: (lvl, text) => onOut(lvl === 'error' || lvl === 'warn' ? 'stderr' : 'stdout', text + '\n'),
        onDone: finish,
      });
      setTimeout(() => { if (!finished) { onOut('info', '[still running in the background…]\n'); finish(); } }, 15000);
      runnerFrame.post({ type: 'run', id, code, module: /^\s*(import|export)\s/m.test(code) });
    });
  }
  async function runWandbox(lang, code, stdin, onOut) {
    const compiler = await compilerFor(lang.wb);
    onOut('info', `[${lang.label} · ${compiler} · running on wandbox.org]\n`);
    let r;
    try {
      r = await fetch(WANDBOX + '/compile.json', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ compiler, code, stdin: stdin || '', save: false }),
      });
    } catch (e) { onOut('stderr', `Couldn't reach wandbox.org (${e.message}). Check your connection, or use the Real Shell (local companion).\n`); return { code: 1 }; }
    if (!r.ok) { onOut('stderr', `wandbox.org returned HTTP ${r.status}\n`); return { code: 1 }; }
    const j = await r.json();
    if (j.compiler_output) onOut('info', j.compiler_output);
    if (j.compiler_error) onOut('stderr', j.compiler_error);
    if (j.program_output) onOut('stdout', j.program_output);
    if (j.program_error) onOut('stderr', j.program_error);
    if (j.signal) onOut('stderr', `[signal ${j.signal}]\n`);
    const code2 = Number(j.status ?? 0);
    onOut('info', `[exit ${isNaN(code2) ? j.status : code2}]\n`);
    return { code: code2 };
  }
  async function execute(lang, code, stdin, onOut) {
    if (!lang) { onOut('stderr', 'Unsupported language. Type "langs" to see the list.\n'); return { code: 127 }; }
    if (lang.local) {
      if (stdin) onOut('info', '[stdin is ignored for local JavaScript; use "Node.js (Wandbox)" for stdin]\n');
      return runLocalJs(code, onOut);
    }
    return runWandbox(lang, code, stdin, onOut);
  }

  // ---------------------------------------------------------------- styles
  const css = document.createElement('style');
  css.textContent = `
  #app.wp-open{margin-right:var(--wp-w,42vw)}
  #wp-dock{position:fixed;top:0;right:0;bottom:0;width:var(--wp-w,42vw);z-index:900;display:flex;flex-direction:column;background:var(--bg,#1e1e1e);color:var(--fg,#ccc);border-left:1px solid #3334;font:12px/1.4 system-ui,sans-serif}
  #wp-dock[hidden]{display:none}
  #wp-grip{position:absolute;left:-3px;top:0;bottom:0;width:6px;cursor:col-resize;z-index:2}
  .wp-bar{display:flex;align-items:center;gap:6px;padding:4px 6px;border-bottom:1px solid #8883;flex-wrap:wrap}
  .wp-bar .sp{flex:1}
  .wp-tab{background:none;border:0;color:inherit;padding:4px 8px;cursor:pointer;opacity:.7;border-bottom:2px solid transparent}
  .wp-tab.on{opacity:1;border-bottom-color:#3794ff}
  .wp-btn{background:#3794ff;color:#fff;border:0;border-radius:3px;padding:3px 9px;cursor:pointer}
  .wp-btn.sec{background:#8883;color:inherit}
  .wp-in,.wp-sel{background:#8882;color:inherit;border:1px solid #8884;border-radius:3px;padding:3px 6px;font:inherit}
  .wp-in{flex:1;min-width:120px}
  .wp-page{flex:1;display:flex;flex-direction:column;min-height:0}
  .wp-page[hidden]{display:none}
  .wp-view{flex:1;min-height:0;background:#fff;position:relative}
  .wp-view iframe{border:0;width:100%;height:100%;display:block;background:#fff}
  .wp-play{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1px;height:38%;min-height:80px;resize:vertical;overflow:hidden;background:#8883}
  .wp-play textarea{background:var(--bg,#1e1e1e);color:inherit;border:0;padding:6px;resize:none;font:12px/1.4 ui-monospace,Menlo,monospace;outline:none}
  .wp-play label{display:flex;flex-direction:column;min-height:0}
  .wp-play label span{font-size:10px;padding:2px 6px;opacity:.7;background:#8882}
  .wp-play label textarea{flex:1}
  .wp-con{height:26%;min-height:40px;display:flex;flex-direction:column;border-top:1px solid #8884;resize:vertical;overflow:hidden}
  .wp-con[hidden]{display:none}
  .wp-log,.wp-out{flex:1;overflow:auto;margin:0;padding:6px;font:12px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word}
  .wp-log .warn{color:#e5c07b}.wp-log .error,.wp-out .stderr{color:#f48771}.wp-log .info,.wp-out .info{color:#888}
  .wp-stdin{height:60px;resize:vertical;background:#8882;color:inherit;border:0;border-top:1px solid #8884;padding:6px;font:12px ui-monospace,Menlo,monospace}
  .wp-runner{position:fixed;width:0;height:0;border:0;left:-9999px}
  #wp-launch{position:fixed;right:14px;bottom:30px;z-index:899;display:flex;gap:6px}
  #wp-launch button{background:#3794ff;color:#fff;border:0;border-radius:14px;padding:5px 11px;cursor:pointer;box-shadow:0 2px 8px #0005;font:12px system-ui}
  #app.wp-open ~ #wp-launch{display:none}
  @media (max-width:760px){#app.wp-open{margin-right:0}#wp-dock{width:100vw!important}}`;
  document.head.append(css);

  // ---------------------------------------------------------------- dock UI
  const h = (tag, attrs = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n[k] = v; else n.setAttribute(k, v); }
    for (const k of [].concat(kids)) n.append(k);
    return n;
  };
  const dock = h('section', { id: 'wp-dock', hidden: '', 'aria-label': 'Preview and Run' });
  const grip = h('div', { id: 'wp-grip' });
  const tabPrev = h('button', { class: 'wp-tab on', text: 'Preview' });
  const tabRun = h('button', { class: 'wp-tab', text: 'Run' });
  const closeBtn = h('button', { class: 'wp-btn sec', text: '✕', title: 'Close (Alt+P)' });
  dock.append(grip, h('div', { class: 'wp-bar' }, [tabPrev, tabRun, h('span', { class: 'sp' }), closeBtn]));

  // Preview page
  const srcSel = h('select', { class: 'wp-sel', title: 'What to preview' }, [
    h('option', { value: 'file', text: 'Project (live)' }), h('option', { value: 'play', text: 'Playground' }), h('option', { value: 'url', text: 'URL' })]);
  const fileLbl = h('span', { style: 'opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:40%' });
  const urlIn = h('input', { class: 'wp-in', placeholder: 'https://example.com', hidden: '' });
  const goBtn = h('button', { class: 'wp-btn', text: 'Go', hidden: '' });
  const newTabBtn = h('button', { class: 'wp-btn sec', text: '↗', title: 'Open URL in a new tab', hidden: '' });
  const reloadBtn = h('button', { class: 'wp-btn sec', text: '⟳', title: 'Refresh preview' });
  const conBtn = h('button', { class: 'wp-btn sec', text: 'Console', title: 'Toggle console' });
  const prevBar = h('div', { class: 'wp-bar' }, [srcSel, fileLbl, urlIn, goBtn, newTabBtn, h('span', { class: 'sp' }), reloadBtn, conBtn]);
  const pHtml = h('textarea', { spellcheck: 'false', placeholder: '<h1>Hello</h1>' });
  const pCss = h('textarea', { spellcheck: 'false', placeholder: 'h1 { color: tomato }' });
  const pJs = h('textarea', { spellcheck: 'false', placeholder: "console.log('hi')" });
  const play = h('div', { class: 'wp-play', hidden: '' }, [
    h('label', {}, [h('span', { text: 'HTML' }), pHtml]), h('label', {}, [h('span', { text: 'CSS' }), pCss]), h('label', {}, [h('span', { text: 'JS' }), pJs])]);
  const view = h('div', { class: 'wp-view' });
  const logBox = h('pre', { class: 'wp-log' });
  const con = h('div', { class: 'wp-con' }, [
    h('div', { class: 'wp-bar' }, [h('b', { text: 'Console' }), h('span', { class: 'sp' }), h('button', { class: 'wp-btn sec', text: 'Clear', onclick: () => logBox.replaceChildren() })]), logBox]);
  const pagePrev = h('div', { class: 'wp-page' }, [prevBar, play, view, con]);

  // Run page
  const langSel = h('select', { class: 'wp-sel' }, [h('option', { value: '', text: 'Auto (by file extension)' }), ...LANGS.map(l => h('option', { value: l.id, text: l.label }))]);
  const runBtn = h('button', { class: 'wp-btn', text: '▶ Run', title: 'Run active file (Alt+R)' });
  const runLbl = h('span', { style: 'opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' });
  const outBox = h('pre', { class: 'wp-out' });
  const stdinBox = h('textarea', { class: 'wp-stdin', placeholder: 'stdin (input for your program)', spellcheck: 'false' });
  const pageRun = h('div', { class: 'wp-page', hidden: '' }, [
    h('div', { class: 'wp-bar' }, [langSel, runBtn, runLbl, h('span', { class: 'sp' }), h('button', { class: 'wp-btn sec', text: 'Clear', onclick: () => outBox.replaceChildren() })]),
    outBox, stdinBox]);
  dock.append(pagePrev, pageRun);
  const launch = h('div', { id: 'wp-launch' }, [
    h('button', { text: '👁 Preview', title: 'Live preview (Alt+P)', onclick: () => openDock('prev') }),
    h('button', { text: '▶ Run', title: 'Run active file (Alt+R)', onclick: () => { openDock('run'); runActive(); } })]);

  function mountUi() {
    const app = document.getElementById('app');
    if (!app) return setTimeout(mountUi, 200);
    app.after(dock, launch);
    const w = localStorage.getItem('wpWidth'); if (w) document.documentElement.style.setProperty('--wp-w', w);
    const s = JSON.parse(localStorage.getItem('wpPlay') || '{}');
    pHtml.value = s.html ?? '<h1>Hello, WebIDE Plus 👋</h1>\n<button id="b">Click me</button>';
    pCss.value = s.css ?? 'body { font-family: system-ui; padding: 20px }\nh1 { color: tomato }';
    pJs.value = s.js ?? "document.getElementById('b').onclick = () => console.log('clicked!', new Date())";
    const real = document.getElementById('term-real');
    if (real) real.onclick = () => P.newRealShell().catch(e => toast(e.message || String(e)));
  }

  let previewFrame = null, renderTimer = null, lastRel = null;
  function relayout() { try { dispatchEvent(new Event('resize')); } catch {} }
  function openDock(which = 'prev') {
    dock.hidden = false; document.getElementById('app')?.classList.add('wp-open');
    showTab(which);
    if (!previewFrame) { previewFrame = makeFrame('wp-frame'); view.append(previewFrame.f); }
    if (which === 'prev') scheduleRender(0);
    relayout();
  }
  function closeDock() { dock.hidden = true; document.getElementById('app')?.classList.remove('wp-open'); relayout(); }
  function showTab(which) {
    tabPrev.classList.toggle('on', which === 'prev'); tabRun.classList.toggle('on', which === 'run');
    pagePrev.hidden = which !== 'prev'; pageRun.hidden = which !== 'run';
    if (which === 'run') updateRunLabel();
  }
  tabPrev.onclick = () => openDock('prev');
  tabRun.onclick = () => openDock('run');
  closeBtn.onclick = closeDock;
  conBtn.onclick = () => { con.hidden = !con.hidden; };
  reloadBtn.onclick = () => scheduleRender(0, true);
  srcSel.onchange = () => {
    const m = srcSel.value;
    play.hidden = m !== 'play'; urlIn.hidden = goBtn.hidden = newTabBtn.hidden = m !== 'url'; fileLbl.hidden = m !== 'file';
    scheduleRender(0, true);
  };
  goBtn.onclick = () => scheduleRender(0, true);
  urlIn.onkeydown = e => { if (e.key === 'Enter') scheduleRender(0, true); };
  newTabBtn.onclick = () => { const u = normUrl(urlIn.value); if (u) window.open(u, '_blank', 'noopener'); };
  for (const t of [pHtml, pCss, pJs]) t.addEventListener('input', () => {
    localStorage.setItem('wpPlay', JSON.stringify({ html: pHtml.value, css: pCss.value, js: pJs.value }));
    scheduleRender(350);
  });
  grip.onpointerdown = e => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId);
    const mv = ev => { const w = Math.min(Math.max(innerWidth - ev.clientX, 260), innerWidth - 300) + 'px'; document.documentElement.style.setProperty('--wp-w', w); localStorage.setItem('wpWidth', w); };
    const up = () => { grip.onpointermove = grip.onpointerup = null; relayout(); };
    grip.onpointermove = mv; grip.onpointerup = up;
    if (previewFrame) previewFrame.f.style.pointerEvents = 'none';
    grip.addEventListener('lostpointercapture', () => { if (previewFrame) previewFrame.f.style.pointerEvents = ''; }, { once: true });
  };

  // ---------------------------------------------------------------- preview composition
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp', ico: 'image/x-icon', avif: 'image/avif', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', json: 'application/json' };
  const isLocal = u => !!u && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u.trim());
  const clean = u => u.trim().split(/[?#]/)[0];
  async function replaceAsync(str, re, fn) {
    const out = []; let last = 0;
    for (const m of str.matchAll(re)) { out.push(str.slice(last, m.index), await fn(...m)); last = m.index + m[0].length; }
    out.push(str.slice(last)); return out.join('');
  }
  async function inlineCssUrls(cssText, base) {
    return replaceAsync(cssText, /url\(\s*(["']?)([^"')]+)\1\s*\)/g, async (all, q, u) => {
      if (!isLocal(u)) return all;
      const rel = P.join(base, clean(u));
      try { return `url("${await P.readDataUrl(rel, MIME[extOf(rel)] || 'application/octet-stream')}")`; } catch { return all; }
    });
  }
  async function inlineAssets(html, base) {
    html = await replaceAsync(html, /<link\b[^>]*>/gi, async tag => {
      if (!/rel\s*=\s*["']?stylesheet/i.test(tag)) return tag;
      const m = tag.match(/href\s*=\s*["']([^"']+)["']/i);
      if (!m || !isLocal(m[1])) return tag;
      const rel = P.join(base, clean(m[1]));
      try { return `<style data-src="${rel}">${await inlineCssUrls(await P.readText(rel), dirOf(rel))}</style>`; } catch { return tag; }
    });
    html = await replaceAsync(html, /<script\b([^>]*?)\bsrc\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi, async (all, a, src, b) => {
      if (!isLocal(src)) return all;
      const rel = P.join(base, clean(src));
      try { return `<script${a}${b} data-src="${rel}">${(await P.readText(rel)).replace(/<\/script/gi, '<\\/script')}</script>`; } catch { return all; }
    });
    html = await replaceAsync(html, /(<(?:img|source|video|audio|input|embed)\b[^>]*?\bsrc\s*=\s*)(["'])([^"']+)\2/gi, async (all, pre, q, u) => {
      if (!isLocal(u)) return all;
      const rel = P.join(base, clean(u));
      try { return `${pre}${q}${await P.readDataUrl(rel, MIME[extOf(rel)] || 'application/octet-stream')}${q}`; } catch { return all; }
    });
    return replaceAsync(html, /<style\b([^>]*)>([\s\S]*?)<\/style>/gi, async (all, a, body) => `<style${a}>${await inlineCssUrls(body, base)}</style>`);
  }
  const note = msg => `<!doctype html><html><body style="font:14px system-ui;color:#666;display:grid;place-items:center;height:90vh;margin:0;text-align:center"><div>${msg}</div></body></html>`;
  async function composeProject() {
    const rel = P.activeRel();
    if (!P.hasProject()) return { html: note('Open a folder or GitHub repo, then open an HTML, CSS or JS file.<br>Or switch to <b>Playground</b> above.'), label: '' };
    const ext = extOf(rel);
    let htmlRel = null;
    if (ext === 'html' || ext === 'htm') htmlRel = rel;
    else {
      const files = await P.listFiles();
      const d = dirOf(rel || '');
      htmlRel = [d && d + '/index.html', 'index.html', 'public/index.html', 'src/index.html', 'web/index.html'].find(c => c && files.includes(c)) || null;
    }
    if (htmlRel) return { html: await inlineAssets(await P.readText(htmlRel), dirOf(htmlRel)), label: htmlRel };
    if (ext === 'css') return { html: `<!doctype html><html><head><style>${await P.readText(rel)}</style></head><body><h1>Heading</h1><p>Paragraph text</p><button>Button</button></body></html>`, label: rel + ' (no index.html found)' };
    if (ext === 'js' || ext === 'mjs') return { html: `<!doctype html><html><body><script>${(await P.readText(rel)).replace(/<\/script/gi, '<\\/script')}</script></body></html>`, label: rel };
    if (ext === 'svg') return { html: await P.readText(rel), label: rel };
    if (ext === 'md') return { html: `<!doctype html><pre style="white-space:pre-wrap;font:14px system-ui;padding:16px">${(await P.readText(rel)).replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;')}</pre>`, label: rel };
    return { html: note('No index.html found. Open an .html file to preview it,<br>or use the <b>Run</b> tab for other languages.'), label: rel || '' };
  }
  const normUrl = u => { u = (u || '').trim(); if (!u) return ''; return /^[a-z]+:/i.test(u) ? u : 'https://' + u; };
  async function render() {
    if (dock.hidden || pagePrev.hidden || !previewFrame) return;
    const mode = srcSel.value;
    if (mode === 'url') {
      const u = normUrl(urlIn.value);
      if (u) { previewFrame.post({ type: 'url', url: u }); logLine('info', `Loading ${u} (if it stays blank, the site refuses to be embedded: use ↗)`); }
      return;
    }
    let html, label = '';
    try {
      if (mode === 'play') html = `<!doctype html><html><head><meta charset="utf-8"><style>${pCss.value}</style></head><body>${pHtml.value}<script>${pJs.value.replace(/<\/script/gi, '<\\/script')}<\/script></body></html>`;
      else ({ html, label } = await composeProject());
    } catch (e) { html = note('Preview error: ' + String(e.message || e).replace(/</g, '&lt;')); }
    fileLbl.textContent = label;
    const id = nextId();
    for (const k of handlers.keys()) if (handlers.get(k).preview) handlers.delete(k);
    handlers.set(id, { preview: true, onLog: logLine });
    previewFrame.post({ type: 'render', id, html });
  }
  function scheduleRender(ms = 300, clearLog = false) {
    if (clearLog) logBox.replaceChildren();
    clearTimeout(renderTimer); renderTimer = setTimeout(render, ms);
  }
  function logLine(level, text) {
    logBox.append(h('div', { class: level, text: (level === 'error' ? '✖ ' : level === 'warn' ? '⚠ ' : '') + text }));
    while (logBox.childNodes.length > 500) logBox.firstChild.remove();
    logBox.scrollTop = logBox.scrollHeight;
  }
  P.onChange(() => { if (srcSel.value === 'file' && !dock.hidden) scheduleRender(400); });
  setInterval(() => { const r = P.activeRel(); if (r !== lastRel) { lastRel = r; if (!dock.hidden) { if (srcSel.value === 'file') scheduleRender(100); updateRunLabel(); } } }, 700);

  // ---------------------------------------------------------------- run tab
  function activeLang() { return langSel.value ? langById(langSel.value) : langByExt(extOf(P.activeRel())); }
  function updateRunLabel() { const r = P.activeRel(); const l = activeLang(); runLbl.textContent = r ? `${r} → ${l ? l.label : 'unsupported'}` : 'Open a file to run it'; }
  function outWrite(stream, text) { outBox.append(h('span', { class: stream, text })); outBox.scrollTop = outBox.scrollHeight; }
  let running = false;
  async function runActive() {
    if (running) return;
    const rel = P.activeRel();
    if (!rel) { outWrite('stderr', 'Open a file first.\n'); return; }
    const lang = activeLang();
    running = true; runBtn.disabled = true;
    outWrite('info', `$ run ${rel}\n`);
    try { await execute(lang, await P.readText(rel), stdinBox.value, outWrite); }
    catch (e) { outWrite('stderr', (e.message || String(e)) + '\n'); }
    finally { running = false; runBtn.disabled = false; }
  }
  runBtn.onclick = runActive;
  langSel.onchange = updateRunLabel;

  addEventListener('keydown', e => {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.code;
    if (k === 'KeyP') { e.preventDefault(); e.stopPropagation(); dock.hidden ? openDock('prev') : closeDock(); }
    else if (k === 'KeyR') { e.preventDefault(); e.stopPropagation(); openDock('run'); runActive(); }
  }, true);

  // ---------------------------------------------------------------- shell extensions
  const C = { dim: s => `\x1b[38;5;245m${s}\x1b[0m`, red: s => `\x1b[31m${s}\x1b[0m`, cyan: s => `\x1b[36m${s}\x1b[0m` };
  function tokenize(line) {
    const out = []; const re = /\s*(>>|[|<>]|"(?:[^"\\]|\\.)*"|'[^']*'|[^\s|<>]+)/g; let m;
    while ((m = re.exec(line))) {
      let t = m[1];
      if (/^".*"$/s.test(t)) t = { s: t.slice(1, -1).replace(/\\(.)/g, '$1') };
      else if (/^'.*'$/s.test(t)) t = { s: t.slice(1, -1) };
      else if (['>>', '>', '<', '|'].includes(t)) t = { op: t };
      out.push(t);
    }
    return out.map(t => typeof t === 'string' ? { s: t } : t);
  }
  const HELP = [
    ['Files', 'pwd, ls [dir], cd [dir], cat, head, tail, wc, touch, mkdir, rm, cp <a> <b>, mv <a> <b>, find [text], grep [-i] <text> [file]'],
    ['Write', 'echo text > file   echo more >> file'],
    ['Run code', 'run <file> [< input.txt]   ·   python a.py · node a.js · gcc a.c · g++ a.cpp · java A.java · rustc a.rs · go a.go · ruby · php · lua · bash a.sh · ts · …'],
    ['Inline', 'python -c "print(1+1)"   node -e "console.log(2)"   echo 5 | run a.py'],
    ['Cloud', 'cloud <bash command>   (runs in a throwaway remote Linux sandbox; nothing persists)'],
    ['Editor', 'open <file>, preview [file], langs, history, date, clear, git status|log, ext list'],
    ['Real OS shell', 'realshell   (opens a true terminal on your own machine through the local companion)'],
  ];
  async function termCmd(x, line, parts, out) {
    const toks = tokenize(line);
    const cmd = (toks[0]?.s || '').toLowerCase();
    // pipes:  echo text | run file   /  cat in.txt | python a.py
    const pipeAt = toks.findIndex(t => t.op === '|');
    let pipedStdin = null, rest = toks;
    if (pipeAt > 0) {
      const left = toks.slice(0, pipeAt);
      pipedStdin = await captureLeft(x, left);
      if (pipedStdin == null) { out(C.red('Only "echo …" or "cat <file>" can be piped into a program here.') + '\n'); return true; }
      rest = toks.slice(pipeAt + 1);
    }
    const rc = (rest[0]?.s || '').toLowerCase();
    if (cmd === 'help') {
      out(C.cyan('WebIDE Plus shell') + C.dim(' (browser-local; your files stay in this browser)') + '\n');
      for (const [k, v] of HELP) out(`  ${C.cyan(k.padEnd(13))} ${v}\n`);
      return true;
    }
    if (cmd === 'langs') { out(LANGS.map(l => `${l.label.padEnd(22)} ${C.dim('.' + (l.ext.join(' .') || '-') + '   ' + l.alias.join(', '))}`).join('\n') + '\n'); return true; }
    if (cmd === 'history') { out(x.hist.map((h2, i) => `${String(i + 1).padStart(4)}  ${h2}`).join('\n') + '\n'); return true; }
    if (cmd === 'date') { out(new Date().toString() + '\n'); return true; }
    if (cmd === 'realshell' || cmd === 'companion') { await P.newRealShell(); return true; }
    if (cmd === 'preview') {
      if (toks[1]) await P.open(P.join(x.cwd, toks[1].s));
      openDock('prev'); return true;
    }
    if (cmd === 'cloud' || ((cmd === 'bash' || cmd === 'sh') && toks[1]?.s === '-c')) {
      const code = cmd === 'cloud' ? line.replace(/^\s*cloud\s*/i, '') : (toks[2]?.s || '');
      if (!code.trim()) { out('Usage: cloud <bash command>\n'); return true; }
      await streamRun(x, langById('bash'), code, pipedStdin || '', out); return true;
    }
    if (cmd === 'echo' && pipeAt < 0) {
      const ri = toks.findIndex(t => t.op === '>' || t.op === '>>');
      const text = toks.slice(1, ri < 0 ? undefined : ri).map(t => t.s).join(' ');
      if (ri < 0) { out(text + '\n'); return true; }
      const target = toks[ri + 1]?.s; if (!target) { out('Missing file after >\n'); return true; }
      const rel = P.join(x.cwd, target);
      let prev = '';
      if (toks[ri].op === '>>') { try { prev = await P.readText(rel); } catch {} }
      await P.writeText(rel, prev + text + '\n'); return true;
    }
    if (!P.hasProject() && ['cp', 'mv', 'grep', 'wc', 'tail', 'open', 'run'].includes(cmd)) { out('No workspace open.\n'); return true; }
    if (cmd === 'cp' || cmd === 'mv') {
      const a = toks[1]?.s, b = toks[2]?.s;
      if (!a || !b) { out(`Usage: ${cmd} <from> <to>\n`); return true; }
      const ra = P.join(x.cwd, a); let rb = P.join(x.cwd, b);
      try { const list = await P.listDir(rb); if (Array.isArray(list)) rb = P.join(rb, ra.split('/').pop()); } catch {}
      if (cmd === 'mv') await P.rename(ra, rb); else await P.writeText(rb, await P.readText(ra));
      return true;
    }
    if (cmd === 'tail' || cmd === 'wc') {
      const f = toks[1]?.s; if (!f) { out(`Usage: ${cmd} <file>\n`); return true; }
      const text = await P.readText(P.join(x.cwd, f));
      if (cmd === 'tail') out(text.split(/\r?\n/).slice(-20).join('\n') + '\n');
      else out(`${text.split(/\r?\n/).length} lines  ${(text.match(/\S+/g) || []).length} words  ${text.length} chars  ${f}\n`);
      return true;
    }
    if (cmd === 'grep') {
      let i = 1, flags = '';
      if (toks[1]?.s === '-i') { flags = 'i'; i = 2; }
      const pat = toks[i]?.s, f = toks[i + 1]?.s;
      if (!pat) { out('Usage: grep [-i] <text> [file]\n'); return true; }
      const re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
      const files = f && f !== '.' ? [P.join(x.cwd, f)] : (await P.listFiles()).filter(p => !x.cwd || p.startsWith(x.cwd + '/')).slice(0, 2000);
      let hits = 0;
      for (const rel of files) {
        let text; try { text = await P.readText(rel); } catch { continue; }
        if (text.includes('\u0000')) continue;
        text.split(/\r?\n/).forEach((ln, n) => { if (hits < 300 && re.test(ln)) { hits++; out(`${C.cyan(rel)}:${n + 1}: ${ln.slice(0, 240)}\n`); } });
        if (hits >= 300) { out(C.dim('… stopped at 300 matches\n')); break; }
      }
      if (!hits) out(C.dim('no matches\n'));
      return true;
    }
    if (cmd === 'open') { const f = toks[1]?.s; if (!f) { out('Usage: open <file>\n'); return true; } await P.open(P.join(x.cwd, f)); return true; }

    // ---- running code: run <file> | <alias> <file> | <alias> -c/-e "code"
    const viaRun = rc === 'run';
    const alias = viaRun ? null : langByAlias(rc);
    if (!viaRun && !alias) return false;
    const args = rest.slice(1);
    const inIdx = args.findIndex(t => t.op === '<');
    let stdin = pipedStdin || '';
    if (inIdx >= 0) {
      const f = args[inIdx + 1]?.s; if (!f) { out('Missing file after <\n'); return true; }
      stdin = await P.readText(P.join(x.cwd, f));
    }
    const plain = args.filter((t, i) => !t.op && !(inIdx >= 0 && i === inIdx + 1)).map(t => t.s);
    if (alias && (plain[0] === '-c' || plain[0] === '-e')) {
      if (!plain[1]) { out(`Usage: ${rc} ${plain[0]} "code"\n`); return true; }
      await streamRun(x, alias, plain[1], stdin, out); return true;
    }
    const fileArg = plain.find(a => !a.startsWith('-'));
    if (!fileArg) {
      out(alias ? `Usage: ${rc} <file>${alias.local ? '' : '  or  ' + rc + ' -c "code"'}\n` : 'Usage: run <file> [< input.txt]\n');
      return true;
    }
    const rel = P.join(x.cwd, fileArg);
    let code;
    try { code = await P.readText(rel); } catch (e) { out(C.red(`${fileArg}: ${e.message || 'not found'}`) + '\n'); return true; }
    const lang = alias || langByExt(extOf(rel));
    if (!lang) {
      if (/^html?$/.test(extOf(rel))) { await P.open(rel); openDock('prev'); out(C.dim('Opened in live preview.\n')); return true; }
      out(C.red(`Don't know how to run .${extOf(rel)} files. Type "langs" for the list.`) + '\n'); return true;
    }
    await streamRun(x, lang, code, stdin, out);
    return true;
  }
  async function captureLeft(x, left) {
    const c = (left[0]?.s || '').toLowerCase();
    if (c === 'echo') return left.slice(1).map(t => t.s).join(' ') + '\n';
    if (c === 'cat' && left[1]) { try { return await P.readText(P.join(x.cwd, left[1].s)); } catch { return null; } }
    return null;
  }
  async function streamRun(x, lang, code, stdin, out) {
    const write = (stream, text) => out(stream === 'stderr' ? C.red(text) : stream === 'info' ? C.dim(text) : text);
    try { await execute(lang, code, stdin, write); } catch (e) { write('stderr', (e.message || String(e)) + '\n'); }
  }

  window.WebIDEPlus = { termCmd, execute, openPreview: () => openDock('prev'), openRun: () => openDock('run'), runActive, languages: LANGS };
  mountUi();
})();
