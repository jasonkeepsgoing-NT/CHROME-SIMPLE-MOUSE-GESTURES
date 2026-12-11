// Simple Gestures v20261211-1521 PT — service worker
importScripts('defaults.js');

chrome.action.onClicked.addListener(function () { chrome.runtime.openOptionsPage(); });

// Inject into tabs that were already open when the extension was installed/updated.
chrome.runtime.onInstalled.addListener(async function () {
  var tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*', 'file:///*'] });
  for (var t of tabs) {
    chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, files: ['defaults.js', 'content.js'] })
      .catch(function () {});
  }
});

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.target === 'offscreen' || !sender.tab) return;
  handle(msg, sender.tab).then(sendResponse, function (err) { sendResponse(undefined); console.warn(err); });
  return true;
});

async function handle(msg, tab) {
  switch (msg.type) {
    case 'open': return openTab(msg.url, msg.active, tab, 0, msg.position);
    case 'openTabs':
      for (var i = 0; i < msg.urls.length; i++) await openTab(msg.urls[i], false, tab, i);
      return true;
    case 'copy': return clipboard('write', msg.text);
    case 'paste': return clipboard('read');
    case 'tabAction': return tabAction(msg.action, tab);
  }
}

// Only open ordinary web/file URLs (and inline images). Blocks javascript:, chrome:, etc.
var SAFE_URL = /^(https?|ftp|file):/i, DATA_IMAGE = /^data:image\//i;
function isSafeUrl(url) { return typeof url === 'string' && (SAFE_URL.test(url) || DATA_IMAGE.test(url)); }

async function openTab(url, active, tab, offset, position) {
  if (!isSafeUrl(url)) return false;
  // "left": insert at the current tab's index (pushes current tab one to the right)
  var index = position === 'left' ? tab.index : tab.index + 1 + (offset || 0);
  await chrome.tabs.create({
    url: url, active: !!active, windowId: tab.windowId, index: index, openerTabId: tab.id
  });
  return true;
}

async function tabAction(action, tab) {
  switch (action) {
    case 'back': return chrome.tabs.goBack(tab.id).catch(function () {});
    case 'forward': return chrome.tabs.goForward(tab.id).catch(function () {});
    case 'reload': return chrome.tabs.reload(tab.id);
    case 'reloadHard': return chrome.tabs.reload(tab.id, { bypassCache: true });
    case 'closeTab': return chrome.tabs.remove(tab.id);
    case 'newTab': return chrome.tabs.create({ windowId: tab.windowId, index: tab.index + 1 });
    case 'duplicateTab': {
      // Same URL in a background tab right of the current one (the top-level page URL, even if the gesture was in an iframe).
      var url = tab.url || tab.pendingUrl;
      if (isSafeUrl(url)) return openTab(url, false, tab, 0, 'right');
      // URL not visible to the extension: fall back to Chrome's duplicate, then bring the original tab back to front.
      await chrome.tabs.duplicate(tab.id);
      return chrome.tabs.update(tab.id, { active: true });
    }
    case 'reopenTab': return chrome.sessions.restore().catch(function () {});
    case 'prevTab':
    case 'nextTab': {
      var tabs = await chrome.tabs.query({ windowId: tab.windowId });
      tabs.sort(function (a, b) { return a.index - b.index; });
      var i = tabs.findIndex(function (t) { return t.id === tab.id; });
      var n = tabs.length, j = (i + (action === 'nextTab' ? 1 : -1) + n) % n;
      return chrome.tabs.update(tabs[j].id, { active: true });
    }
  }
}

// Clipboard via an offscreen document: works regardless of page focus/permissions.
var creating = null;
async function ensureOffscreen() {
  if (chrome.offscreen.hasDocument && await chrome.offscreen.hasDocument()) return;
  if (!creating) {
    creating = chrome.offscreen.createDocument({
      url: 'offscreen.html', reasons: ['CLIPBOARD'],
      justification: 'Copy/paste for mouse-gesture actions'
    }).catch(function (e) { if (!/single offscreen/i.test(String(e))) throw e; })
      .finally(function () { creating = null; });
  }
  await creating;
}
async function clipboard(op, text) {
  await ensureOffscreen();
  return chrome.runtime.sendMessage({ target: 'offscreen', op: op, text: text });
}
