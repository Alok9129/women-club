import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { access, readFile } from 'node:fs/promises';
const source = await readFile(new URL('../beauty-home.js', import.meta.url), 'utf8');
const menu = JSON.parse(await readFile(new URL('../beauty-menu.json', import.meta.url), 'utf8'));
async function setup(saved = '[]', blocked = false, search = '', pathname = '/') {
  const nodes = new Map(),
    listeners = {};
  const node = (id) => {
    if (!nodes.has(id))
      nodes.set(id, {
        value: '',
        innerHTML: '',
        textContent: '',
        addEventListener() {},
        scrollIntoView() {},
      });
    return nodes.get(id);
  };
  const navigations = [],
    classes = new Set();
  const context = {
    URLSearchParams,
    location: { pathname, search, assign: (url) => navigations.push(url) },
    document: {
      body: { classList: { add: (value) => classes.add(value) } },
      querySelector: node,
      querySelectorAll: () => [],
      addEventListener: (event, fn) => (listeners[event] = fn),
    },
    window: {},
    sessionStorage: {
      getItem() {
        if (blocked) throw Error('Storage blocked');
        return saved;
      },
      setItem() {},
    },
    fetch: async () => ({ ok: true, json: async () => JSON.parse(JSON.stringify(menu)) }),
  };
  vm.runInNewContext(source, context);
  await new Promise((resolve) => setImmediate(resolve));
  return {
    node,
    navigations,
    classes,
    home: context.window.beautyHome,
    click: (dataset) =>
      listeners.click({ target: { closest: () => ({ dataset, hasAttribute: () => false }) } }),
  };
}
test('catalogue works with blocked storage and malformed saved bags', async () => {
  for (const [saved, blocked] of [
    ['[]', true],
    ['{"bad":true}', false],
    ['"not-an-array"', false],
  ]) {
    const app = await setup(saved, blocked);
    assert.match(app.node('#serviceGrid').innerHTML, /service-card/);
    assert.equal(app.node('#cartCount').textContent, 0);
  }
});
test('bag badge counts only services available in the live catalogue', async () => {
  const app = await setup(JSON.stringify([menu.services[0].id, menu.services[1].id]));
  app.home.setCatalog({ services: [menu.services[0]] });
  assert.equal(app.node('#cartCount').textContent, 1);
  assert.equal(app.home.selected().length, 1);
});
test('opening search result categories preserves the search term', async () => {
  const app = await setup();
  app.node('#search').value = menu.services[0].name;
  app.click({ menuCategory: menu.services[0].category });
  const url = new URL(app.navigations[0], 'http://localhost');
  assert.equal(url.searchParams.get('q'), menu.services[0].name);
  const opened = await setup('[]', false, url.search, url.pathname);
  assert.match(opened.node('#resultCount').textContent, /1 options/);
  app.click({ explore: 'Makeup' });
  assert.equal(app.navigations[1], '/services/makeup');
});
test('every service category opens its own same-tab URL and restores only its options', async () => {
  for (const category of new Set(menu.services.map((s) => s.category))) {
    const app = await setup();
    app.click({ menuCategory: category });
    assert.equal(app.navigations.length, 1);
    const url = new URL(app.navigations[0], 'http://localhost'),
      opened = await setup('[]', false, url.search, url.pathname);
    assert.ok(opened.classes.has('category-page'));
    assert.equal(opened.node('#categoryName').textContent, category);
    assert.equal(
      opened.node('#resultCount').textContent,
      menu.services.filter((s) => s.category === category).length + ' options',
    );
    for (const service of menu.services) {
      assert.equal(
        opened.node('#serviceGrid').innerHTML.includes(`data-menu-add="${service.id}"`),
        service.category === category,
      );
    }
  }
});
test('each service has a unique photo, alt text, and an existing local file when needed', async () => {
  const seen = new Set();
  for (const service of menu.services) {
    assert.ok(service.image);
    assert.ok(service.imageAlt?.trim());
    assert.ok(!seen.has(service.image), `Duplicate service photo: ${service.image}`);
    seen.add(service.image);
    assert.ok(
      !/\.svg$/i.test(service.image),
      `Service uses an illustration instead of a photo: ${service.name}`,
    );
    if (service.image.startsWith('/assets/images/services/'))
      await access(new URL(`../${service.image.slice(1)}`, import.meta.url));
  }
  assert.equal(seen.size, Object.keys(menu.servicePhotos).length);
});
test('every category thumbnail and service card renders its assigned image', async () => {
  const home = await setup();
  assert.equal((home.node('#categories').innerHTML.match(/<img\b/g) || []).length, 8);
  const categorySlugs = {
    'Facials & skin': 'facials-skin',
    Makeup: 'makeup',
    'Hair care': 'hair-care',
    Waxing: 'waxing',
    Nails: 'nails',
    Bridal: 'bridal',
    Mehndi: 'mehndi',
  };
  for (const category of new Set(menu.services.map((s) => s.category))) {
    const app = await setup('[]', false, '?category=' + categorySlugs[category]);
    const html = app.node('#serviceGrid').innerHTML;
    for (const service of menu.services.filter((s) => s.category === category)) {
      const rendered = html.match(
        new RegExp(`<img src="([^"]+)" alt="([^"]*)" data-menu-photo="${service.id}"`),
      );
      assert.ok(rendered, `Missing image for ${service.name}`);
      assert.equal(
        rendered[1].replaceAll('&amp;', '&'),
        service.image,
        `Wrong image for ${service.name}`,
      );
      assert.equal(
        rendered[2].replaceAll('&amp;', '&'),
        service.imageAlt,
        `Wrong alt text for ${service.name}`,
      );
    }
  }
});
