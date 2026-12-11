// Simple Gestures v20261211-1236 PT — content script
(function () {
  'use strict';

  function alive() { try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; } }
  // Skip if a live copy is already running in this frame (an orphaned copy after an extension reload is replaced).
  if (window.__sgAlive && window.__sgAlive()) return;
  window.__sgAlive = alive;

  var PLATFORM = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var IS_WIN = /win/i.test(PLATFORM);
  var ARROW = { U: '↑', D: '↓', L: '←', R: '→' };
  var S = mgMerge(null);

  try {
    chrome.storage.sync.get('settings', function (r) { S = mgMerge(r && r.settings); });
    chrome.storage.onChanged.addListener(function (c, area) {
      if (area === 'sync' && c.settings) S = mgMerge(c.settings.newValue);
    });
  } catch (e) { /* context invalidated */ }

  function disabledHere() {
    var h = location.hostname;
    return S.excludedHosts.some(function (x) { x = String(x).trim(); return x && (h === x || h.endsWith('.' + x)); });
  }
  function enabled(flag) { return alive() && S[flag] && !disabledHere(); }

  function send(msg) {
    try {
      return chrome.runtime.sendMessage(msg).catch(function () { return undefined; });
    } catch (e) {
      toast('Extension was updated — reload this page');
      return Promise.resolve(undefined);
    }
  }

  // ---------- on-screen label / toast ----------
  var labelEl = null, toastTimer = 0;
  function label(text) {
    if (!text) { if (labelEl) labelEl.style.display = 'none'; return; }
    if (!labelEl) {
      labelEl = document.createElement('div');
      labelEl.setAttribute('style', [
        'all:initial', 'position:fixed', 'left:50%', 'bottom:12%', 'transform:translateX(-50%)',
        'z-index:2147483647', 'pointer-events:none', 'background:rgba(20,20,20,.82)', 'color:#fff',
        'font:500 15px/1.4 system-ui,-apple-system,Segoe UI,sans-serif', 'padding:8px 16px',
        'border-radius:8px', 'white-space:nowrap', 'max-width:80vw', 'overflow:hidden', 'text-overflow:ellipsis'
      ].join(';'));
    }
    if (!labelEl.isConnected) (document.body || document.documentElement).appendChild(labelEl);
    labelEl.textContent = text;
    labelEl.style.display = 'block';
  }
  function toast(text, ms) {
    label(text);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { label(''); }, ms || 1400);
  }
  function arrows(g) { return g.split('').map(function (c) { return ARROW[c] || c; }).join(''); }

  // ---------- right-button gestures ----------
  var G = { active: false, moved: false, sx: 0, sy: 0, ax: 0, ay: 0, px: 0, py: 0, dirs: [], target: null, canvas: null, ctx: null };
  var suppressMenu = false;
  var lastPlainRightUp = 0;
  var START_DIST = 8, SEG = 18;

  function ensureCanvas() {
    if (G.canvas) return;
    var dpr = window.devicePixelRatio || 1;
    var c = document.createElement('canvas');
    c.width = Math.round(innerWidth * dpr);
    c.height = Math.round(innerHeight * dpr);
    c.setAttribute('style', 'all:initial;position:fixed;left:0;top:0;width:' + innerWidth + 'px;height:' + innerHeight +
      'px;z-index:2147483646;pointer-events:none;');
    (document.body || document.documentElement).appendChild(c);
    var ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    G.canvas = c; G.ctx = ctx;
  }
  function resetGesture() {
    G.active = false; G.moved = false; G.dirs = []; G.target = null;
    if (G.canvas) { G.canvas.remove(); G.canvas = null; G.ctx = null; }
    label('');
  }

  window.addEventListener('mousedown', function (e) {
    if (e.button !== 2 || !enabled('gestureEnabled')) return;
    G.active = true; G.moved = false; G.dirs = []; G.target = e.target;
    G.focusEl = document.activeElement;   // remembered before the click can move focus (used by paste)
    // Snapshot the selection: on macOS/Linux a right-click can collapse or change it before mouseup.
    G.selText = selectedText();
    G.ranges = [];
    var sel = window.getSelection();
    if (sel && !sel.isCollapsed) for (var i = 0; i < sel.rangeCount; i++) G.ranges.push(sel.getRangeAt(i).cloneRange());
    G.sx = G.ax = G.px = e.clientX; G.sy = G.ay = G.py = e.clientY;
    suppressMenu = false;
  }, true);

  window.addEventListener('mousemove', function (e) {
    if (!G.active) return;
    if (!(e.buttons & 2)) { resetGesture(); return; }
    var x = e.clientX, y = e.clientY;
    if (!G.moved) {
      if (Math.hypot(x - G.sx, y - G.sy) < START_DIST) return;
      G.moved = true;
    }
    var dx = x - G.ax, dy = y - G.ay;
    if (Math.hypot(dx, dy) >= SEG) {
      var d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
      if (G.dirs[G.dirs.length - 1] !== d) G.dirs.push(d);
      G.ax = x; G.ay = y;
    }
    ensureCanvas();
    var ctx = G.ctx;
    ctx.strokeStyle = S.trailColor; ctx.lineWidth = S.trailWidth;
    ctx.beginPath(); ctx.moveTo(G.px, G.py); ctx.lineTo(x, y); ctx.stroke();
    G.px = x; G.py = y;
    if (G.dirs.length) {
      var g = G.dirs.join(''), a = S.gestures[g];
      label(arrows(g) + '  ' + (a ? (MG_ACTIONS[a] || a) : '(none)'));
    }
  }, true);

  window.addEventListener('mouseup', function (e) {
    if (e.button !== 2 || !G.active) return;
    var gesture = G.dirs.join(''), target = G.target, focusEl = G.focusEl;
    var snap = { text: G.selText || '', ranges: G.ranges || [] };
    resetGesture();
    if (gesture) {
      suppressMenu = true;
      e.preventDefault(); e.stopPropagation();
      var action = S.gestures[gesture];
      if (action) runAction(action, target, focusEl, snap);
      else toast('No action for ' + arrows(gesture));
    } else if (!IS_WIN) {
      lastPlainRightUp = Date.now();
    }
  }, true);

  window.addEventListener('contextmenu', function (e) {
    if (!enabled('gestureEnabled')) return;
    if (suppressMenu) { suppressMenu = false; e.preventDefault(); e.stopPropagation(); return; }
    // macOS / Linux open the menu on mousedown, before we know whether a gesture follows.
    // Plain right-click there is swallowed; a quick double right-click shows the native menu.
    if (!IS_WIN && G.active) {
      if (Date.now() - lastPlainRightUp < 500) { lastPlainRightUp = 0; resetGesture(); return; }
      e.preventDefault(); e.stopPropagation();
    }
  }, true);

  window.addEventListener('blur', function () { if (G.active) resetGesture(); });

  // ---------- actions ----------
  function runAction(action, target, focusEl, snap) {
    switch (action) {
      case 'scrollUp': return scrollPage(target, -1);
      case 'scrollDown': return scrollPage(target, 1);
      case 'scrollTop': return scrollPage(target, -Infinity);
      case 'scrollBottom': return scrollPage(target, Infinity);
      case 'copy': return doCopy(snap);
      case 'paste': return doPaste(target, focusEl);
      case 'copyLinks': return doLinks(false, snap);
      case 'openLinks': return doLinks(true, snap);
      default: return send({ type: 'tabAction', action: action });
    }
  }

  function findScroller(el) {
    for (; el && el.nodeType === 1 && el !== document.documentElement; el = el.parentElement) {
      var oy = getComputedStyle(el).overflowY;
      if (/(auto|scroll|overlay)/.test(oy) && el.scrollHeight > el.clientHeight + 1) return el;
    }
    return document.scrollingElement || document.documentElement;
  }
  function scrollPage(target, dir) {
    var el = findScroller(target);
    var root = el === document.scrollingElement || el === document.documentElement || el === document.body;
    if (!isFinite(dir)) { el.scrollTo({ top: dir > 0 ? el.scrollHeight : 0, behavior: 'smooth' }); return; }
    var h = root ? window.innerHeight : el.clientHeight;
    el.scrollBy({ top: dir * h * 0.9, behavior: 'smooth' });
  }

  var TEXT_INPUT = /^(text|search|url|tel|email|number|password)$/i;
  function editable(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.isContentEditable) return el;
    if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && TEXT_INPUT.test(el.type || 'text')))
      return (el.disabled || el.readOnly) ? null : el;
    return null;
  }
  function selectedText() {
    var a = document.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /^(text|search|url|tel|email)$/i.test(a.type)))) {
      try { if (a.selectionStart !== a.selectionEnd) return a.value.slice(a.selectionStart, a.selectionEnd); } catch (e) {}
    }
    return String(window.getSelection() || '');
  }

  function doCopy(snap) {
    var text = snap.text, msg = 'Copied selection';
    if (!text.trim()) { text = location.href; msg = 'Copied page URL'; }
    send({ type: 'copy', text: text }).then(function (ok) { toast(ok ? msg : 'Copy failed'); });
  }

  function doPaste(target, focusEl) {
    var el = editable(target && target.closest && target.closest('[contenteditable],input,textarea')) ||
             editable(focusEl) || editable(document.activeElement);
    if (!el) { toast('Paste: no editable field here'); return; }
    send({ type: 'paste' }).then(function (text) {
      if (typeof text !== 'string') { toast('Paste: clipboard read failed'); return; }
      el.focus();
      if (!document.execCommand('insertText', false, text) && 'setRangeText' in el) {
        el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }

  function linksInSelection(ranges) {
    var seen = new Set();
    function add(u) { if (u && /^(https?|ftp):/i.test(u)) seen.add(u); }
    if (!ranges.length) return [];
    var anchors = document.querySelectorAll('a[href]');
    ranges.forEach(function (r) {
      var n = r.commonAncestorContainer;
      var el = n.nodeType === 1 ? n : n.parentElement;
      var a = el && el.closest('a[href]');
      if (a) add(a.href);
      anchors.forEach(function (x) { if (r.intersectsNode(x)) add(x.href); });
      (r.toString().match(/\bhttps?:\/\/[^\s<>"'`]+/gi) || []).forEach(function (u) { add(u.replace(/[)\]},.;:!?'"]+$/, '')); });
    });
    return Array.from(seen);
  }
  function doLinks(open, snap) {
    var urls = linksInSelection(snap.ranges);
    if (!urls.length) { toast('No links in selection'); return; }
    if (open) {
      var list = urls.slice(0, 50);
      send({ type: 'openTabs', urls: list });
      toast('Opening ' + list.length + ' link' + (list.length > 1 ? 's' : '') + (urls.length > 50 ? ' (capped at 50)' : ''));
    } else {
      send({ type: 'copy', text: urls.join('\n') }).then(function (ok) {
        toast(ok ? 'Copied ' + urls.length + ' link' + (urls.length > 1 ? 's' : '') : 'Copy failed');
      });
    }
  }

  // ---------- left-button super drag ----------
  var D = { active: false, kind: null, data: null, sx: 0, sy: 0 };

  function dirOf(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'); }
  function hostOf(tpl) { try { return new URL(tpl.replace('%s', 'x')).hostname.replace(/^www\./, ''); } catch (e) { return tpl; } }
  function looksLikeUrl(t) {
    if (/\s/.test(t)) return null;
    if (/^(https?|ftp):\/\/\S+$/i.test(t)) return t;
    if (/^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(t)) return 'https://' + t;
    return null;
  }

  function dragPlan(kind, data, dir) {
    if (kind === 'text') {
      var url = looksLikeUrl(data);
      var c = S.textDrag[dir];
      if (url) return { url: url, active: c.active, position: c.position, desc: 'Open ' + url };
      if (!c.url) return { url: null, desc: 'Not set — add a search URL in Settings' };
      return { url: c.url.split('%s').join(encodeURIComponent(data)), active: c.active, position: c.position, desc: 'Search ' + hostOf(c.url) };
    }
    if (kind === 'link' || kind === 'image') {
      if (!/^(https?|ftp|file):/i.test(data) && !/^data:image\//i.test(data)) return { url: null, desc: 'Unsupported link type' };
      var lc = S.linkDrag[dir];
      var where = (lc.position === 'left' ? 'left' : 'right') + ', ' + (lc.active ? 'foreground' : 'background');
      return { url: data, active: lc.active, position: lc.position, desc: 'Open ' + (kind === 'image' ? 'image' : 'link') + ' (' + where + ')' };
    }
    return null;
  }

  function isEditableDrop(t) {
    var el = t && (t.nodeType === 1 ? t : t.parentElement);
    return !!(el && (el.isContentEditable || el.closest('input,textarea,[contenteditable=""],[contenteditable="true"]')));
  }

  window.addEventListener('dragstart', function (e) {
    D.active = false;
    if (!enabled('dragEnabled')) return;
    var t = e.target, isText = t.nodeType === 3;
    var el = isText ? t.parentElement : t;
    if (!el || el.nodeType !== 1) return;
    if (el.closest('[draggable="true"]')) return;       // page-managed drag & drop (Gmail rows, Trello cards…)
    if (isEditableDrop(el)) return;                    // moving text inside an editor
    var types = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.types) || []);
    var sel = String(window.getSelection() || '').trim();
    var kind = null, data = null, a;
    if (!isText && types.indexOf('text/uri-list') >= 0 && (a = el.closest('a[href]'))) { kind = 'link'; data = a.href; }
    else if (!isText && el.tagName === 'IMG' && (el.currentSrc || el.src)) { kind = 'image'; data = el.currentSrc || el.src; }
    else if (sel) { kind = 'text'; data = sel; }
    if (!kind) return;
    D = { active: true, kind: kind, data: data, sx: e.clientX, sy: e.clientY };
  }, true);

  window.addEventListener('dragover', function (e) {
    if (!D.active) return;
    if (isEditableDrop(e.target)) { label(''); return; }
    e.preventDefault();
    var ea = (e.dataTransfer && e.dataTransfer.effectAllowed) || 'all';
    try { e.dataTransfer.dropEffect = /copy|all|uninitialized/i.test(ea) ? 'copy' : (/link/i.test(ea) ? 'link' : 'move'); } catch (x) {}
    var dx = e.clientX - D.sx, dy = e.clientY - D.sy;
    if (Math.hypot(dx, dy) < S.minDragDistance) { label(''); return; }
    var dir = dirOf(dx, dy), p = dragPlan(D.kind, D.data, dir);
    label(ARROW[dir] + '  ' + (p ? p.desc : '(none)'));
  }, true);

  window.addEventListener('drop', function (e) {
    if (!D.active) return;
    var st = D; D = { active: false };
    label('');
    if (isEditableDrop(e.target)) return;   // let the browser insert text into the field
    e.preventDefault(); e.stopPropagation();
    var dx = e.clientX - st.sx, dy = e.clientY - st.sy;
    if (Math.hypot(dx, dy) < S.minDragDistance) return;
    var p = dragPlan(st.kind, st.data, dirOf(dx, dy));
    if (!p) return;
    if (!p.url) { toast(p.desc); return; }
    send({ type: 'open', url: p.url, active: p.active, position: p.position });
  }, true);

  window.addEventListener('dragend', function () { if (D.active) { D = { active: false }; label(''); } }, true);
})();
