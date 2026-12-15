/* WebIDE Plus preview host. Loaded by the IDE in a sandboxed iframe WITHOUT allow-same-origin
   (opaque origin), served with a permissive CSP so user code, CDNs and external URLs all work.
   It swaps a nested iframe for every render / run so each one starts from a clean page. */
(function () {
  'use strict';
  let inner = null;

  function hook(id) {
    return '<script>(function(){var I=' + JSON.stringify(id) + ';' +
      'function f(v){try{if(typeof v==="string")return v;if(v instanceof Error)return v.stack||String(v);' +
      'if(typeof v==="function")return String(v);return JSON.stringify(v,null,2)}catch(e){return String(v)}}' +
      'function s(k,a){try{top.postMessage({__wp:"log",id:I,level:k,text:Array.prototype.map.call(a,f).join(" ")},"*")}catch(e){}}' +
      '["log","info","warn","error","debug"].forEach(function(k){var o=console[k];console[k]=function(){s(k,arguments);if(o)o.apply(console,arguments)}});' +
      'addEventListener("error",function(e){s("error",[(e.message||"Error")+(e.lineno?" (line "+e.lineno+")":"")])});' +
      'addEventListener("unhandledrejection",function(e){var r=e.reason;s("error",["Unhandled promise rejection: "+(r&&r.stack||r)])});' +
      '})();<\/script>';
  }

  function withHook(html, id) {
    const h = hook(id);
    if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, m => m + h);
    if (/<!doctype[^>]*>/i.test(html)) return html.replace(/<!doctype[^>]*>/i, m => m + h);
    return h + html;
  }

  function mount(setup) {
    if (inner) inner.remove();
    inner = document.createElement('iframe');
    inner.setAttribute('allow', 'clipboard-read; clipboard-write; fullscreen; autoplay; camera; microphone; geolocation');
    inner.setAttribute('allowfullscreen', '');
    setup(inner);
    document.body.append(inner);
  }

  addEventListener('message', e => {
    if (e.source !== parent) return;
    const m = e.data || {};
    if (m.type === 'render') {
      mount(f => { f.srcdoc = withHook(String(m.html || ''), m.id); });
    } else if (m.type === 'url') {
      mount(f => { f.src = String(m.url || 'about:blank'); });
    } else if (m.type === 'run') {
      const code = String(m.code || '').replace(/<\/script/gi, '<\\/script');
      const html = '<!doctype html><html><head>' + hook(m.id) + '</head><body><script' + (m.module ? ' type="module"' : '') + '>' + code +
        '\n<\/script><script' + (m.module ? ' type="module"' : '') + '>top.postMessage({__wp:"done",id:' + JSON.stringify(m.id) + '},"*")<\/script></body></html>';
      mount(f => { f.srcdoc = html; });
    } else if (m.type === 'clear') {
      if (inner) inner.remove(); inner = null;
    }
  });
  parent.postMessage({ __wp: 'ready' }, '*');
})();
