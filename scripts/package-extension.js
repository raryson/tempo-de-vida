import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import '../extension/sites.js';
const manifestPath = 'extension/manifest.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.content_scripts[0].matches = globalThis.TEMPO_SITES.map(([, domain]) => '*://*.' + domain + '/*');
manifest.content_scripts[0].js = ['sites.js', 'comparison.js', 'content.js'];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
  return (c ^ 0xffffffff) >>> 0;
}
const entries = readdirSync('extension').sort().map(name => [name, readFileSync('extension/' + name)]);
entries.push(['icon-192.png', readFileSync('public/icon-192.png')]);
const local = [], central = [];
let offset = 0;
for (const [name, data] of entries) {
  const filename = Buffer.from(name), compressed = deflateRawSync(data), crc = crc32(data);
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(8, 8);
  header.writeUInt16LE(0x21, 12); header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(compressed.length, 18); header.writeUInt32LE(data.length, 22); header.writeUInt16LE(filename.length, 26);
  const directory = Buffer.alloc(46);
  directory.writeUInt32LE(0x02014b50, 0); directory.writeUInt16LE(20, 4); directory.writeUInt16LE(20, 6);
  directory.writeUInt16LE(8, 10); directory.writeUInt16LE(0x21, 14); directory.writeUInt32LE(crc, 16);
  directory.writeUInt32LE(compressed.length, 20); directory.writeUInt32LE(data.length, 24);
  directory.writeUInt16LE(filename.length, 28); directory.writeUInt32LE(offset, 42);
  local.push(header, filename, compressed); central.push(directory, filename);
  offset += header.length + filename.length + compressed.length;
}
const directory = Buffer.concat(central), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
writeFileSync('public/tempo-de-compra-extensao.zip', Buffer.concat([...local, directory, end]));
