// Simple Gestures v20261211-1236 PT — options page
var DIRS = ['U', 'R', 'D', 'L'];
var ARROW = { U: '↑', D: '↓', L: '←', R: '→' };
var $ = function (id) { return document.getElementById(id); };

function el(tag, attrs, children) {
  var e = document.createElement(tag);
  Object.keys(attrs || {}).forEach(function (k) {
    if (k === 'checked' || k === 'value') e[k] = attrs[k]; else e.setAttribute(k, attrs[k]);
  });
  (children || []).forEach(function (c) { e.append(c); });
  return e;
}
function toArrows(g) { return g.split('').map(function (c) { return ARROW[c] || c; }).join(''); }
function normGesture(s) {
  return String(s).toUpperCase().replace(/↑/g, 'U').replace(/↓/g, 'D').replace(/←/g, 'L').replace(/→/g, 'R')
    .replace(/[^UDLR]/g, '').replace(/(.)\1+/g, '$1');
}

function gestureRow(g, action) {
  var sel = el('select', {});
  Object.keys(MG_ACTIONS).forEach(function (k) { sel.append(el('option', { value: k }, [MG_ACTIONS[k]])); });
  sel.value = action;
  var inp = el('input', { type: 'text', class: 'g', value: g });
  var show = el('span', { class: 'arrow' }, [toArrows(g)]);
  inp.addEventListener('input', function () { show.textContent = toArrows(normGesture(inp.value)); });
  var del = el('button', { type: 'button', title: 'Remove' }, ['✕']);
  var tr = el('tr', {}, [el('td', {}, [inp]), el('td', {}, [show]), el('td', {}, [sel]), el('td', {}, [del])]);
  del.addEventListener('click', function () { tr.remove(); });
  return tr;
}

function render(S) {
  ['gestureEnabled', 'dragEnabled'].forEach(function (k) { $(k).checked = !!S[k]; });
  ['trailColor', 'trailWidth', 'minDragDistance'].forEach(function (k) { $(k).value = S[k]; });
  $('excludedHosts').value = S.excludedHosts.join('\n');

  var gb = $('gestures').tBodies[0]; gb.textContent = '';
  Object.keys(S.gestures).forEach(function (g) { gb.append(gestureRow(g, S.gestures[g])); });

  var tb = $('textDrag').tBodies[0]; tb.textContent = '';
  DIRS.forEach(function (d) {
    var c = S.textDrag[d];
    tb.append(el('tr', { 'data-dir': d }, [
      el('td', { class: 'arrow' }, [ARROW[d]]),
      el('td', {}, [el('input', { type: 'text', class: 'url', value: c.url, placeholder: 'Not set — e.g. https://www.google.com/search?q=%s' })]),
      el('td', {}, [posSelect(c.position)]),
      el('td', {}, [el('input', { type: 'checkbox', checked: !!c.active })])
    ]));
  });

  var lb = $('linkDrag').tBodies[0]; lb.textContent = '';
  DIRS.forEach(function (d) {
    var c = S.linkDrag[d];
    lb.append(el('tr', { 'data-dir': d }, [
      el('td', { class: 'arrow' }, [ARROW[d]]),
      el('td', {}, [posSelect(c.position)]),
      el('td', {}, [el('input', { type: 'checkbox', checked: !!c.active })])
    ]));
  });
}

function posSelect(v) {
  var s = el('select', {}, [el('option', { value: 'right' }, ['Right of current tab']), el('option', { value: 'left' }, ['Left of current tab'])]);
  s.value = v === 'left' ? 'left' : 'right';
  return s;
}

function collect() {
  var S = {
    gestureEnabled: $('gestureEnabled').checked,
    dragEnabled: $('dragEnabled').checked,
    trailColor: $('trailColor').value,
    trailWidth: Math.max(1, Math.min(12, +$('trailWidth').value || 3)),
    minDragDistance: Math.max(5, Math.min(200, +$('minDragDistance').value || 20)),
    excludedHosts: $('excludedHosts').value.split(/\s+/).map(function (s) { return s.trim(); }).filter(Boolean),
    gestures: {}, textDrag: {}, linkDrag: {}
  };
  var dup = [], noToken = [];
  Array.from($('gestures').tBodies[0].rows).forEach(function (tr) {
    var g = normGesture(tr.querySelector('input').value), a = tr.querySelector('select').value;
    if (!g) return;
    if (S.gestures[g]) dup.push(toArrows(g));
    S.gestures[g] = a;
  });
  Array.from($('textDrag').tBodies[0].rows).forEach(function (tr) {
    var i = tr.querySelectorAll('input');
    var url = i[0].value.trim();
    if (url && url.indexOf('%s') < 0) noToken.push(ARROW[tr.dataset.dir]);
    S.textDrag[tr.dataset.dir] = { url: url, position: tr.querySelector('select').value, active: i[1].checked };
  });
  Array.from($('linkDrag').tBodies[0].rows).forEach(function (tr) {
    S.linkDrag[tr.dataset.dir] = { position: tr.querySelector('select').value, active: tr.querySelector('input').checked };
  });
  return { S: S, dup: dup, noToken: noToken };
}

function status(t) { $('status').textContent = t; setTimeout(function () { $('status').textContent = ''; }, 2500); }

$('ver').textContent = 'Version ' + (chrome.runtime.getManifest().version_name || chrome.runtime.getManifest().version);
chrome.storage.sync.get('settings', function (r) { render(mgMerge(r.settings)); });

$('addGesture').addEventListener('click', function () { $('gestures').tBodies[0].append(gestureRow('', 'back')); });
$('save').addEventListener('click', function () {
  var c = collect();
  chrome.storage.sync.set({ settings: c.S }, function () {
    var notes = [];
    if (c.dup.length) notes.push('duplicate gestures, last one wins: ' + c.dup.join(' '));
    if (c.noToken.length) notes.push('no %s in search URL for ' + c.noToken.join(' ') + ' — selected text will not be inserted');
    status(notes.length ? 'Saved (' + notes.join('; ') + ')' : 'Saved');
    render(mgMerge(c.S));
  });
});
$('reset').addEventListener('click', function () {
  chrome.storage.sync.remove('settings', function () { render(mgMerge(null)); status('Defaults restored'); });
});
$('export').addEventListener('click', function () {
  var blob = new Blob([JSON.stringify(collect().S, null, 2)], { type: 'application/json' });
  var a = el('a', { href: URL.createObjectURL(blob), download: 'simple-gestures-settings.json' });
  a.click();
});
$('import').addEventListener('click', function () {
  var inp = el('input', { type: 'file', accept: '.json,application/json' });
  inp.addEventListener('change', function () {
    var f = inp.files[0]; if (!f) return;
    f.text().then(function (t) {
      try { render(mgMerge(JSON.parse(t))); status('Imported — click Save to keep'); }
      catch (e) { status('Invalid JSON'); }
    });
  });
  inp.click();
});
