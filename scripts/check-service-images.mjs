import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';

const menu = JSON.parse(await readFile(new URL('../beauty-menu.json', import.meta.url), 'utf8'));
assert.ok(Array.isArray(menu.services) && menu.services.length, 'No service records found');
const ids = new Set(),
  images = new Set();
let local = 0,
  external = 0;
for (const service of menu.services) {
  assert.ok(
    service.id && service.name,
    `Service is missing an id or name: ${JSON.stringify(service)}`,
  );
  assert.ok(!ids.has(service.id), `Duplicate service id: ${service.id}`);
  ids.add(service.id);
  assert.ok(
    typeof service.image === 'string' && service.image,
    `Missing image for ${service.name}`,
  );
  assert.ok(
    !/\.svg(?:\?|$)/i.test(service.image),
    `Service image is an illustration, not a photo: ${service.name}`,
  );
  assert.ok(
    typeof service.imageAlt === 'string' && service.imageAlt.trim(),
    `Missing imageAlt for ${service.name}`,
  );
  assert.ok(!images.has(service.image), `Image is shared by multiple services: ${service.image}`);
  images.add(service.image);
  if (service.image.startsWith('/')) {
    await access(new URL(`../${service.image.slice(1)}`, import.meta.url));
    local++;
  } else {
    const url = new URL(service.image);
    assert.equal(url.protocol, 'https:', `Image URL must use HTTPS: ${service.name}`);
    external++;
  }
}
console.log(
  `Checked ${menu.services.length} services: image and alt text present, all references unique, ${local} local files exist, ${external} external HTTPS references have valid URL syntax.`,
);
if (external)
  console.log(
    'External image reachability and licensing require a separate network and visual review.',
  );
