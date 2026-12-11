// Simple Gestures v20261211-1521 PT — offscreen clipboard helper
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.target !== 'offscreen') return;
  var ta = document.getElementById('ta');
  if (msg.op === 'write') {
    ta.value = msg.text || '';
    ta.select();
    sendResponse(document.execCommand('copy'));
  } else if (msg.op === 'read') {
    ta.value = '';
    ta.focus();
    document.execCommand('paste');
    sendResponse(ta.value);
  }
});
