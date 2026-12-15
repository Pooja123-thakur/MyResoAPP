(() => {
  const R = window.Restaurant;
  const data = R.data;
  const query = new URLSearchParams(location.search);
  const current = query.get('view') || 'locations';
  const isMenu = current === 'menu';
  const usesSiteHeader = isMenu || ['catering', 'banquets', 'ballroom', 'decor'].includes(current);
  const main = document.querySelector('#content');
  const dialog = document.querySelector('#detailDialog');
  const header = document.querySelector('#pageHeader');
  const footer = document.querySelector('#pageFooter');
  const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const href = value => {
    try {
      const url = new URL(value, location.href);
      return ['http:', 'https:', 'tel:', 'mailto:', 'file:'].includes(url.protocol) ? e(value) : '#';
    } catch { return '#'; }
  };
  const route = view => 'restaurant.html?view=' + view + (R.preview ? '&preview=1' : '');
  const home = 'index.html' + (R.preview ? '?preview=1' : '');
  const link = (label, url, primary = false) => url ? `<a class="rp-btn${primary ? ' rp-primary' : ''}" href="${href(url)}">${e(label)}</a>` : '';
  const image = (url, alt = '', css = '') => url ? `<img class="${css}" src="${href(url)}" alt="${e(alt)}" loading="lazy">` : '';
  const signatureBadge = dish => dish.featured >= 0
    ? `<span class="signature-badge">${image(data.logo || 'resimages/rip/logo.webp', '', 'brand-mark')}Signature</span>` : '';
  const amount = value => e(R.money(value));
  const statusMarkup = branch => {
    const status = R.status(branch);
    return `<span class="rp-status" data-state="${status.state}">${e(status.label)}</span>`;
  };
  const heading = (label, title, copy = '') => `<header class="rp-lead"><span class="rp-kicker">${e(label)}</span><h1>${e(title)}</h1>${copy ? `<p>${e(copy)}</p>` : ''}</header>`;
  const empty = copy => `<p class="rp-tools">${e(copy)}</p>`;
  const options = values => values.map(value => `<option value="${e(value)}">${e(value)}</option>`).join('');
  const liveOrder = branch => link('Order online', branch?.orderUrl, true);
  const reviewMenu = () => link('Browse menu', route('menu'), true);

  function shell() {
    if (usesSiteHeader) {
      header.id = 'hdr';
      header.className = 'hdr';
      window.mountRestaurantHeader(header, { servicePage: current, home });
      const drawer = document.querySelector('#drawer');
      const trigger = header.querySelector('#menuBtn');
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.addEventListener('click', () => {
        drawer.showModal();
        trigger.setAttribute('aria-expanded', 'true');
      });
      drawer.addEventListener('click', event => {
        if (event.target === drawer) drawer.close();
      });
      drawer.addEventListener('close', () => {
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus({ preventScroll: true });
      });
    } else if (current === 'careers') {
      header.classList.add('careers-header');
      header.innerHTML = `<div class="rp-wrap">
        <div class="careers-brand"><a class="rp-brand" href="${home}">${e(data.name)}</a><span>Careers</span></div>
        <nav aria-label="Careers navigation">
          <a href="${home}">Restaurant website</a>
          <button type="button" class="rp-btn" id="serviceTheme">Theme</button>
        </nav>
      </div>`;
    } else {
      const nav = [['menu','Menu'], ['locations',R.branch?.name || 'Locations'], ['catering','Catering'], ['banquets','Banquets'], ['reservations','Reservations']];
      const bagLink = `<a href="${route('bag')}"${current === 'bag' ? ' aria-current="page"' : ''}>Bag (<span data-page-bag-count>${R.quantity()}</span>)</a>`;
      header.innerHTML = `<div class="rp-wrap"><a class="rp-brand" href="${home}">${e(data.name)}</a><nav aria-label="Restaurant navigation">
        ${nav.map(([view, label]) => `<a href="${route(view)}"${current === view ? ' aria-current="page"' : ''}>${e(label)}</a>`).join('')}
        ${bagLink}<button type="button" class="rp-btn" id="serviceTheme">Theme</button></nav>${statusMarkup(R.branch)}</div>`;
    }
    footer.innerHTML = `<div class="rp-wrap"><nav aria-label="More about the restaurant"><a href="${route('about')}">Our story</a><a href="${route('offers')}">Events & offers</a><a href="${home}#download-app">Download the app</a><a href="${home}#newsletter">Newsletter</a><a href="${route('contact')}">Contact</a><a href="${route('help')}">Help</a><a href="${route('careers')}">Careers</a><a href="${href(data.officialMenu)}">Official menu</a></nav><p>${e(R.address(R.branch))}</p></div>`;
    const theme = document.querySelector('#serviceTheme');
    const setTheme = mode => {
      document.documentElement.dataset.theme = mode;
      theme.textContent = mode === 'dark' ? 'Light mode' : 'Dark mode';
    };
    const style = { ...(R.branch?.style || data.style), ...readStyle() };
    document.documentElement.dataset.previewPalette = style.palette || 'ivory';
    setTheme(style.theme === 'dark' ? 'dark' : 'light');
    theme.addEventListener('click', () => {
      const mode = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('royal-india-ano-style', JSON.stringify({ ...readStyle(), theme: mode })); } catch { /* Use the current tab. */ }
      setTheme(mode);
    });
  }
  function readStyle() {
    try { return JSON.parse(localStorage.getItem('royal-india-ano-style')) || {}; } catch { return {}; }
  }
  new ResizeObserver(() => document.documentElement.style.setProperty('--rp-header-height', header.offsetHeight + 'px')).observe(header);

  function locationCard(branch, distance, canSelect) {
    const status = R.status(branch);
    const day = status.date;
    const weekly = R.weekday.map((name, index) => {
      const date = new Date('2000-01-02T12:00:00Z'); // A Sunday for the weekly schedule.
      date.setUTCDate(date.getUTCDate() + index);
      const list = R.intervals({ hours: branch.hours }, date.toISOString().slice(0, 10));
      return `<dt>${name}</dt><dd>${e(R.hoursLabel(list, branch.locale))}</dd>`;
    }).join('');
    const exceptions = Object.keys(branch.specialHours || {}).filter(date => !day || date >= day).sort().map(date =>
      `<dt>${e(date)}</dt><dd>${e(R.hoursLabel(R.intervals(branch, date), branch.locale))}</dd>`).join('');
    const selected = R.branchSelected && branch.id === R.branch?.id;
    return `<article class="rp-card">
      ${image(branch.image, branch.name + ' location')}<h2>${e(branch.name)}</h2><p>${e(R.address(branch))}</p>
      <p>${statusMarkup(branch)}<br>Today · ${e(status.today)}${distance == null ? '' : ' · ' + distance.toFixed(1) + ' mi away'}</p>
      <p>${(branch.services || []).map(e).join(' · ')}</p>
      ${branch.phone ? `<p><a href="tel:${e(branch.phone)}">${e(branch.phoneLabel || branch.phone)}</a></p>` : ''}
      <details><summary>Weekly and special hours</summary><dl class="rp-hours">${weekly}</dl>${exceptions ? `<dl class="rp-hours">${exceptions}</dl>` : '<p class="rp-note">Ask the restaurant about holiday hours.</p>'}</details>
      <div class="rp-actions">
        ${link('View map', R.mapUrl(branch))}${link('Directions', R.mapUrl(branch, true))}
        ${canSelect ? `<button class="rp-btn" data-select-branch="${e(branch.id)}" ${selected ? 'disabled' : ''}>${selected ? 'Selected location' : 'Select location'}</button>` : ''}
        ${liveOrder(branch)}
      </div>
    </article>`;
  }
  function locations() {
    const samples = data.sampleLocations || [];
    const focused = [...R.branches, ...samples].find(branch => branch.id === query.get('branch'));
    const hasMany = !focused && R.branches.length + samples.length > 1;
    const hasCoordinates = R.branches.some(branch => Number.isFinite(branch.latitude) && Number.isFinite(branch.longitude));
    const title = focused?.name || (hasMany ? 'Find your restaurant' : 'Visit us in ' + (R.branch?.name || data.name));
    const description = focused?.sampleHours ? '' : 'Get hours, directions, and ordering information for your location.';
    main.innerHTML = heading('Locations', title, description) +
      `<div class="rp-tools">
        ${focused ? link('View all locations', route('locations')) : ''}
        ${hasMany ? '<label>Search locations<input id="locationSearch" type="search" placeholder="City, state, ZIP, or address"></label>' : ''}
        ${!focused && hasCoordinates ? '<button class="rp-btn" id="nearby">Use my location</button>' : ''}
        ${!focused?.sampleHours ? '<button class="rp-btn" id="locationMap" aria-pressed="false">Map view</button>' : ''}
      </div><p class="rp-note" id="locationMessage" aria-live="polite"></p><div id="locationList" class="rp-grid"></div>`;
    let position = null;
    let map = false;
    const search = document.querySelector('#locationSearch');
    const result = document.querySelector('#locationList');
    const message = document.querySelector('#locationMessage');
    const mapButton = document.querySelector('#locationMap');
    function distance(branch) {
      if (!position || !Number.isFinite(branch.latitude) || !Number.isFinite(branch.longitude)) return null;
      const rad = n => n * Math.PI / 180;
      const a = Math.sin(rad(branch.latitude - position.latitude) / 2) ** 2 +
        Math.cos(rad(position.latitude)) * Math.cos(rad(branch.latitude)) * Math.sin(rad(branch.longitude - position.longitude) / 2) ** 2;
      return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
    }
    function show() {
      const words = (search?.value || '').toLowerCase().trim().split(/\s+/);
      const matchesSearch = branch => (!focused || branch.id === focused.id) && words.every(word => (branch.name + ' ' + R.address(branch)).toLowerCase().includes(word));
      const matches = R.branches.filter(matchesSearch)
        .map(branch => ({ branch, distance: distance(branch) })).sort((a,b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
      const results = matches.map(({branch, distance}) => map
        ? `<article class="rp-card"><h2>${e(branch.name)}</h2><p>${e(R.address(branch))}</p><div class="rp-actions">${link('Open on Google Maps',R.mapUrl(branch),true)}${link('Directions',R.mapUrl(branch,true))}
        <button class="rp-btn" type="button" data-load-map="${e(branch.id)}">Show map here</button>
        ${R.branches.length > 1 && branch.id !== R.branch?.id ? `<button class="rp-btn" data-select-branch="${e(branch.id)}">Select location</button>` : ''}</div></article>`
        : locationCard(branch,distance, Boolean(focused) || R.branches.length > 1));
      if (!map) results.push(...samples.filter(matchesSearch).map(branch => `<article class="rp-card">
        ${image(branch.image,'Illustrative menu photo')}<p class="rp-kicker">Demo branch</p><h2>${e(branch.name)}</h2>
        <p>${e(R.address(branch))}</p><p>${e(branch.description)}</p>
        <p><strong>Sample hours</strong><br>${e(branch.sampleHours)}</p>
        <p><strong>Example services</strong><br>${branch.services.map(e).join(' · ')}</p></article>`));
      result.innerHTML = results.join('') || empty('No locations match that search.');
    }
    mapButton?.addEventListener('click', () => {
      map = !map;
      mapButton.setAttribute('aria-pressed', String(map));
      mapButton.textContent = map ? 'List view' : 'Map view';
      message.textContent = map ? 'Map and directions are available for operating branches.' : '';
      show();
    });
    search?.addEventListener('input', show);
    document.querySelector('#nearby')?.addEventListener('click', () => {
      if (!navigator.geolocation) { message.textContent = 'Geolocation is unavailable. Search by address or ZIP.'; return; }
      navigator.geolocation.getCurrentPosition(result => { position = result.coords; message.textContent = 'Showing the closest locations first.'; show(); },
        () => { message.textContent = 'We could not access your location. Search by address or ZIP.'; }, { timeout: 7000 });
    });
    result.addEventListener('click', event => {
      const loadMap = event.target.closest('[data-load-map]');
      if (loadMap) {
        const branch = R.branches.find(item => item.id === loadMap.dataset.loadMap);
        if (!branch) return;
        const frame = document.createElement('iframe');
        frame.className = 'rp-map';
        frame.title = 'Google map for ' + branch.name;
        frame.src = R.mapEmbedUrl(branch);
        frame.referrerPolicy = 'no-referrer';
        loadMap.closest('article').append(frame);
        loadMap.disabled = true;
      }
      const button = event.target.closest('[data-select-branch]');
      if (button && R.select(button.dataset.selectBranch)) { shell(); show(); }
    });
    show();
  }

  function openDish(dish) {
    if (!dish) return;
    const category = data.categories[dish.category]?.[0] || 'Menu';
    const nutrients = Object.entries(dish.nutrition || {});
    const modifiers = dish.modifiers || [];
    dialog.dataset.style = ['left','right','center','sheet','full'].includes(data.detailStyle) ? data.detailStyle : 'sheet';
    dialog.innerHTML = `<div class="rp-actions"><button type="button" class="rp-btn" id="closeDish">Close</button><span class="rp-kicker">${e(category)}</span>${signatureBadge(dish)}</div>
      <h2 id="detailTitle">${e(dish.name)}</h2>${dish.dishPhoto ? image('resimages/' + dish.image + '.webp', dish.name, 'rp-cover') : ''}
      ${dish.description ? `<p>${e(dish.description)}</p>` : ''}
      ${R.popularity(dish) ? `<p>${e(R.popularity(dish))}</p>` : ''}
      <dl><dt><strong>Ingredients</strong></dt><dd>${dish.ingredients?.length ? e(dish.ingredients.join(', ')) : 'Full ingredients unavailable.'}</dd>
      <dt><strong>Nutrition per serving</strong></dt><dd>${nutrients.length ? nutrients.map(([name, value]) => e(name) + ' ' + e(value)).join(' · ') : 'Nutrition information unavailable.'}</dd>
      <dt><strong>Allergens</strong></dt><dd>${dish.allergens?.length ? e(dish.allergens.join(', ')) : 'Verified allergen details unavailable.'} Please discuss allergies and cross-contact with the restaurant.</dd></dl>
      ${dish.price == null ? empty('Price unavailable. Contact the restaurant for details.') : `<form class="rp-form" id="detailForm">
      ${modifiers.length ? `<fieldset><legend>Customize</legend>${modifiers.map(option => `<label class="rp-check"><input type="checkbox" name="option" value="${e(option.id)}"> ${e(option.label)} ${option.price ? '· ' + amount(option.price) : ''}</label>`).join('')}</fieldset>` : ''}
      <label>Quantity<input type="number" name="quantity" min="1" max="99" value="1" required></label>
      <button class="rp-btn rp-primary" type="submit">Add to bag · <span id="detailPrice">${amount(dish.price)}</span></button>
      <p role="status" id="detailStatus"></p>${link('View bag',route('bag'))}</form>`}`;
    dialog.querySelector('#closeDish').addEventListener('click', () => dialog.close());
    const form = dialog.querySelector('#detailForm');
    if (form) {
      const getSelection = () => new FormData(form).getAll('option');
      const unit = () => dish.price + modifiers.filter(option => getSelection().includes(option.id)).reduce((sum, option) => sum + option.price, 0);
      form.addEventListener('input', () => { dialog.querySelector('#detailPrice').textContent = R.money(unit() * (Number(form.elements.quantity.value) || 1)); });
      form.addEventListener('submit', event => {
        event.preventDefault();
        dialog.querySelector('#detailStatus').textContent = R.add(dish.id, Number(form.elements.quantity.value), getSelection()) ? 'Added to your preview bag.' : 'This item could not be added.';
      });
    }
    dialog.showModal();
  }
  function comboSection(id, combos) {
    if (!combos.length) return '';
    const phone = R.branch?.phone;
    return `<section class="rp-combos" id="${id}" aria-labelledby="comboTitle">
      <header class="rp-actions"><div>
        <h2 id="comboTitle">Plate &amp; drink combos</h2>
        <p>Ask the restaurant about combo pricing.</p>
      </div>${link('Call about combos', phone && 'tel:' + phone)}</header>
      <div class="rp-grid">${combos.map(combo => `<article class="rp-card">
        ${image(combo.image)}<h3>${e(combo.title)}</h3>
        <p>${combo.items.map(dish => e(dish.name)).join(' · ')}</p>
      </article>`).join('')}</div>
    </section>`;
  }
  function menu({ showRequestedDish = true } = {}) {
    const menuItems = R.menuFor();
    const categories = Object.entries(data.categories).filter(([id]) => menuItems.some(dish => dish.category === id));
    const diet = [...new Set(menuItems.flatMap(dish => dish.dietary || []))];
    main.innerHTML = heading('The menu','Explore our menu','Build a preview bag here or continue to the restaurant’s ordering provider.') +
      comboSection('menu-combos', R.combosFor()) +
      `<div class="rp-menu-head"><div class="rp-tools">
        <label>Search dishes<input type="search" id="dishSearch"></label>
        <label>Category<select id="dishCategory"><option value="">All categories</option><option value="signature">Signature dishes</option>${categories.map(([id,[name]]) => `<option value="${e(id)}">${e(name)}</option>`).join('')}</select></label>
        ${diet.length ? `<label>Diet<select id="dishDiet"><option value="">All</option>${options(diet)}</select></label>` : ''}
        <label>Max price<input type="number" min="0" step=".01" id="dishPrice"></label>
        <label>Sort by<select id="dishSort"><option value="featured">Featured</option><option value="price">Price</option><option value="name">Name</option></select></label>
        <button class="rp-btn" id="dishLayout" type="button" aria-pressed="false">Grid view</button>
        ${R.branch?.menuPdf ? `<a class="rp-btn" href="${href(R.branch.menuPdf)}" download aria-label="Download full menu PDF">Download PDF</a>` : ''}
      </div></div><p class="rp-note" id="menuCount" aria-live="polite"></p><p class="rp-sr-only" id="menuBagStatus" role="status"></p><div id="menuResults" class="rp-menu-list"></div>
      <div class="rp-actions">${liveOrder(R.branch)}${link('Official drinks menu',data.drinks)}</div>`;
    const result = document.querySelector('#menuResults');
    const field = id => document.querySelector('#' + id);
    if (query.get('category') && Array.from(field('dishCategory').options).some(option => option.value === query.get('category'))) field('dishCategory').value = query.get('category');
    function show() {
      const search = field('dishSearch').value.toLowerCase().trim();
      const selected = field('dishCategory').value;
      const diet = field('dishDiet')?.value;
      const max = field('dishPrice').value;
      const filtered = menuItems.filter(dish => (!selected || (selected === 'signature' ? dish.featured >= 0 : selected === dish.category)) &&
        (!search || [dish.name, dish.description, ...(dish.ingredients || [])].join(' ').toLowerCase().includes(search)) &&
        (!diet || dish.dietary?.includes(diet)) && (max === '' || dish.price != null && dish.price <= Number(max) * R.minorUnits()));
      const sort = field('dishSort').value;
      filtered.sort((a,b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'price'
        ? (a.price ?? Infinity) - (b.price ?? Infinity) : (a.featured < 0 ? Infinity : a.featured) - (b.featured < 0 ? Infinity : b.featured));
      field('menuCount').textContent = filtered.length + (filtered.length === 1 ? ' dish' : ' dishes');
      result.innerHTML = filtered.length ? filtered.map(dish => `<article class="rp-card rp-dish">
        ${image('resimages/' + dish.image + '.webp',dish.dishPhoto ? dish.name : '')}
        <div><h2>${e(dish.name)}</h2><div class="rp-actions"><span class="rp-kicker">${e(data.categories[dish.category]?.[0] || 'Menu')}</span>${signatureBadge(dish)}</div>${dish.description ? `<p>${e(dish.description)}</p>` : ''}${R.popularity(dish) ? `<p>${e(R.popularity(dish))}</p>` : ''}</div>
        <div class="rp-note">${dish.ingredients?.length ? '<strong>Ingredients</strong><br>' + e(dish.ingredients.join(', ')) : 'Ingredients unavailable'}<br>${dish.nutrition ? 'Nutrition in details' : 'Nutrition unavailable'}</div>
        <div class="rp-dish-actions"><p class="rp-price">${amount(dish.price)}</p>
          ${dish.price != null && !dish.modifiers?.length ? `<button type="button" class="rp-btn rp-primary" data-add-menu-item="${e(dish.id)}" aria-label="Add ${e(dish.name)} to bag">Add to bag</button>` : ''}
          <button type="button" class="rp-btn" data-detail="${e(dish.id)}">${dish.price != null && dish.modifiers?.length ? 'Choose options' : 'Details'}</button>
        </div></article>`).join('') : empty('No dishes match the current filters.');
    }
    main.querySelector('.rp-tools').addEventListener('input', show);
    result.addEventListener('click', event => {
      const button = event.target.closest('[data-detail],[data-add-menu-item]');
      if (!button) return;
      const dish = menuItems.find(item => item.id === (button.dataset.detail || button.dataset.addMenuItem));
      if (!dish) return;
      if (button.hasAttribute('data-detail')) { openDish(dish); return; }
      const quantity = R.quantity();
      const added = R.add(dish.id, 1) && R.quantity() > quantity;
      const total = R.quantity();
      field('menuBagStatus').textContent = added ? `${dish.name} added. Bag has ${total} ${total === 1 ? 'item' : 'items'}.` : `${dish.name} could not be added.`;
      button.textContent = added ? 'Add another' : 'Add to bag';
      button.setAttribute('aria-label', added ? `Add another ${dish.name}` : `Add ${dish.name} to bag`);
    });
    field('dishLayout').addEventListener('click', event => {
      const grid = event.target.getAttribute('aria-pressed') !== 'true';
      event.target.setAttribute('aria-pressed', String(grid));
      event.target.textContent = grid ? 'List view' : 'Grid view';
      result.className = grid ? 'rp-grid' : 'rp-menu-list';
    });
    show();
    if (showRequestedDish && query.has('dish')) openDish(menuItems.find(dish => dish.id === query.get('dish')));
  }

  function bag() {
    main.innerHTML = heading('Your order','Your preview bag', 'This bag is for planning. It does not submit an order or transfer items to the restaurant’s checkout.');
    if (!R.bag.length) { main.insertAdjacentHTML('beforeend', empty('Your bag is empty.') + reviewMenu()); return; }
    const subtotal = R.bag.reduce((sum, line) => sum + line.unit * line.quantity, 0);
    main.insertAdjacentHTML('beforeend', `<div class="rp-cols"><div class="rp-menu-list">
      ${R.bag.map((line,index) => `<article class="rp-card rp-bag-row">
        ${image('resimages/' + line.image + '.webp')}<div><h2>${e(line.name)}</h2><span>${amount(line.unit)} each</span>${line.options.length ? `<p>${line.options.map(e).join(', ')}</p>` : ''}</div>
        <label>Quantity<input type="number" min="1" max="99" step="1" value="${line.quantity}" data-qty="${index}" aria-label="Quantity for ${e(line.name)}"></label>
        <button class="rp-btn" data-remove="${index}" type="button">Remove</button></article>`).join('')}
      </div><section class="rp-card"><h2>Order summary</h2><p>${e(R.branch?.name)}</p><p>Subtotal <strong>${amount(subtotal)}</strong></p>
      <p class="rp-note">Final prices, taxes, fees and fulfillment availability are confirmed in the official checkout.</p>
      <div class="rp-actions">${liveOrder(R.branch)}${link('Keep browsing',route('menu'))}</div></section></div>`);
    main.addEventListener('change', editBag, { once: true });
    main.querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => {
      main.removeEventListener('change', editBag);
      R.update(R.bag[Number(button.dataset.remove)].key, 0);
    }));
  }
  function editBag(event) {
    const input = event.target.closest('[data-qty]');
    if (input?.checkValidity()) R.update(R.bag[Number(input.dataset.qty)].key, Number(input.value));
    else if (input) { input.reportValidity(); main.addEventListener('change',editBag,{once:true}); }
  }

  const venuesFor = (branch = R.branch) => (data.venues || []).filter(venue => !venue.branchId || venue.branchId === branch?.id);
  const packagesFor = branch => (data.catering?.packages || []).filter(pack => !pack.branchId || pack.branchId === branch?.id);
  const formField = (caption, name, type = 'text', required = false, attrs = '') =>
    `<label>${e(caption)}<input type="${type}" name="${name}" ${required ? 'required' : ''} ${attrs}></label>`;
  function eventTypeField(extra = []) {
    const eventTypes = ['Wedding','Engagement','Anniversary','Birthday','Corporate event','Baby or bridal shower','Graduation','Holiday party','Private dining','Other'];
    const occasion = query.get('occasion');
    return `<label>Event type<select name="Event type" required><option value="">Select an event type</option>${[...eventTypes, ...extra].map(type =>
      `<option value="${e(type)}"${type === occasion ? ' selected' : ''}>${e(type)}</option>`).join('')}</select></label>`;
  }
  const inquiryNotes = label => `<label>${e(label)}<textarea maxlength="1200" name="${e(label)}"></textarea></label>`;
  function inquiry(kind) {
    if (!R.branch) return empty('Select a location first.');
    const today = R.status(R.branch).date || new Date().toISOString().slice(0,10);
    const common = `<div class="rp-cols">
      ${formField('Full name','Full name','text',true,'autocomplete="name" maxlength="100"')}
      ${formField('Phone','Phone','tel',true,'autocomplete="tel" maxlength="30"')}
      ${formField('Email','Email','email',true,'autocomplete="email" maxlength="150"')}
      ${formField('Guest count','Guest count','number',true,'min="1" max="10000"')}
      ${formField('Preferred date','Preferred date','date',true,`min="${today}"`)}
      ${formField('Preferred start time','Preferred start time','time',true)}
    </div>`;
    const contactFields = `<div class="rp-cols">
      ${formField('Full name','Full name','text',true,'autocomplete="name" maxlength="100"')}
      ${formField('Email','Email','email',true,'autocomplete="email" maxlength="150"')}
    </div>`;
    const fields = {
      Reservation: `${formField('Occasion (optional)','Occasion','text',false,'maxlength="120"')}${inquiryNotes('Accessibility and other requests')}`,
      Contact: '<label>How can we help?<textarea name="Message" maxlength="1200" required></textarea></label>'
    }[kind];
    return `<form class="rp-form" id="inquiryForm" data-kind="${e(kind)}">
      <h2>${kind === 'Reservation' ? 'Prepare a reservation request' : 'Prepare your inquiry'}</h2>
      <p class="rp-note">Location · ${e(R.branch.name)}. Review your details before contacting the restaurant.${kind !== 'Contact' ? ' Availability is confirmed directly by the restaurant.' : ''}</p>
      ${kind === 'Contact' ? contactFields : common}${fields}
      <label class="rp-check"><input type="checkbox" name="Consent" required> I agree to be contacted about this request.</label>
      <button class="rp-btn rp-primary" type="submit">Review request</button>
      <div role="status" id="formFeedback"></div>
      <div id="inquiryReview" hidden><output id="requestDetails"></output><div class="rp-actions" id="requestChoices"></div></div>
    </form>`;
  }
  const inquiryMinutes = value => {
    if (!value) return NaN;
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  function wireInquiry(resolveBranch = () => R.branch) {
    const form = document.querySelector('#inquiryForm');
    if (!form) return;
    const review = document.querySelector('#inquiryReview');
    const feedback = document.querySelector('#formFeedback');
    const end = form.elements.namedItem('Preferred end time');
    const start = form.elements.namedItem('Preferred start time');
    const guests = form.elements.namedItem('Guest count');
    const venue = form.elements.namedItem('Venue');
    function validate() {
      review.hidden = true;
      feedback.textContent = '';
      if (end) {
        const duration = inquiryMinutes(end.value) - inquiryMinutes(start.value);
        const ballroomMinimum = form.dataset.topic === 'Ballroom package' && resolveBranch()?.id === 'richmond-hill';
        end.setCustomValidity(duration <= 0 ? 'Select an end time after the start time.'
          : ballroomMinimum && duration < 120 ? 'Select at least two hours for the ballroom package.' : '');
      }
      if (venue) {
        const capacity = venuesFor(resolveBranch()).find(item => item.name === venue.value)?.capacity;
        guests.setCustomValidity(capacity && Number(guests.value) > capacity ? 'The listed capacity is ' + capacity + ' guests. Select another venue or ask the restaurant.' : '');
      }
    }
    form.addEventListener('input', validate);
    form.addEventListener('change', validate);
    form.addEventListener('submit', event => {
      event.preventDefault();
      validate();
      if (!form.reportValidity()) return;
      const kind = form.dataset.kind;
      const branch = resolveBranch();
      if (!branch) return;
      const topic = form.dataset.topic;
      const title = (topic || kind) + ' request for ' + branch.name;
      const details = ['Location: ' + branch.name, ...(topic ? ['Request: ' + topic] : []), ...[...new FormData(form)].flatMap(([name,value]) => ['Consent', 'Catering location'].includes(name) || !String(value).trim() ? [] : [name + ': ' + String(value).trim()])].join('\n');
      review.hidden = false;
      document.querySelector('#requestDetails').textContent = details;
      const email = kind !== 'Reservation' && branch.email ? 'mailto:' + branch.email + '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(details) : '';
      document.querySelector('#requestChoices').innerHTML = link('Open email draft',email,true) +
        link(kind === 'Reservation' ? 'Call to request a table' : 'Call the restaurant', branch.phone ? 'tel:' + branch.phone : '', !email);
      feedback.textContent = kind === 'Reservation' ? 'Your request is ready to discuss by phone. No table has been booked.'
        : kind === 'Catering' || topic ? 'Review your request below, then open an email draft or call the restaurant.'
          : 'Your request is ready to review. Nothing has been sent. Open an email draft to send it yourself.';
      if (review.hasAttribute('tabindex')) review.focus();
    });
    validate();
  }
  function inquirySection({ id, titleId, title, copy, contact, form }) {
    return `<section class="catering-section service-inquiry" id="${id}" aria-labelledby="${titleId}">
      <aside class="service-inquiry-aside">
        <h2 id="${titleId}" tabindex="-1">${e(title)}</h2>
        <p class="rp-note">${e(copy)}</p>
        ${form ? `<div class="service-plan-summary">
          <h3>Your event plan</h3><dl id="servicePlanSummary"></dl>
          <p id="serviceEstimate" hidden></p>
        </div>` : ''}
        ${contact}
      </aside>
      ${form || empty('Choose a restaurant location to prepare your request.')}
    </section>`;
  }

  function focusInquiry() {
    const title = main.querySelector('.service-inquiry h2');
    title.scrollIntoView();
    title.focus({ preventScroll: true });
  }

  function catering() {
    let branch = R.branches.find(place => place.id === query.get('branch')) || R.branch;
    const photo = data.catering?.image || 'resimages/rip/dishes-wine.webp';
    const dateFor = place => R.status(place).date || new Date().toISOString().slice(0, 10);
    main.classList.add('catering-page');
    main.innerHTML = serviceHero({
      title: 'Catering', copy: 'Indian and Indo-Chinese trays for office lunches, family gatherings, and celebrations.',
      photo, alt: 'A spread of Royal India Palace dishes arranged on a table',
      action: 'Request catering quote', details: 'Compare tray sizes', detailsId: '#catering-formats'
    }) + `
    ${serviceOverview('catering', branch)}

    <section class="catering-section" id="catering-formats" aria-labelledby="cateringFormatsTitle">
      <div class="catering-section-heading"><h2 id="cateringFormatsTitle">Catering tray options</h2>
        <p id="cateringFormatsLocation"></p></div>
      <div class="catering-formats" id="cateringFormats"></div>
      <div class="catering-occasions"><h3>Menu ideas</h3>
        <ul><li>Tandoor starters</li><li>Curries and vegetarian mains</li><li>Biryani and breads</li><li>Desserts and drinks</li></ul>
        <div class="rp-actions">${link('Browse the Palace menu', route('menu'))}${link('Published food menu', data.officialMenu)}</div>
      </div>
      ${(data.catering?.occasions || []).length ? `<div class="catering-occasions"><h3>Plan for the occasion</h3>
        <ul>${data.catering.occasions.map(occasion => `<li>${e(occasion)}</li>`).join('')}</ul></div>` : ''}
    </section>

    ${serviceQuestions('catering')}
    ${inquirySection({
      id: 'catering-inquiry', titleId: 'cateringInquiryTitle', title: 'Plan your catering order',
      copy: 'Review the trays, menu, and fulfillment options above. Add your event details and contact information when you’re ready to inquire.',
      contact: '<div id="cateringContact"></div>',
      form: branch ? `<form class="rp-form catering-form" id="inquiryForm" data-kind="Catering" aria-labelledby="cateringInquiryTitle">
        <fieldset class="catering-form-section">
          <legend>What are you planning?</legend>
          <div class="catering-choices">
            <label class="catering-choice"><input type="radio" name="Request type" value="One-time event" checked><span><strong>One-time event</strong><small>Lunches, parties, and celebrations</small></span></label>
            <label class="catering-choice"><input type="radio" name="Request type" value="Recurring office meals"><span><strong>Recurring office meals</strong><small>Ask about a regular meal schedule</small></span></label>
          </div>
          <fieldset id="cateringFrequency" hidden disabled>
            <label>Preferred frequency<select name="Frequency" required><option value="">Select frequency</option>${options(['Weekly', 'Every other week', 'Monthly', 'Other'])}</select></label>
          </fieldset>
        </fieldset>


        <fieldset class="catering-form-section">
          <legend>Event details</legend>
          <div class="catering-fields">
            <label>Restaurant location<select name="Catering location">${R.branches.map(place =>
              `<option value="${e(place.id)}"${place.id === branch.id ? ' selected' : ''}>${e(place.name)}</option>`).join('')}</select></label>
            ${eventTypeField(['Family gathering'])}
            ${formField('Event date','Preferred date','date',true,`min="${dateFor(branch)}"`)}
            ${formField('Preferred time','Preferred start time','time',true)}
            ${formField('Guest count','Guest count','number',true,'min="1" max="10000" inputmode="numeric"')}
            <label>Tray size<select name="Package"></select></label>
          </div>
          <fieldset class="catering-fulfillment">
            <legend>Pickup or delivery request</legend>
            <div class="catering-choices">
              <label class="catering-choice"><input name="Fulfillment" value="Pickup" type="radio" required><span><strong>Pickup</strong></span></label>
              <label class="catering-choice"><input name="Fulfillment" value="Delivery request" type="radio" required><span><strong>Request delivery</strong></span></label>
            </div>
          </fieldset>
          <fieldset class="catering-delivery" id="deliveryField" hidden disabled>
            <legend>Delivery address</legend>
            <div class="catering-fields">
              ${formField('Street address','Delivery address','text',true,'autocomplete="shipping street-address" maxlength="150"')}
              ${formField('City','Delivery city','text',true,'autocomplete="shipping address-level2" maxlength="100"')}
              ${formField('State or region','Delivery state','text',true,'autocomplete="shipping address-level1" maxlength="100"')}
              ${formField('ZIP or postal code','Delivery postal code','text',true,'autocomplete="shipping postal-code" maxlength="16"')}
            </div>
          </fieldset>
        </fieldset>

        <fieldset class="catering-form-section">
          <legend>Menu and preferences</legend>
          <div class="catering-fields">
            ${formField('Menu ideas (optional)','Menu ideas','text',false,'maxlength="240" placeholder="Dishes or trays you have in mind"')}
            ${formField('Estimated budget (optional)','Budget','text',false,'maxlength="100"')}
          </div>
          ${inquiryNotes('Dietary requirements or other requests (optional)')}
        </fieldset>
        <fieldset class="catering-form-section">
          <legend>Contact details</legend>
          <div class="catering-fields">
            ${formField('Full name','Full name','text',true,'autocomplete="name" maxlength="100"')}
            ${formField('Company or organization (optional)','Company','text',false,'autocomplete="organization" maxlength="100"')}
            ${formField('Email','Email','email',true,'autocomplete="email" maxlength="150"')}
            ${formField('Phone','Phone','tel',true,'autocomplete="tel" maxlength="30"')}
          </div>
        </fieldset>
        <label class="rp-check"><input type="checkbox" name="Consent" required> I agree to be contacted about this request.</label>
        <div class="rp-actions"><button class="rp-btn rp-primary" type="submit">Review request</button></div>
        <div role="status" id="formFeedback"></div>
        <div class="catering-review" id="inquiryReview" tabindex="-1" hidden><h3>Your request summary</h3><output id="requestDetails"></output><div class="rp-actions" id="requestChoices"></div></div>
      </form>` : ''
    })}

    ${serviceExtras('catering')}`;

    const form = main.querySelector('#inquiryForm');
    const formats = main.querySelector('#cateringFormats');
    function paintLocation() {
      const packs = packagesFor(branch);
      main.querySelector('#service-overview').outerHTML = serviceOverview('catering', branch);
      main.querySelector('#cateringFormatsLocation').textContent = branch?.name || '';
      formats.innerHTML = packs.length ? packs.map(pack => `<article class="catering-format">
        ${image(pack.image || photo)}<div class="catering-format-copy">
          ${pack.serves ? `<p class="rp-kicker">${e(pack.serves)}</p>` : ''}<h3>${e(pack.name)}</h3>
          ${pack.description ? `<p>${e(pack.description)}</p>` : ''}
          ${pack.price == null ? '' : `<p>${amount(pack.price)} ${e(pack.priceBasis || '')}</p>`}
          ${form ? `<button type="button" class="rp-btn" data-catering-package="${e(pack.name)}">Choose ${e(pack.name)}</button>` : ''}
        </div></article>`).join('') : empty('Ask the restaurant about available catering formats.');
      main.querySelector('#cateringContact').innerHTML = branch
        ? `<div class="catering-contact-card"><h3>${e(branch.name)}</h3><p>${e(R.address(branch))}</p>
          <div class="rp-actions">${link('Official catering form', branch.cateringUrl)}${link('Call the restaurant', branch.phone && 'tel:' + branch.phone)}</div></div>`
        : link('Find a restaurant', route('locations'));
      if (!form) return;
      const trays = form.elements.namedItem('Package');
      const currentPackage = trays.value;
      trays.innerHTML = '<option value="">Help me choose</option>' + options(packs.map(pack => pack.name));
      if (packs.some(pack => pack.name === currentPackage)) trays.value = currentPackage;
      form.elements.namedItem('Preferred date').min = dateFor(branch);
    }
    paintLocation();
    wireServiceGallery('catering');
    wireServiceChat('catering');
    if (!form) return;
    const frequency = form.querySelector('#cateringFrequency');
    const delivery = form.querySelector('#deliveryField');
    function updateChoices() {
      frequency.hidden = frequency.disabled = form.elements.namedItem('Request type').value !== 'Recurring office meals';
      delivery.hidden = delivery.disabled = form.elements.namedItem('Fulfillment').value !== 'Delivery request';
    }
    form.addEventListener('change', event => {
      if (event.target.name === 'Catering location') {
        branch = R.branches.find(place => place.id === event.target.value) || branch;
        paintLocation();
      }
      updateChoices();
    });
    document.addEventListener('restaurant:branch', () => {
      if (!R.branch || branch === R.branch) return;
      const locationField = form.elements.namedItem('Catering location');
      locationField.value = R.branch.id;
      locationField.dispatchEvent(new Event('change', { bubbles: true }));
    });
    formats.addEventListener('click', event => {
      const tray = event.target.closest('[data-catering-package]');
      if (!tray) return;
      const select = form.elements.namedItem('Package');
      select.value = tray.dataset.cateringPackage;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      focusInquiry();
    });
    updateChoices();
    wireInquiry(() => branch);
    wireServicePlan('catering', () => branch);
  }
  const photoRoot = 'resimages/rip/';
  const serviceAlbums = {
    catering: [
      ['dishes-wine.webp', 'A spread of Palace dishes'],
      ['buffet.webp', 'Buffet setup for a celebration'],
      ['tandoori-chicken.webp', 'Tandoori chicken']
    ],
    banquets: [
      ['galaxy2.webp', 'Galaxy Hall'],
      ['skylark1.webp', 'Skylark Hall'],
      ['hall-banquet.webp', 'Round tables set for a banquet']
    ],
    ballroom: [
      ['galaxy1.webp', 'Wedding entrance at the Palace'],
      ['skylark2.webp', 'Skylark Hall prepared for an event'],
      ['hall-banquet.webp', 'Round-table reception setup']
    ],
    decor: [
      ['hall-gold.webp', 'Gold accents and table settings'],
      ['buffet.webp', 'Draped stage backdrop'],
      ['hall-banquet.webp', 'Banquet table styling']
    ]
  };
  const eventReviewUrl = 'https://us.sulekha.com/south-richmond-hill-ny/restaurants/royal-india-palace-1014562';
  const eventReviews = [
    ['I would recommend Royale Indian Palace for any occasion or just dining.', 'Sandra Kishun', 'Birthday celebration', 'Sulekha', eventReviewUrl],
    ['the food was excellent and also the service', 'Angtengi Sherpa', 'Birthday celebration', 'Sulekha', eventReviewUrl]
  ];
  const cateringReviews = [
    ['Royal Palace catered our wedding function, the food was so good', 'Wedding catering guest', 'Wedding catering', 'Superpages', 'https://www.superpages.com/richmond-hill-ny/indian-restaurants'],
    ['The butter Chicken is amazing!', 'Y. David', 'Restaurant buffet', 'Palace website', 'https://royalindiany.com/']
  ];

  function serviceExtras(view) {
    const reviews = view === 'catering' ? cateringReviews : eventReviews;
    return `<section class="catering-section service-gallery" id="service-gallery" aria-labelledby="serviceGalleryTitle">
      <div class="catering-section-heading"><h2 id="serviceGalleryTitle">${view === 'decor' ? 'Décor lookbook' : 'Photo gallery'}</h2><p>Richmond Hill</p></div>
      <div class="service-gallery-grid">${serviceAlbums[view].map(([file, caption], index) => `<button type="button" data-service-photo="${index}" aria-haspopup="dialog">
        ${image(photoRoot + file)}
        <span>${e(caption)} <span class="service-photo-expand" aria-hidden="true">↗</span></span>
      </button>`).join('')}</div>
    </section>
    <section class="catering-section service-testimonials" aria-labelledby="serviceTestimonialsTitle">
      <h2 id="serviceTestimonialsTitle">From our guests</h2>
      <div class="service-quote-grid">${reviews.map(([quote, author, occasion, source, url]) => `<figure>
        <blockquote><p>“${e(quote)}”</p></blockquote>
        <figcaption><strong>${e(author)}</strong><span>${e(occasion)} · <a href="${href(url)}">${e(source)}</a></span></figcaption>
      </figure>`).join('')}</div>
    </section>`;
  }

  function wireServiceGallery(view) {
    const album = serviceAlbums[view];
    const gallery = main.querySelector('.service-gallery');
    dialog.classList.add('service-photo-dialog');
    dialog.innerHTML = `<form method="dialog" class="service-photo-controls">
      <button class="rp-btn" type="submit" autofocus>Close photo</button>
    </form>
    <figure><img alt=""><figcaption id="detailTitle" aria-live="polite"></figcaption></figure>
    <div class="service-photo-controls">
      <button class="rp-btn" type="button" data-photo-step="-1">Previous photo</button>
      <button class="rp-btn" type="button" data-photo-step="1">Next photo</button>
    </div>`;
    const photo = dialog.querySelector('img');
    const title = dialog.querySelector('#detailTitle');
    let selected = 0;
    let opener;
    function paint(index) {
      selected = (index + album.length) % album.length;
      const [file, caption] = album[selected];
      photo.src = photoRoot + file;
      title.textContent = caption + ' · ' + (selected + 1) + ' of ' + album.length;
    }

    gallery.addEventListener('click', event => {
      const button = event.target.closest('[data-service-photo]');
      if (!button) return;
      opener = button;
      paint(Number(opener.dataset.servicePhoto));
      dialog.showModal();
    });
    dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
    dialog.addEventListener('click', event => {
      const button = event.target.closest('[data-photo-step]');
      if (button) paint(selected + Number(button.dataset.photoStep));
    });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      paint(selected + (event.key === 'ArrowLeft' ? -1 : 1));
    });
  }

  const relatedServices = { banquets: 'Banquets', ballroom: 'Ballroom Packages', decor: 'Décor Packages', catering: 'Catering' };
  function serviceNavigation() {
    return `<nav class="service-navigation" aria-label="Event services">
      ${Object.entries(relatedServices).map(([view, label]) => `<a href="${href(route(view))}"${view === current ? ' aria-current="page"' : ''}>${e(label)}</a>`).join('')}
    </nav>`;
  }

  function serviceHero({ title, copy, photo, alt, action, details, detailsId }) {
    return `<section class="catering-hero${photo ? '' : ' event-hero-text'}" aria-labelledby="serviceTitle">
      <div class="catering-hero-copy">
        <h1 id="serviceTitle">${e(title)}</h1>
        <p>${e(copy)}</p>
        <div class="rp-actions">${link(details, detailsId, true)}
          <a class="service-hero-link" href="#inquiryForm">${e(action)}</a></div>
      </div>
      ${photo ? `<figure class="catering-hero-media"><img class="catering-hero-photo" src="${href(photo)}" alt="${e(alt)}" fetchpriority="high"></figure>` : ''}
    </section>${serviceNavigation()}
    <nav class="service-page-links" aria-label="On this page">
      <a href="#service-overview">Pricing &amp; details</a><a href="${href(detailsId)}">Options</a>
        <a href="#service-questions">Questions &amp; chat</a><a href="#inquiryForm">Inquiry form</a>
      <a href="#serviceGalleryTitle">Photos</a><a href="#serviceTestimonialsTitle">Reviews</a>
    </nav>`;
  }

  const ballroomBars = [
    ['Beer & Wine', 10, 'Beer selections include Corona, Taj Mahal, Modelo, and more. White wines include Chardonnay, Pinot Grigio, and Sauvignon Blanc.'],
    ['Premium Open Bar', 15, 'Featured spirits include Tanqueray, Jack Daniel’s, Jameson, and Bulleit Bourbon.'],
    ['Royal Premium Open Bar', 25, 'Combines the Beer & Wine and Premium Open Bar selections.']
  ];
  const banquetRates = [['Room rental only', 30], ['Venue with food', 60]];
  const eventPackages = {
    ballroom: {
      title: 'Ballroom Packages',
      photo: 'skylark2.webp', alt: 'Skylark Hall set up for a reception',
      copy: 'Plan your reception with ballroom setup, buffet service, and optional bar packages.',
      heading: 'What the ballroom package includes', detail: 'Minimum booking of two hours',
      groups: [
        ['Room & table setup', ['Round tables, chairs, and white linens', 'Napkins in your choice of color', 'Plates, flatware, glassware, and serving utensils']],
        ['Buffet & beverages', ['Buffet tables and warmers', 'Soft drinks and ice', 'Optional open bar packages']],
        ['Event service', ['Setup and cleanup', 'Discuss staffing and timing with the venue team']]
      ],
      action: 'Request ballroom pricing', topic: 'Ballroom package'
    },
    decor: {
      title: 'Décor Packages',
      photo: 'hall-gold.webp', alt: 'Banquet tables decorated with gold accents',
      copy: 'Choose draping, lighting, stage details, and florals for your event.',
      heading: 'What the Royal Décor Package includes',
      groups: [
        ['Lighting & draping', ['LED lighting', 'Draping in your choice of colors']],
        ['Stage & backdrop', ['Stage setup and skirting', 'Backdrop and paired throne chairs']],
        ['Tables & florals', ['Table runners and centerpieces with branches or flowers', 'White floral arrangements']]
      ],
      action: 'Request décor pricing', topic: 'Décor package'
    }
  };

  const banquetListing = 'https://www.eventective.com/south-richmond-hill-ny/royal-india-palace-802760.html';
  const serviceInfo = {
    catering: {
      label: 'Catering', source: 'https://royalindiany.com/catering',
      facts: [
        ['Tray sizes', 'Half pan for about 20–35 guests and full pan for 60 or more at Richmond Hill.'],
        ['Menu and fulfillment', 'Indian and Indo-Chinese trays for pickup or a delivery request. Include your address for delivery.'],
        ['Price and lead time', 'Tray prices, delivery fees, service area, and minimum notice are unpublished. Your dish choices, date, and order size go into the quote.']
      ],
      questions: [
        ['Which tray size should I choose?', 'Richmond Hill lists half pans for about 20–35 guests and full pans for 60 or more. Portion sizes vary by dish and how many dishes you serve.', /tray|pan|serv(e|ing)|people|guests|portion/i],
        ['How do pickup and delivery work?', 'Select pickup or request delivery. Include the delivery ZIP code and event time so the team can confirm service area, timing, and fees.', /deliver|pickup|ship|zip|pick up/i],
        ['Are tray prices and lead times listed?', 'Tray prices, minimum notice, and delivery fees are unpublished. The quote depends on your dishes, tray sizes, event date, and fulfillment.', /price|cost|budget|minim|lead|notice|fee|date|availab/i],
        ['What about dietary needs?', 'Browse the menu, add dietary needs to your inquiry, and speak with the restaurant about ingredients and cross-contact before ordering.', /diet|vegetarian|vegan|allerg|halal|gluten|menu/i]
      ]
    },
    banquets: {
      label: 'Banquet', source: 'https://royalindiany.com/event-space',
      facts: [
        ['Private rooms', 'Four options ranging from approximately 100 to 400 guests. Capacity varies with seating, staging, and dance-floor layout.'],
        ['Listed starting prices', 'Room rental from $30 per person and venue with food from $60 per person. These are starting rates from the venue’s Eventective listing.'],
        ['Rental and extras', 'The listing describes a six-hour standard rental with furniture, linens, stage and backdrop, buffet setup, basic tableware, ice, and soft drinks. Specialty packages have their own terms.']
      ],
      questions: [
        ['Which halls fit my guest count?', 'The Palace lists about 100 for the Royal Cellar, 200 each for Galaxy and Skylark, and 400 for the combined halls. Use the guest-count filter to compare them.', /hall|room|seat|capac|guest|people|size/i],
        ['What are the starting prices?', 'The venue’s Eventective listing starts at $30 per person for room rental or $60 per person with food. The rate depends on the room, date, guest count, and package.', /price|cost|rate|rental|budget|estimate|fee/i],
        ['Can I use outside vendors?', 'The Eventective listing allows outside catering, alcohol, DJs, and décor for its room-rental options. The specific package and venue agreement set the terms.', /outside|vendor|cater|alcohol|dj|decor/i],
        ['What is confirmed with the inquiry?', 'The venue confirms the requested date, layout capacity, guest minimum, deposit, and any additional charges in the written quote or booking agreement.', /book|date|deposit|availab|tour|tax|cancel/i]
      ]
    },
    ballroom: {
      label: 'Ballroom', source: 'https://royalindiany.com/ballroom-packages',
      facts: [
        ['Minimum duration', 'Two hours for the published ballroom package.'],
        ['Included setup', 'Round tables, chairs, white linens, colored napkins, tableware, buffet equipment, soft drinks, ice, setup, and cleanup.'],
        ['Optional bar', 'Beer & Wine $10, Premium $15, and Royal Premium $25 per person per hour. The base ballroom rate and staffing charges are unpublished.']
      ],
      questions: [
        ['What comes with the ballroom?', 'The ballroom package includes furniture, linens, tableware, buffet setup and warmers, soda, ice, setup, and cleanup. The venue lists waitstaff, bar staff, and buffet staff for discussion during a tour.', /include|staff|table|linen|buffet|clean|setup/i],
        ['What are the bar packages?', 'Beer & Wine is $10, Premium Open Bar is $15, and Royal Premium Open Bar is $25 per person per hour. The cards below list drinks for each tier.', /drink|bar|wine|beer|cocktail|spirit|alcohol/i],
        ['Can I calculate a planning estimate?', 'Choose a bar tier and enter the guest count and start and end times. Your plan shows the published bar rate multiplied by guests and hours. Room rental, staff, tax, and other fees are separate from that calculation.', /price|cost|rate|estimate|fee|budget/i],
        ['Is there a minimum or booking calendar?', 'The published ballroom package has a two-hour minimum. The site can prepare a request for your date, and the Palace confirms availability and base pricing.', /hour|minim|date|book|availab/i]
      ]
    },
    decor: {
      label: 'Décor', source: 'https://royalindiany.com/menus',
      facts: [
        ['Lighting and color', 'LED lighting and draping in your choice of colors.'],
        ['Stage and tables', 'Stage setup, skirting, backdrop, two throne chairs, table runners, branch centerpieces, and floral arrangements.'],
        ['Package price', 'The Palace lists the Royal Décor Package inclusions. Base pricing, upgrades, and access times are unpublished.']
      ],
      questions: [
        ['Can I choose my décor colors?', 'Yes. The Royal Décor Package lists draping in your choice of colors. Add your palette or theme to your plan.', /color|colour|theme|drap|palette|light/i],
        ['What comes with the stage?', 'The package includes the stage setup, a stage skirt, a backdrop, and two throne chairs.', /stage|chair|throne|backdrop|include/i],
        ['What are the centerpiece options?', 'The published package lists branch centerpieces, floral centerpieces, white floral arrangements, and table runners.', /flower|floral|centerpiece|runner|table/i],
        ['Are prices or upgrades listed?', 'The Palace publishes the essentials included in the Royal Décor Package. Base pricing, upgrade prices, and installation access times are unpublished.', /price|cost|budget|upgrade|fee|availab|time/i]
      ]
    }
  };

  function serviceOverview(view, branch = R.branch) {
    const info = serviceInfo[view];
    const facts = view === 'catering' && branch?.id !== 'richmond-hill'
      ? [['Tray sizes', 'Available formats and serving ranges for the selected location are shown below.'], ...info.facts.slice(1)]
      : view === 'banquets' && branch?.id !== 'richmond-hill'
        ? [['Venue details', 'Compare the rooms, features, and guest capacities for this location below.']]
        : info.facts;
    return `<section class="catering-section service-overview" id="service-overview" aria-labelledby="serviceOverviewTitle">
      <div class="catering-section-heading"><h2 id="serviceOverviewTitle">Pricing &amp; details at a glance</h2>
        <a href="${href(info.source)}">Palace service details</a></div>
      <dl class="service-facts">${facts.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>
      ${view === 'banquets' && branch?.id === 'richmond-hill' ? `<p class="service-source"><a href="${href(banquetListing)}">See the Eventective pricing and rental listing</a></p>` : ''}
    </section>`;
  }

  function serviceQuestions(view) {
    const info = serviceInfo[view];
    const chatUrl = data.serviceChatUrls?.[view];
    let aiLink = '';
    try {
      if (new URL(chatUrl).protocol === 'https:') aiLink = link('Open ' + info.label + ' AI chat', chatUrl);
    } catch { /* The guided chat is available without a configured provider. */ }
    return `<section class="catering-section service-questions" id="service-questions" aria-labelledby="serviceQuestionsTitle">
      <div><h2 id="serviceQuestionsTitle">Frequently asked questions</h2>
        <div class="service-faq">${info.questions.map(([question, answer]) => `<details><summary>${e(question)}</summary><p>${e(answer)}</p></details>`).join('')}</div></div>
      <section class="service-chat" id="service-chat" aria-labelledby="serviceChatTitle">
        <h3 id="serviceChatTitle">${e(info.label)} planning chat</h3>
        <p>Ask about the published options, or choose a question below.</p>
        <div class="service-chat-prompts">${info.questions.map(([question], index) => `<button type="button" class="rp-btn" data-chat-question="${index}">${e(question)}</button>`).join('')}</div>
        <div class="service-chat-log" role="log" aria-label="Planning chat messages"></div>
        <form class="service-chat-form"><label for="serviceChatInput">Your question</label><div>
          <input id="serviceChatInput" name="question" required maxlength="240" autocomplete="off" placeholder="Ask a ${e(info.label.toLowerCase())} question">
          <button class="rp-btn rp-primary" type="submit">Ask</button>
        </div></form>
        ${aiLink}
      </section>
    </section>`;
  }

  function wireServiceChat(view) {
    const chat = main.querySelector('#service-chat');
    const form = chat.querySelector('form');
    const log = chat.querySelector('[role="log"]');
    const questions = serviceInfo[view].questions;
    function reply(question, match) {
      const entry = document.createElement('div');
      const prompt = document.createElement('p');
      prompt.className = 'service-chat-user';
      prompt.textContent = question;
      const response = document.createElement('p');
      response.textContent = match?.[1] || 'I can help with the topics listed above. For an exact quote or a specific date, use the inquiry form on this page.';
      entry.append(prompt, response);
      log.append(entry);
      log.scrollTop = log.scrollHeight;
    }
    chat.addEventListener('click', event => {
      const button = event.target.closest('[data-chat-question]');
      if (!button) return;
      const match = questions[Number(button.dataset.chatQuestion)];
      reply(match[0], match);
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const input = form.elements.question;
      const question = input.value.trim();
      if (!question) return;
      const topic = /\b(price|prices|cost|rates?|budget|fees?|estimate)\b/i.test(question) ? 'price' : question;
      reply(question, questions.find(([, , matches]) => matches.test(topic)));
      form.reset();
    });
  }

  function chooseServiceOption(name, value) {
    const field = main.querySelector('#inquiryForm')?.elements.namedItem(name);
    if (!field) return;
    field.value = value;
    field.dispatchEvent(new Event('change', { bubbles: true }));
    focusInquiry();
  }

  function wirePlanChoices() {
    main.addEventListener('click', event => {
      const button = event.target.closest('[data-plan-package],[data-plan-venue],[data-plan-decor]');
      if (!button) return;
      if (button.dataset.planPackage) chooseServiceOption('Package', button.dataset.planPackage);
      if (button.dataset.planVenue) chooseServiceOption('Venue', button.dataset.planVenue);
      if (button.dataset.planDecor) {
        const field = [...main.querySelectorAll('#inquiryForm [name="Décor priority"]')]
          .find(input => input.value === button.dataset.planDecor);
        if (!field) return;
        field.checked = true;
        field.dispatchEvent(new Event('change', { bubbles: true }));
        focusInquiry();
      }
    });
  }

  function wireServicePlan(view, resolveBranch) {
    const form = main.querySelector('#inquiryForm');
    if (!form) return;
    const summary = main.querySelector('#servicePlanSummary');
    const estimate = main.querySelector('#serviceEstimate');
    const read = name => form.elements.namedItem(name)?.value || '';
    function paint() {
      const guests = Number(read('Guest count'));
      const pack = read('Package');
      const bar = read('Bar package');
      const date = read('Preferred date');
      const start = read('Preferred start time');
      const end = read('Preferred end time');
      const hours = (inquiryMinutes(end) - inquiryMinutes(start)) / 60;
      const priorities = [...form.querySelectorAll('[name="Décor priority"]:checked')].map(field => field.value).join(', ');
      const selection = [
        ['Location', resolveBranch()?.name || ''], ['Event', read('Event type')], ['Date', date],
        ['Time', [start, end].filter(Boolean).join('–')], ['Guests', read('Guest count')], ['Venue', read('Venue')],
        [view === 'catering' ? 'Tray' : 'Package', pack], ['Fulfillment', read('Fulfillment')], ['Bar', bar],
        ['Décor', priorities || read('Décor ideas')]
      ];
      summary.innerHTML = selection.filter(([, value]) => value).map(([label, value]) =>
        `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('');
      const barPrice = ballroomBars.find(([name]) => name === bar)?.[1];
      const banquetPrice = banquetRates.find(([name]) => name === pack)?.[1];
      const validGuests = Number.isInteger(guests) && guests > 0 && guests <= 10000;
      let line = '';
      if (view === 'ballroom' && validGuests && hours >= 2 && barPrice && resolveBranch()?.id === 'richmond-hill') {
        line = `Estimated bar subtotal ${R.money(Math.round(barPrice * guests * hours * R.minorUnits()))} for ${guests} guests over ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(hours)} hours. Room, staffing, taxes, and other fees are excluded.`;
      } else if (view === 'banquets' && validGuests && banquetPrice && resolveBranch()?.id === 'richmond-hill') {
        line = `Listed starting estimate ${R.money(banquetPrice * guests * R.minorUnits())} for ${guests} guests, before any applicable taxes and additional fees.`;
      }
      estimate.textContent = line;
      estimate.hidden = !line;
    }
    form.addEventListener('input', paint);
    form.addEventListener('change', paint);
    paint();
  }

  function eventInquiry(branch, title, copy, topic, venues, selectedVenue) {
    const date = R.status(branch).date || new Date().toISOString().slice(0, 10);
    const custom = topic === 'Ballroom package'
      ? `<label>Bar package (optional)<select name="Bar package"><option value="">Discuss with the venue</option>${options(ballroomBars.map(([name]) => name))}</select></label>`
      : topic === 'Décor package'
        ? formField('Décor colors or theme (optional)', 'Décor ideas', 'text', false, 'maxlength="200"')
        : `<label>Seating style (optional)<select name="Seating style"><option value="">Help me choose</option>${options(['Banquet', 'Reception', 'Theater', 'Classroom', 'Other'])}</select></label>`;
    const venuePackages = [...new Set([
      ...(branch?.id === 'richmond-hill' ? banquetRates.map(([name]) => name) : []),
      ...venues.flatMap(venue => (venue.packages || []).map(pack => pack.name))
    ])];
    return inquirySection({
      id: 'event-inquiry', titleId: 'eventInquiryTitle', title, copy,
      contact: branch ? `<div class="catering-contact-card"><h3>${e(branch.name)}</h3><p>${e(R.address(branch))}</p>
          <div class="rp-actions">
            ${link('Official event inquiry', topic !== 'Banquet' && branch.id === 'richmond-hill' ? 'https://royalindiany.com/party' : branch.eventsUrl)}
            ${link('Call the venue', branch.phone && 'tel:' + branch.phone)}
          </div></div>` : link('Find a restaurant', route('locations')),
      form: branch ? `<form class="rp-form catering-form" id="inquiryForm" data-kind="Banquet" data-topic="${e(topic)}" aria-labelledby="eventInquiryTitle">
        <fieldset class="catering-form-section">
          <legend>Your event</legend>
          <div class="catering-fields">
            <label>Preferred venue<select name="Venue"><option value="">Help me choose</option>
            ${venues.map(venue => `<option value="${e(venue.name)}"${venue === selectedVenue ? ' selected' : ''}>${e(venue.name)}</option>`).join('')}</select></label>
            ${eventTypeField()}
            ${formField('Event date', 'Preferred date', 'date', true, `min="${date}"`)}
            ${formField('Guest count', 'Guest count', 'number', true, 'min="1" max="10000" inputmode="numeric"')}
            ${formField('Start time', 'Preferred start time', 'time', true)}
            ${formField('End time', 'Preferred end time', 'time', true)}
          </div>
        </fieldset>
        <fieldset class="catering-form-section">
          <legend>Preferences</legend>
          <div class="catering-fields">
            ${custom}
            ${formField('Estimated budget (optional)', 'Budget', 'text', false, 'maxlength="100"')}
            ${topic === 'Banquet' && venuePackages.length ? `<label>Package (optional)<select name="Package"><option value="">Request custom quote</option>${options(venuePackages)}</select></label>` : ''}
          </div>
          ${topic === 'Décor package' ? `<fieldset class="decor-priorities">
            <legend>What would you like to plan? (optional)</legend>
            ${eventPackages.decor.groups.map(([name]) => `<label class="rp-check"><input type="checkbox" name="Décor priority" value="${e(name)}"> ${e(name)}</label>`).join('')}
          </fieldset>` : ''}
          ${inquiryNotes('Other requests (optional)')}
        </fieldset>
        <fieldset class="catering-form-section">
          <legend>Contact details</legend>
          <div class="catering-fields">
            ${formField('Full name', 'Full name', 'text', true, 'autocomplete="name" maxlength="100"')}
            ${formField('Email', 'Email', 'email', true, 'autocomplete="email" maxlength="150"')}
            ${formField('Phone', 'Phone', 'tel', true, 'autocomplete="tel" maxlength="30"')}
          </div>
        </fieldset>
        <label class="rp-check"><input type="checkbox" name="Consent" required> I agree to be contacted about this request.</label>
        <div class="rp-actions"><button class="rp-btn rp-primary" type="submit">Review request</button></div>
        <div role="status" id="formFeedback"></div>
        <div class="catering-review" id="inquiryReview" tabindex="-1" hidden><h3>Your request summary</h3><output id="requestDetails"></output><div class="rp-actions" id="requestChoices"></div></div>
      </form>` : ''
    });
  }

  function banquets() {
    const branch = R.branch;
    const venues = venuesFor(branch);
    const focused = venues.find(venue => venue.id === query.get('venue'));
    main.classList.add('catering-page');
    main.innerHTML = serviceHero({
      title: focused?.name || 'Banquets & Events',
      copy: 'Explore private halls for weddings, birthdays, and company events.',
      photo: focused ? focused.image : photoRoot + 'galaxy2.webp',
      alt: focused?.name || 'Galaxy Hall at Royal India Palace',
      action: 'Ask about availability', details: 'Explore the halls', detailsId: '#event-venues'
    }) + serviceOverview('banquets', branch) + `<section class="catering-section" id="event-venues" aria-labelledby="eventVenuesTitle">
      <div class="catering-section-heading"><h2 id="eventVenuesTitle">${focused ? 'Explore your venue' : 'Compare the halls'}</h2><p>${e(branch?.name)}</p></div>
      ${!focused && venues.length > 1 ? `<div class="rp-tools event-capacity-filter">
        <label>Estimated guest count<input type="number" id="eventGuestFilter" min="1" step="1" inputmode="numeric" placeholder="e.g. 150" aria-controls="eventVenueCards"></label>
        <p id="eventCapacityStatus" role="status">Filter by listed capacity. The venue team confirms the room setup.</p>
      </div>` : ''}
      <div class="catering-formats" id="eventVenueCards">${(focused ? [focused] : venues).map(venue => `<article class="catering-format event-venue-card${venue.image ? '' : ' event-venue-text'}" data-capacity="${e(venue.capacity || '')}">
        ${image(venue.image, venue.name)}
        <div class="catering-format-copy">
          <h3>${e(venue.name)}</h3>
          ${venue.capacity ? `<p class="service-capacity">About ${e(venue.capacity)} guests</p>` : ''}
          <ul class="service-list">${(venue.amenities || []).map(amenity => `<li>${e(amenity)}</li>`).join('')}</ul>
          ${branch ? `<button type="button" class="rp-btn" data-plan-venue="${e(venue.name)}">Choose ${e(venue.name)}</button>` : ''}
          ${focused ? link('Compare all halls', route('banquets')) : ''}
        </div>
      </article>`).join('') || empty('Contact the restaurant for available event spaces.')}</div>
    </section>
    ${branch?.id === 'richmond-hill' ? `<section class="catering-section" aria-labelledby="banquetOptionsTitle">
      <div class="catering-section-heading"><h2 id="banquetOptionsTitle">Compare rental packages</h2>
        <a href="${href(banquetListing)}">Published starting rates</a></div>
      <div class="catering-formats">${banquetRates.map(([name, price]) => `<article class="package-card">
        <h3>${e(name)}</h3><p><strong>From ${amount(price)}</strong> per guest</p>
        <p>${name === 'Room rental only' ? 'Standard rental with room setup. Outside catering is an option.' : 'Venue rental with in-house Indian catering. Menu and staffing depend on the event package.'}</p>
        <button type="button" class="rp-btn" data-plan-package="${e(name)}">Choose ${e(name)}</button>
      </article>`).join('')}</div>
    </section>` : ''}
    ${serviceQuestions('banquets')}
    ${eventInquiry(branch, 'Plan a banquet or tour', 'Choose a hall and package, then add your event details for an availability or tour request.', 'Banquet', venues, focused)}
    ${serviceExtras('banquets')}`;
    const guestFilter = main.querySelector('#eventGuestFilter');
    guestFilter?.addEventListener('input', () => {
      const count = guestFilter.validity.valid ? guestFilter.valueAsNumber : NaN;
      const cards = [...main.querySelectorAll('#eventVenueCards [data-capacity]')];
      let matches = 0;
      for (const card of cards) {
        const capacity = Number(card.dataset.capacity);
        card.hidden = count > 0 && capacity > 0 && capacity < count;
        if (!card.hidden) matches++;
      }
      main.querySelector('#eventCapacityStatus').textContent = !(count > 0)
        ? 'Filter by listed capacity. The venue team confirms the room setup.'
        : matches ? `${matches} of ${cards.length} spaces shown. Confirm room setup with the venue team.`
          : 'No listed hall fits that guest count. Ask the venue team about your options.';
    });
    wirePlanChoices();
    wireServiceGallery('banquets');
    wireInquiry(() => branch);
    wireServicePlan('banquets', () => branch);
    wireServiceChat('banquets');
  }

  function packagesPage(view) {
    const branch = R.branch;
    const pack = eventPackages[view];
    const venues = venuesFor(branch);
    main.classList.add('catering-page');
    main.innerHTML = serviceHero({
      ...pack, photo: photoRoot + pack.photo, details: 'See what’s included', detailsId: '#package-details'
    }) + serviceOverview(view, branch) + `<section class="catering-section" id="package-details" aria-labelledby="packageTitle">
      <div class="catering-section-heading"><h2 id="packageTitle">${e(pack.heading)}</h2>${pack.detail ? `<p>${e(pack.detail)}</p>` : '<a href="#service-gallery">See the décor lookbook</a>'}</div>
      <div class="package-grid">${pack.groups.map(([title, items]) => `<article class="package-card">
        <h3>${e(title)}</h3><ul class="service-list">${items.map(item => `<li>${e(item)}</li>`).join('')}</ul>
        ${view === 'decor' && branch ? `<button type="button" class="rp-btn" data-plan-decor="${e(title)}">Add to my plan</button>` : ''}
      </article>`).join('')}</div>
    </section>
    ${view === 'ballroom' ? `<section class="catering-section" aria-labelledby="barTitle">
      <div class="catering-section-heading"><h2 id="barTitle">Optional open bar</h2><a href="https://royalindiany.com/ballroom-packages">Published package details</a></div>
      <div class="package-grid">${ballroomBars.map(([name, price, drinks]) => `<article class="package-card">
        <h3>${e(name)}</h3><p><strong>${amount(price)}</strong> per person, per hour</p>
        <p>${e(drinks)}</p>
        ${branch ? `<button type="button" class="rp-btn" data-ballroom-bar="${e(name)}">Choose ${e(name)}</button>` : ''}
      </article>`).join('')}</div>
    </section>` : ''}
    ${venues.length ? `<section class="catering-section" aria-labelledby="packageVenuesTitle">
      <div class="catering-section-heading"><h2 id="packageVenuesTitle">Palace venue options</h2>
        <a href="${href(route('banquets'))}">See hall photos and features</a></div>
      <div class="service-venue-options">${venues.map(venue => `<article class="package-card">
        <h3>${e(venue.name)}</h3>${venue.capacity ? `<p>About ${e(venue.capacity)} guests</p>` : ''}
        ${branch ? `<button type="button" class="rp-btn" data-plan-venue="${e(venue.name)}">Choose this venue</button>` : ''}
      </article>`).join('')}</div>
    </section>` : ''}
    ${serviceQuestions(view)}
    ${eventInquiry(branch, pack.action, view === 'ballroom'
      ? 'Tell the venue team when you’re celebrating, how many guests to expect, and which bar option you’d like to discuss.'
      : 'Share your venue, event date, and any colors or styling ideas you’d like the team to work with.', pack.topic, venues)}
    ${serviceExtras(view)}`;
    main.querySelector('#barTitle')?.closest('section').addEventListener('click', event => {
      const choice = event.target.closest('[data-ballroom-bar]');
      if (choice) chooseServiceOption('Bar package', choice.dataset.ballroomBar);
    });
    wireServiceGallery(view);
    wirePlanChoices();
    wireInquiry(() => branch);
    wireServicePlan(view, () => branch);
    wireServiceChat(view);
  }
  const ballroom = () => packagesPage('ballroom');
  const decor = () => packagesPage('decor');

  function reservations() {
    main.innerHTML = heading('Reservations','Make time for the table','The restaurant takes reservations by phone. Prepare the details for your call.') +
      `<div class="rp-cols"><section class="rp-card">${image('resimages/rip/dining-booths.webp','Dining booths at Royal India Palace')}<h2>${e(R.branch?.name)}</h2><p>${statusMarkup(R.branch)}</p>
      ${link('Call to reserve', R.branch?.reservationUrl, true)}</section>${inquiry('Reservation')}</div>`;
    wireInquiry();
  }
  function offers() {
    const today = R.status(R.branch).date || new Date().toISOString().slice(0,10);
    const events = (data.events || []).filter(event => event.date >= today && (!event.branchId || event.branchId === R.branch?.id)).sort((a,b) => a.date.localeCompare(b.date));
    const activeOffers = R.active(data.offers,R.branch).filter(offer => offer.kind !== 'combo');
    const checkout = R.giftCardUrl();
    const giftPhone = R.branch?.phone;
    main.innerHTML = heading('What’s on','Events & offers','See upcoming public events and offers for your selected location.') +
      comboSection('offers-combos', R.combosFor()) +
      `<h2>Upcoming events</h2>${events.length ? `<div class="rp-grid">${events.map(event=> `<article class="rp-card">${image(event.image)}<p class="rp-kicker"><time datetime="${e(event.date)}">${e(new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(event.date + 'T12:00:00Z')))}</time></p><h3>${e(event.title)}</h3>${event.description ? `<p>${e(event.description)}</p>` : ''}${link('Event details',event.url)}</article>`).join('')}</div>` : empty('No upcoming events are listed.')}
        <h2>Current offers</h2>${activeOffers.length ? `<div class="rp-grid">${activeOffers.map(offer=>`<article class="rp-card">${image(offer.image)}<h3>${e(offer.title)}</h3><p>${e(offer.description)}</p>${link('Offer details',offer.url)}</article>`).join('')}</div>` : empty('No current offers are listed.')}
        <h2>Gift Cards</h2><section class="rp-card">
          <h3>Give a taste of the Palace</h3>
          <p>${checkout ? 'Choose a gift card through the Palace’s official checkout.' : 'Ask the restaurant about gift card availability, amounts, and purchase options.'}</p>
          ${checkout ? link('Buy a gift card', checkout, true) : giftPhone
            ? link('Call about gift cards', 'tel:' + giftPhone, true) : link('Ask about gift cards', route('contact'), true)}
        </section>`;
  }
  function about() {
    main.innerHTML = heading('Our story', data.name, data.description) + `<div class="rp-cols"><section class="rp-card">${image('resimages/rip/tables-mural.webp','Dining room with a mural')}<h2>Family hospitality in Queens</h2><p>${e(data.story)}</p>${reviewMenu()}</section>
    <section class="rp-card"><h2>Plan your visit</h2><p>${e(R.address(R.branch))}</p><div class="rp-actions">${link('Location details',route('locations'))}${link('Read Google reviews',data.reviewsUrl)}</div></section></div>
    ${data.chefs?.length ? `<h2>Meet our chefs</h2><div class="rp-grid">${data.chefs.map(chef=>`<article class="rp-card">${image(chef.image,chef.name)}<h3>${e(chef.name)}</h3><p>${e(chef.title)}</p><p>${e(chef.bio)}</p></article>`).join('')}</div>` : ''}`;
    const app = data.app;
    const { apple, android } = R.appLinks();
    if (apple || android) main.insertAdjacentHTML('beforeend', `<section class="rp-card"><h2>Download our app</h2>${image(app.image)}<p>${e(app.description)}</p><div class="rp-actions">${link('App Store',apple)}${link('Google Play',android)}</div></section>`);
  }
  function contact() {
    const branch = R.branch;
    const approved = (branch?.contacts || []).filter(item => item.public === true);
    main.innerHTML = heading('Contact', 'Talk to the restaurant') + (branch ? `<div class="rp-cols">
      ${locationCard(branch)}<section class="rp-card"><h2>How can we help?</h2>
      <div class="rp-shortcuts">${link('Call ' + (branch.phoneLabel || branch.phone),branch.phone && 'tel:' + branch.phone)}
      ${link('Email the restaurant',branch.email && 'mailto:' + branch.email)}
      ${approved.map(item=>link(item.label,item.number && 'tel:'+item.number)).join('')}
      ${link('WhatsApp', R.whatsappUrl(branch))}
      ${(data.social || []).map(([name,url])=>link(name,url)).join('')}</div>${inquiry('Contact')}</section></div>` : empty('No public contact details are configured.'));
    wireInquiry();
  }
  function help() {
    main.innerHTML = heading('Restaurant help','How can we help?','Get answers from the restaurant’s published information.') +
      `<div class="rp-cols"><section class="rp-card"><h2>Common questions</h2>
      <label>Choose a topic<select id="helpTopic">${options(['Hours','Menu and allergens','Order online','Catering','Banquets','Reservations'])}</select></label>
      <p id="helpAnswer" aria-live="polite"></p><div class="rp-actions" id="helpAction"></div></section>
      <section class="rp-card"><h2>Talk to a person</h2>${link('Contact the restaurant',route('contact'),true)}</section></div>`;
    const topic = document.querySelector('#helpTopic');
    const answers = {
      Hours: [R.status(R.branch).label,'View location','locations'],
      'Menu and allergens': ['Review dish information in the menu. For allergies or cross-contact, speak with the restaurant before ordering.','Browse menu','menu'],
      'Order online': ['Use the restaurant’s ordering provider to see currently available items and fulfillment.','Go to order options','bag'],
      Catering: ['Share your date, guest count and pickup or delivery preference with the catering team.','Catering','catering'],
      Banquets: ['Explore the halls and contact the venue team about capacity, packages or availability.','Banquets','banquets'],
      Reservations: ['The restaurant takes reservations by phone.','Reservation details','reservations']
    };
    function answer() {
      const [text,label,view] = answers[topic.value];
      document.querySelector('#helpAnswer').textContent = text;
      document.querySelector('#helpAction').innerHTML = link(label,route(view),true);
    }
    topic.addEventListener('change',answer);
    answer();
  }
  function careers() {
    const branches = [...R.branches].sort((a,b) => [a.state, a.city, a.name].join(' ').localeCompare([b.state, b.city, b.name].join(' ')));
    const branchesById = new Map(branches.map(branch => [branch.id, branch]));
    const jobs = (data.jobs || []).filter(job => job?.title && job.active !== false && job.enabled !== false
      && (!job.branchId || branchesById.has(job.branchId)));
    const teams = [
      { id:'kitchen', title:'Kitchen', image:'resimages/rip/dough.webp', copy:'Prepare and cook the dishes our guests come back for, from chaat to the tandoor.', match:/kitchen|culinary|chef|cook|prep/i },
      { id:'dining', title:'Dining room', image:'resimages/rip/dining-booths.webp', copy:'Welcome guests and take care of the details that make a meal feel personal.', match:/front.of.house|dining|guest|server|service|host|bartend/i },
      { id:'events', title:'Banquets & events', image:'resimages/rip/hall-gold.webp', copy:'Help set the room and serve guests at weddings, parties, and family celebrations.', match:/banquet|cater|event/i }
    ];
    const teamFor = job => teams.find(team => team.id === job.team)
      || teams.find(team => team.match.test(job.department || ''))
      || teams.find(team => team.match.test(job.title));
    function publicHiringUrl(value) {
      if (typeof value !== 'string' || !value.trim()) return '';
      try {
        const url = new URL(value, location.href);
        return ['https:', 'http:', 'mailto:'].includes(url.protocol) ? url.href : '';
      } catch { return ''; }
    }
    const portalFor = branch => publicHiringUrl(branch?.careersUrl || (branches.length === 1 ? data.careers : ''));
    const departments = [...new Set(jobs.map(job => job.department).filter(Boolean))].sort();
    const types = [...new Set(jobs.map(job => job.type).filter(Boolean))].sort();
    const showAll = branches.length !== 1 || jobs.some(job => !job.branchId);
    const geography = new Map();
    branches.forEach(branch => {
      const region = [branch.state, branch.country].filter(Boolean).join(', ') || 'Locations';
      if (!geography.has(region)) geography.set(region, []);
      geography.get(region).push(branch);
    });
    const city = branch => [branch.city, branch.state].filter(Boolean).join(', ');
    const locationOptions = (showAll ? '<option value="">All locations</option>' : '') + [...geography].map(([region, places]) =>
      `<optgroup label="${e(region)}">${places.map(branch => `<option value="${e(branch.id)}">${e([branch.name, city(branch)].filter(Boolean).join(' · '))}</option>`).join('')}</optgroup>`
    ).join('');

    main.classList.add('careers-page');
    main.innerHTML = `<section class="careers-hero" aria-labelledby="careersTitle">
      <div class="careers-hero-copy">
        <p class="rp-kicker">Careers at ${e(data.name)}</p>
        <h1 id="careersTitle">Hospitality starts <em>with you.</em></h1>
        <p>Find restaurant, kitchen, and banquet opportunities at a location that works for you.</p>
        <a class="rp-btn rp-primary careers-hero-action" href="#career-openings">Find open roles <span aria-hidden="true">↓</span></a>
      </div>
      <figure class="careers-hero-photo">
        <img src="resimages/rip/tables-mural.webp" alt="Set dining tables beneath the mural at Royal India Palace" fetchpriority="high" width="800" height="800">
        <figcaption>Richmond Hill, Queens</figcaption>
      </figure>
    </section>
    <section class="careers-openings" id="career-openings" aria-labelledby="careerSearchTitle">
      <h2 class="rp-sr-only" id="careerSearchTitle" tabindex="-1">Search open roles</h2>
      <form class="careers-search" id="careerSearch" role="search" aria-labelledby="careerSearchTitle">
        <label>Keyword<input type="search" id="jobKeyword" placeholder="Job title, team, or skill"></label>
        <label>Restaurant location<select id="jobLocation"${branches.length ? '' : ' disabled'}>${locationOptions}</select></label>
        <button type="submit" class="rp-btn rp-primary">Search jobs <span aria-hidden="true">→</span></button>
      </form>
      <div class="careers-layout">
        ${branches.length ? `<aside class="careers-locations" aria-labelledby="careerLocationsTitle">
          <h2 id="careerLocationsTitle">Restaurant locations</h2>
          <div id="careerLocations" class="careers-location-list">
            ${showAll ? '<button type="button" data-job-location=""><strong>All locations</strong></button>' : ''}
            ${branches.map(branch => `<button type="button" data-job-location="${e(branch.id)}"><strong>${e(branch.name)}</strong><span>${e(R.address(branch))}</span></button>`).join('')}
          </div>
        </aside>` : ''}
        <div class="careers-results">
          <div class="careers-results-head">
            <div><h2 id="jobResultsTitle" tabindex="-1">Open roles</h2><p id="jobSummary" role="status"></p></div>
            <button type="button" class="careers-reset" id="jobClear" hidden>Clear filters</button>
          </div>
          <div class="careers-filters">
            <label${departments.length ? '' : ' hidden'}>Department<select id="jobDepartment"><option value="">All departments</option>${options(departments)}</select></label>
            <label${types.length ? '' : ' hidden'}>Employment type<select id="jobType"><option value="">All employment types</option>${options(types)}</select></label>
            <p id="jobTeam" hidden></p>
          </div>
          <div id="jobResults"></div>
        </div>
      </div>
    </section>
    <section class="careers-teams" aria-labelledby="careerTeamsTitle">
      <h2 id="careerTeamsTitle">Explore our teams</h2>
      <div class="careers-team-grid">${teams.map(team => `<article class="careers-team">
        ${image(team.image)}<div><h3>${e(team.title)}</h3><p>${e(team.copy)}</p>
        <button type="button" class="careers-text-action" data-job-team="${team.id}">Explore ${e(team.title.toLowerCase())} roles <span aria-hidden="true">→</span></button></div>
      </article>`).join('')}</div>
    </section>
    <section class="careers-faq" aria-labelledby="careerFaqTitle">
      <h2 id="careerFaqTitle">Before you apply</h2>
      <div>
        <details><summary>How do I apply for a role?</summary><p>Choose an opening and follow its application link. If a restaurant uses a hiring site, use that location’s link to see its current listings.</p></details>
        <details><summary>Can I search more than one location?</summary><p>Use All locations, when available, to browse openings across restaurants, or choose a specific location to narrow your search.</p></details>
      </div>
    </section>`;

    const find = selector => main.querySelector(selector);
    const form = find('#careerSearch');
    const keyword = find('#jobKeyword');
    const locationField = find('#jobLocation');
    const department = find('#jobDepartment');
    const type = find('#jobType');
    const selectedTeam = find('#jobTeam');
    const summary = find('#jobSummary');
    const results = find('#jobResults');
    const resultsTitle = find('#jobResultsTitle');
    const clear = find('#jobClear');
    keyword.value = query.get('q') || '';
    if (branchesById.has(query.get('branch'))) locationField.value = query.get('branch');
    if (departments.includes(query.get('department'))) department.value = query.get('department');
    if (types.includes(query.get('type'))) type.value = query.get('type');
    let team = teams.find(entry => entry.id === query.get('team'));

    function show() {
      const branch = branchesById.get(locationField.value);
      const words = keyword.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const matching = jobs.filter(job => {
        const place = branchesById.get(job.branchId);
        const haystack = [job.title, job.department, job.description, job.type, place?.name, place?.city, place?.state, place?.postalCode].join(' ').toLowerCase();
        return (!branch || !job.branchId || job.branchId === branch.id) && (!team || teamFor(job) === team)
          && (!department.value || job.department === department.value) && (!type.value || job.type === type.value)
          && words.every(word => haystack.includes(word));
      });
      const filtered = Boolean(words.length || team || department.value || type.value);
      clear.hidden = !filtered;
      selectedTeam.hidden = !team;
      selectedTeam.textContent = team ? team.title : '';
      resultsTitle.textContent = branch ? 'Open roles in ' + branch.name : 'Open roles';
      main.querySelectorAll('[data-job-location]').forEach(button =>
        button.setAttribute('aria-pressed', String(button.dataset.jobLocation === locationField.value)));
      const portals = (branch ? [branch] : branches).flatMap(place => {
        const url = portalFor(place);
        return url ? [link('Hiring site · ' + place.name, url, true)] : [];
      });
      if (!branch && !portals.length && branches.length > 1 && publicHiringUrl(data.careers)) {
        portals.push(link('View official job listings', publicHiringUrl(data.careers), true));
      }
      summary.textContent = matching.length ? matching.length + (matching.length === 1 ? ' opening' : ' openings')
        : filtered ? 'No openings match these filters' : portals.length ? 'Listings are hosted on the hiring site' : 'No openings listed';
      const cards = matching.map(job => {
        const place = branchesById.get(job.branchId);
        const meta = [job.department, job.type].filter(Boolean);
        const apply = publicHiringUrl(job.url) || portalFor(place);
        return `<article class="careers-role">
          <div><p class="careers-role-location">${e(place ? [place.name, city(place)].filter(Boolean).join(' · ') : 'All locations')}</p>
          <h3>${e(job.title)}</h3>
          ${meta.length ? `<ul class="careers-role-meta">${meta.map(value => `<li>${e(value)}</li>`).join('')}</ul>` : ''}
          ${job.description ? `<p class="careers-role-description">${e(job.description)}</p>` : ''}${job.pay ? `<p class="careers-role-pay">${e(job.pay)}</p>` : ''}</div>
          ${link('Apply', apply, true)}
        </article>`;
      }).join('');
      const emptyState = `<div class="careers-hiring">
        <h3>${portals.length ? (branch ? 'Apply at ' + e(branch.name) : 'Find current listings') : 'Check back for new openings'}</h3>
        <p>${portals.length ? 'Visit the official hiring site to see current listings and apply.' : 'New postings will appear here when the restaurant lists a role.'}</p>
        ${portals.length ? `<div class="rp-actions">${portals.join('')}</div>` : ''}</div>`;
      results.innerHTML = cards || emptyState;
    }
    function refresh() {
      const url = new URL(location.href);
      const filters = { q:keyword.value.trim(), branch:locationField.value, department:department.value, type:type.value, team:team?.id };
      for (const [key, value] of Object.entries(filters)) {
        if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
      }
      history.replaceState(history.state, '', url);
      show();
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      refresh();
      resultsTitle.focus();
    });
    [locationField, department, type].forEach(field => field.addEventListener('change', refresh));
    keyword.addEventListener('search', refresh);
    clear.addEventListener('click', () => {
      keyword.value = department.value = type.value = '';
      team = undefined;
      refresh();
      keyword.focus();
    });
    main.addEventListener('click', event => {
      const locationButton = event.target.closest('[data-job-location]');
      if (locationButton) {
        locationField.value = locationButton.dataset.jobLocation;
        refresh();
      }
      const teamButton = event.target.closest('[data-job-team]');
      if (teamButton) {
        team = teams.find(entry => entry.id === teamButton.dataset.jobTeam);
        keyword.value = department.value = type.value = '';
        refresh();
        find('#career-openings').scrollIntoView();
        resultsTitle.focus({ preventScroll: true });
      }
    });
    show();
  }

  const routes = { locations, menu, bag, catering, banquets, ballroom, decor, reservations, offers, about, contact, help, careers };
  shell();
  const render = Object.hasOwn(routes,current) ? routes[current] : () => { main.innerHTML = heading('Royal India Palace','Page not found') + link('Go to the homepage',home,true); };
  render();
  if (isMenu) {
    let branch = R.branch;
    document.addEventListener('restaurant:branch', () => {
      if (branch === R.branch) return;
      branch = R.branch;
      menu({ showRequestedDish: false });
    });
  }
  document.title = (main.querySelector('h1')?.textContent || 'Visit') + ' | ' + data.name;
  document.addEventListener('restaurant:bag', () => {
    const count = header.querySelector('[data-page-bag-count]');
    if (count) count.textContent = R.quantity();
    if (current === 'bag') bag();
  });
})();
