// Refresh previously registered custom-site scripts when the extension is updated.
chrome.runtime.onInstalled.addListener(async details => {
  if (details.reason !== 'update') return;
  const { customSites = [] } = await chrome.storage.local.get({ customSites: [] });
  for (const domain of customSites) {
    const id = 'tempo-custom-' + Array.from(domain, c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    try {
      const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
      if (existing.length) await chrome.scripting.updateContentScripts([{ id, js: ['sites.js', 'comparison.js', 'content.js'] }]);
      else await chrome.scripting.registerContentScripts([{ id, matches: ['*://*.' + domain + '/*'], js: ['sites.js', 'comparison.js', 'content.js'], persistAcrossSessions: true, runAt: 'document_idle' }]);
    } catch {
      // A site can have had its permission removed in the browser.
    }
  }
});
