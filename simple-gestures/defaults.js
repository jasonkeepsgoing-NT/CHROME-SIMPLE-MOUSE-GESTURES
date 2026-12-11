// Simple Gestures v20261211-1521 PT
// Shared defaults (loaded by content script, background and options page).
// Gesture strings use U/D/L/R, e.g. "DR" = down then right.

var MG_ACTIONS = {
  back: 'Back',
  forward: 'Forward',
  scrollUp: 'Scroll up one screen',
  scrollDown: 'Scroll down one screen',
  scrollTop: 'Scroll to top',
  scrollBottom: 'Scroll to bottom',
  prevTab: 'Previous (left) tab',
  nextTab: 'Next (right) tab',
  closeTab: 'Close tab',
  reopenTab: 'Reopen closed tab',
  newTab: 'New tab',
  duplicateTab: 'Duplicate tab (background, right)',
  reload: 'Reload',
  reloadHard: 'Reload without cache (Ctrl+F5)',
  copy: 'Copy selection (or page URL)',
  paste: 'Paste into field',
  copyLinks: 'Copy links in selection',
  openLinks: 'Open links in selection (background tabs)'
};

var MG_DEFAULTS = {
  gestureEnabled: true,
  dragEnabled: true,
  trailColor: '#1a73e8',
  trailWidth: 3,
  minDragDistance: 20,
  excludedHosts: [],
  gestures: {
    L: 'back',
    R: 'forward',
    U: 'scrollUp',
    D: 'scrollDown',
    DR: 'closeTab',
    RDR: 'reopenTab',
    RLR: 'reopenTab',
    RD: 'scrollBottom',
    RU: 'scrollTop',
    UD: 'reload',
    UDU: 'reloadHard',
    UL: 'prevTab',
    UR: 'nextTab',
    RL: 'copy',
    DU: 'paste',
    DL: 'copyLinks',
    DUR: 'duplicateTab'
  },
  // %s = URL-encoded selected text. position: where the new tab goes ("right"/"left" of current tab)
  // U is intentionally empty: set your own search URL in Settings (see README for a NetSuite example).
  textDrag: {
    U: { url: '', active: false, position: 'right' },
    R: { url: 'https://www.baidu.com/s?wd=%s', active: false, position: 'right' },
    D: { url: 'https://en.wikipedia.org/w/index.php?search=%s', active: false, position: 'right' },
    L: { url: 'https://www.google.com/search?q=%s', active: false, position: 'right' }
  },
  // All left-drag defaults open in background tabs.
  // Links (and images, which open their link or the image itself)
  linkDrag: {
    U: { active: false, position: 'right' },
    R: { active: false, position: 'right' },
    D: { active: false, position: 'right' },
    L: { active: false, position: 'left' }
  }
};

function mgMerge(stored) {
  var d = JSON.parse(JSON.stringify(MG_DEFAULTS));
  if (!stored || typeof stored !== 'object') return d;
  var out = Object.assign(d, stored);
  out.gestures = stored.gestures ? Object.assign({}, stored.gestures) : d.gestures;
  ['textDrag', 'linkDrag'].forEach(function (k) {
    var base = JSON.parse(JSON.stringify(MG_DEFAULTS[k]));
    var s = stored[k] || {};
    ['U', 'R', 'D', 'L'].forEach(function (dir) { base[dir] = Object.assign(base[dir], s[dir] || {}); });
    out[k] = base;
  });
  delete out.imageDrag;
  if (!Array.isArray(out.excludedHosts)) out.excludedHosts = [];
  return out;
}
