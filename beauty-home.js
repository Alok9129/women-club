(() => {
  const $ = (s) => document.querySelector(s),
    escape = (value) =>
      String(value ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
  const categories = [
    'All services',
    'Facials & skin',
    'Makeup',
    'Hair care',
    'Waxing',
    'Nails',
    'Bridal',
    'Mehndi',
  ];
  const descriptions = {
    'Facials & skin': 'Facials, cleanup and threading for your self-care routine.',
    Makeup: 'Everyday looks, party glam, eye makeup and saree draping.',
    'Hair care': 'Hair spa, haircuts, blow-dry, occasion styling and root colour.',
    Waxing: 'Choose individual areas or a combined waxing session.',
    Nails: 'Manicure, pedicure, gel polish and little touches of nail art.',
    Bridal: 'Wedding makeup, trials, celebration looks and pre-bridal care.',
    Mehndi: 'Arabic, mandala, traditional and bridal henna designs.',
  };
  const slugs = {
    'All services': 'all',
    'Facials & skin': 'facials-skin',
    Makeup: 'makeup',
    'Hair care': 'hair-care',
    Waxing: 'waxing',
    Nails: 'nails',
    Bridal: 'bridal',
    Mehndi: 'mehndi',
  };
  const params = new URLSearchParams(location.search),
    servicePageSlug = location.pathname.match(/^\/services\/([a-z0-9-]+)$/)?.[1],
    categoryPage = !!servicePageSlug || (location.pathname === '/' && params.has('category'));
  let editorial = [],
    menu = { services: [], servicePhotos: {} },
    catalog = null,
    category = categoryPage
      ? categories.find((name) => slugs[name] === params.get('category')) || 'All services'
      : 'All services';
  if (servicePageSlug)
    category = categories.find((name) => slugs[name] === servicePageSlug) || 'All services';
  const navigateCategory = (name, search = '') => {
    const query = new URLSearchParams();
    if (search.trim()) query.set('q', search.trim());
    location.assign('/services/' + (slugs[name] || 'all') + (query.size ? '?' + query : ''));
  };
  if (categoryPage) {
    document.body.classList.add('category-page');
    document.title = category + ' | Women Club';
    $('#search').value = params.get('q') || '';
    $('#categoryBreadcrumb').hidden = false;
    $('#categoryName').textContent = category;
    $('#servicesHeading').textContent =
      category === 'All services' ? 'Explore all beauty services' : category + ' at home';
    $('#servicesDescription').textContent =
      descriptions[category] || 'Choose a category to explore services and inclusions.';
  }

  let bag;
  try {
    const saved = JSON.parse(sessionStorage.getItem('beauty-service-bag') || '[]');
    bag = new Set(Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []);
  } catch {
    bag = new Set();
  }
  function syncMenu() {
    if (!catalog) return;
    menu.services = catalog.services.map((service) => {
      const details = editorial.find((item) => item.id === service.id);
      return {
        ...details,
        ...service,
        description:
          service.description || details?.description || 'View artist pricing and service details.',
        tag: 'AT YOUR PACE',
      };
    });
    for (const service of menu.services)
      if (!categories.includes(service.category)) {
        categories.push(service.category);
        slugs[service.category] = 'custom-' + service.category;
        descriptions[service.category] = 'Explore available services and artist prices.';
      }
    if (categoryPage) {
      category =
        categories.find((name) => slugs[name] === (servicePageSlug || params.get('category'))) ||
        'All services';
      document.title = category + ' | Women Club';
      $('#categoryName').textContent = category;
      $('#servicesHeading').textContent =
        category === 'All services' ? 'Explore all beauty services' : category + ' at home';
      $('#servicesDescription').textContent =
        descriptions[category] || 'Explore services and artist prices.';
    }
  }
  const allowed = (s) => !catalog || catalog.services.some((item) => item.id === s.id);
  const photosFor = (s) => {
    const own = menu.servicePhotos[s.id] || [];
    return s?.image
      ? [
          { url: s.image, alt: s.imageAlt, source: s.imageCredit || s.image },
          ...own.filter((p) => p.url !== s.image),
        ]
      : own;
  };
  const photo = (s) => {
    const p = s && photosFor(s)[0];
    return p
      ? `<img src="${escape(p.url)}" alt="${escape(p.alt || s.name)}" data-menu-photo="${escape(s.id)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
      : '<img src="/assets/beauty-ritual.svg" alt="Beauty care illustration" loading="lazy">';
  };
  const categoryPhoto = (name) =>
    photo(
      menu.services.find((s) => allowed(s) && (name === 'All services' || s.category === name)),
    );

  function render() {
    if (!$('#serviceGrid')) return;
    $('#categories').innerHTML = categories
      .map(
        (name) =>
          `<button class="category ${category === name ? 'active' : ''}" aria-pressed="${category === name}" data-menu-category="${escape(name)}"><span aria-hidden="true">${categoryPhoto(name)}</span>${escape(name)}</button>`,
      )
      .join('');
    const term = $('#search').value.trim().toLowerCase(),
      services = menu.services.filter(
        (s) =>
          allowed(s) &&
          (category === 'All services' || s.category === category) &&
          `${s.name} ${s.category} ${s.description} ${s.category === 'Mehndi' ? 'henna mehendi mendi' : ''}`
            .toLowerCase()
            .includes(term),
      );
    const groups = categories.slice(1).filter((name) => services.some((s) => s.category === name));
    $('#catalogTitle').textContent = category === 'All services' ? 'Choose your service' : category;
    $('#resultCount').textContent =
      category === 'All services' ? groups.length + ' categories' : services.length + ' options';
    $('#serviceGrid').innerHTML =
      (category === 'All services'
        ? groups.map((name) => {
            const options = services.filter((s) => s.category === name);
            return `<article class="service-card"><div class="service-image">${photo(options[0])}<span class="tag">EXPLORE YOUR OPTIONS</span></div><div class="card-body"><h3><button class="category-title" data-menu-category="${escape(name)}">${escape(name)}</button></h3><p>${escape(descriptions[name])}</p><div class="card-meta">${options.length} options · At your home</div><div class="card-bottom"><div class="price">Your choice<small>Explore services & inclusions</small></div><button class="add" data-menu-category="${escape(name)}">View options →</button></div></div></article>`;
          })
        : services.map(
            (s) =>
              `<article class="service-card"><div class="service-image">${photo(s)}<span class="tag">${escape(s.tag)}</span></div><div class="card-body"><h3>${escape(s.name)}</h3><p>${escape(s.description)}</p><div class="card-meta">At your home · Artist-set price & duration</div><div class="card-bottom"><div class="price">See prices<small>Choose an eligible artist</small></div><button class="add" data-menu-add="${escape(s.id)}" aria-label="${bag.has(s.id) ? 'Remove' : 'Add'} ${escape(s.name)}" aria-pressed="${bag.has(s.id)}">${bag.has(s.id) ? 'Added ✓' : 'Add +'}</button></div></div></article>`,
          )
      ).join('') || '<p class="empty">No services found. Try another search or category.</p>';
    for (const card of $('#serviceGrid').querySelectorAll?.('.service-card') || []) {
      const categoryButton = card.querySelector('[data-menu-category]'),
        image = card.querySelector('.service-image'),
        photoNode = card.querySelector('[data-menu-photo]'),
        target = categoryButton
          ? '/services/' + (slugs[categoryButton.dataset.menuCategory] || 'all')
          : photoNode
            ? '/designs/' + encodeURIComponent(photoNode.dataset.menuPhoto)
            : '';
      if (!target) continue;
      if (image && image.tagName !== 'A') {
        const link = document.createElement('a');
        link.href = target;
        link.className = 'service-image service-card-link';
        link.setAttribute(
          'aria-label',
          categoryButton
            ? 'Explore ' + categoryButton.dataset.menuCategory + ' services'
            : 'View ' + photoNode.dataset.menuPhoto + ' details',
        );
        while (image.firstChild) link.append(image.firstChild);
        image.replaceWith(link);
      }
      const title = card.querySelector('h3');
      if (title && !title.querySelector('a') && !title.querySelector('button')) {
        const link = document.createElement('a');
        link.href = target;
        link.className = categoryButton ? 'category-title' : 'service-name-link';
        link.textContent = title.textContent;
        title.replaceChildren(link);
      }
      if (!categoryButton) {
        const footer = card.querySelector('.card-bottom');
        if (footer && !footer.querySelector('.service-detail-link')) {
          const link = document.createElement('a');
          link.className = 'secondary service-detail-link';
          link.href = target;
          link.textContent = 'View Details';
          footer.prepend(link);
        }
      }
    }
    $('#cartCount').textContent = menu.services.filter((s) => bag.has(s.id) && allowed(s)).length;
  }
  const showBag = () => document.dispatchEvent(new CustomEvent('beauty:bag'));
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.menuCategory || button.dataset.explore) {
      navigateCategory(
        button.dataset.menuCategory || button.dataset.explore,
        button.dataset.explore ? '' : $('#search').value,
      );
      return;
    }
    if (button.dataset.menuAdd) {
      const id = button.dataset.menuAdd;
      bag.has(id) ? bag.delete(id) : bag.add(id);
      try {
        sessionStorage.setItem('beauty-service-bag', JSON.stringify([...bag]));
      } catch {}
      render();
    }
    if (button.dataset.menuRemove) {
      bag.delete(button.dataset.menuRemove);
      try {
        sessionStorage.setItem('beauty-service-bag', JSON.stringify([...bag]));
      } catch {}
      render();
      showBag();
    }
    if (button.id === 'cartBtn') showBag();
    if (button.hasAttribute('data-menu-checkout'))
      document.dispatchEvent(new CustomEvent('beauty:checkout'));
    if (button.id === 'pamperBtn') {
      navigateCategory('All services');
    }
  });
  const fallbackImage = (img) => {
    if (img.dataset.fallback) return;
    img.dataset.fallback = 'true';
    img.src = '/assets/beauty-ritual.svg';
    img.alt = 'Beauty care illustration';
    img.classList.add('illustration-fallback');
  };
  document.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (!img.matches?.('img')) return;
      if (!img.dataset.menuPhoto) {
        fallbackImage(img);
        return;
      }
      const service = menu.services.find((s) => s.id === img.dataset.menuPhoto),
        photos = service ? photosFor(service) : [],
        next = Number(img.dataset.attempt || 0) + 1;
      img.dataset.attempt = next;
      if (next < photos.length) {
        img.src = photos[next].url;
        img.alt = photos[next].alt;
      } else fallbackImage(img);
    },
    true,
  );
  document.querySelectorAll('img').forEach((img) => {
    if (img.complete && !img.naturalWidth) fallbackImage(img);
  });
  $('#search')?.addEventListener('input', render);
  window.beautyHome = {
    setCatalog(value) {
      catalog = value;
      syncMenu();
      render();
    },
    setOffline() {
      catalog = null;
      render();
    },
    selected() {
      return menu.services.filter((s) => bag.has(s.id) && allowed(s));
    },
  };
  fetch('/beauty-menu.json')
    .then((r) => {
      if (!r.ok) throw Error('Menu unavailable');
      return r.json();
    })
    .then((data) => {
      menu = data;
      editorial = data.services;
      syncMenu();
      bag = new Set([...bag].filter((id) => menu.services.some((s) => s.id === id)));
      render();
    })
    .catch(() => {
      $('#serviceGrid').innerHTML =
        '<p class="empty">The service menu could not load. Please refresh.</p>';
    });
})();
