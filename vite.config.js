import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export default defineConfig({
  plugins: [{
    name: 'offline-shell',
    generateBundle(_, bundle) {
      const walk = (dir, prefix = '') => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
        entry.isDirectory() ? walk(join(dir, entry.name), prefix + entry.name + '/') : [prefix + entry.name]);
      const files = ['/', ...Object.keys(bundle).map(f => '/' + f), ...walk('public').map(f => '/' + f)];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const CACHE = 'tempo-${Date.now()}';
const FILES = ${JSON.stringify([...new Set(files)])};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tempo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('/') : Response.error())));
});` });
    }
  }]
});
