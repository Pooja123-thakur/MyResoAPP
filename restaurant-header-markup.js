/* The homepage header and its dialogs are also used on service pages. */
window.mountRestaurantHeader = (header, { servicePage = '', home = '#top' } = {}) => {
  header.innerHTML = `
  <p class="platform-announcement" id="branchAnnouncement" hidden></p>
  <div class="utility-bar">
    <div class="utility-inner">
      <div class="utility-branch">
        <button type="button" class="hdr-loc" id="locationNav" aria-haspopup="dialog" aria-controls="locationPanel" aria-expanded="false"><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg><span class="utility-location">Find us</span><svg class="ico utility-chevron" aria-hidden="true" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5"/></svg></button>
        <span class="rp-status" id="utilityBranchStatus"><strong>Hours unavailable</strong><span></span></span>
      </div>
      <nav class="utility-actions" aria-label="Ordering and header layout">
        <button type="button" class="hdr-order" id="orderOnline" aria-haspopup="dialog" aria-controls="orderDialog"><svg class="ico" aria-hidden="true"><use href="#i-bag"/></svg>Order Online</button>
        <details class="hdr-layout-picker">
          <summary aria-label="Choose header design" title="Choose header design"><svg class="ico" aria-hidden="true"><use href="#i-header-layout"/></svg><span>Layout</span></summary>
          <div class="hdr-layout-options" role="group" aria-label="Header design">
            <button type="button" data-header-choice="classic"><span class="hdr-layout-thumbnail" aria-hidden="true"><i></i><i></i></span><span>Classic centered</span></button>
            <button type="button" data-header-choice="inline"><span class="hdr-layout-thumbnail" aria-hidden="true"><i></i><i></i></span><span>Left-aligned</span></button>
          </div>
        </details>
      </nav>
    </div>
  </div>
  <div class="hdr-in">
    <button class="burger" id="menuBtn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="drawer"><span class="burger-icon" aria-hidden="true"></span><span class="burger-label">Menu</span><svg class="ico hdr-inline-icon" aria-hidden="true" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5"/></svg></button>
    <a class="logo" href="${home}" aria-label="Royal India Palace home"><img class="brand-mark header-mark" src="resimages/rip/logo.webp" width="1400" height="1008" alt=""></a>
    <div class="hdr-r">
      <details class="hdr-account" id="customerAccount">
        <summary class="hdr-signin"><svg class="ico" aria-hidden="true"><use href="#i-user"/></svg><span class="signin-label" id="customerAccountLabel">Sign In / Join</span></summary>
        <div class="account-menu" id="customerAccountMenu"></div>
      </details>
      <button class="bag" type="button" data-bag-link aria-label="Review your bag"><svg class="ico" aria-hidden="true"><use href="#i-bag"/></svg><span class="bag-label">Bag</span><i id="bagCount">0</i></button>
    </div>
  </div>
  <nav class="platform-nav" aria-label="Explore the restaurant">
    ${servicePage
      ? `<a href="${home}#menu-book">Explore Menu</a>`
      : '<button type="button" data-open-menu aria-haspopup="dialog" aria-controls="bookStage" aria-expanded="false">Explore Menu</button>'}
    <a href="${servicePage ? home : ''}#signature" id="signatureNav" data-rpx-pass>Signatures</a>
    <a href="restaurant.html?view=catering"${servicePage === 'catering' ? ' aria-current="page"' : ''}>Catering</a>
    <a href="restaurant.html?view=offers" class="hdr-offers"${servicePage ? '' : ' data-home-offers'}><svg class="ico hdr-inline-icon" aria-hidden="true"><use href="#i-header-bell"/></svg><span>Events &amp; offers</span></a>
    <a class="hdr-reserve" href="restaurant.html?view=reservations">Reserve a table</a>
  </nav>
  <div class="hdr-linear">
    <div class="hdr-linear-start"></div>
    <div class="hdr-linear-actions"></div>
  </div>`;
  header.insertAdjacentHTML('afterend', `
<dialog class="loc-panel" id="locationPanel" aria-labelledby="locationTitle">
  <div class="loc-shell">
    <header class="loc-dialog-head">
      <div><h2 id="locationTitle">Our locations</h2><p class="loc-lead">Find a Royal India Palace near you</p></div>
      <form method="dialog"><button class="loc-close" type="submit" aria-label="Close locations" autofocus><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button></form>
    </header>
    <div class="loc-content" id="locationContent">
      <div class="loc-chooser">
        <ul class="loc-list" id="locationList" aria-label="Choose a branch to preview"></ul>
        <a class="loc-all" href="restaurant.html?view=locations">View all locations <svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg></a>
      </div>
      <div class="loc-preview" id="locationPreview" role="region" aria-label="Branch details" tabindex="-1"></div>
    </div>
  </div>
</dialog>
<dialog class="rp-dialog order-dialog" id="orderDialog" aria-labelledby="orderTitle" aria-describedby="orderDescription">
  <div class="order-dialog-inner">
    <button type="button" class="order-close" data-close-order aria-label="Close ordering" autofocus><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button>
    <h2 id="orderTitle">How would you like to order?</h2>
    <p id="orderDescription">Choose your preferred ordering method.</p>
    <form id="orderForm">
      <fieldset class="order-methods"><legend class="sr-only">Ordering method</legend><div id="orderMethods"></div></fieldset>
      <div id="orderDetails"></div>
      <p id="orderNotice" class="order-note" aria-live="polite"></p>
      <button class="rp-btn rp-primary order-continue" id="orderContinue" type="submit" disabled>Continue</button>
    </form>
  </div>
</dialog>
<dialog class="rp-dialog order-dialog" id="trackingDialog" aria-labelledby="trackingTitle">
  <div class="order-dialog-inner">
    <button type="button" class="order-close" data-close-order aria-label="Close account information" autofocus><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button>
    <h2 id="trackingTitle">Track Order</h2>
    <p id="trackingDescription"></p>
    <div class="rp-actions" id="trackingActions"></div>
  </div>
</dialog>${servicePage ? `
<dialog class="loc-panel site-menu-dialog" id="drawer" aria-labelledby="siteMenuTitle">
  <header class="loc-dialog-head">
    <h2 id="siteMenuTitle">Menu</h2>
    <form method="dialog"><button class="loc-close" type="submit" aria-label="Close menu" autofocus><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button></form>
  </header>
  <nav class="loc-content" aria-label="Main navigation">
    <a href="${home}#menu-book">Explore Menu</a>
    <a href="${home}#signature">Signatures</a>
    <a href="restaurant.html?view=catering"${servicePage === 'catering' ? ' aria-current="page"' : ''}>Catering</a>
    <a href="restaurant.html?view=banquets"${servicePage === 'banquets' ? ' aria-current="page"' : ''}>Banquets &amp; Events</a>
    <a href="restaurant.html?view=ballroom"${servicePage === 'ballroom' ? ' aria-current="page"' : ''}>Ballroom Packages</a>
    <a href="restaurant.html?view=decor"${servicePage === 'decor' ? ' aria-current="page"' : ''}>Décor Packages</a>
    <a href="restaurant.html?view=offers">Events &amp; offers</a>
    <a href="restaurant.html?view=reservations">Reserve a table</a>
    <a href="restaurant.html?view=locations">Find a location</a>
    <a href="restaurant.html?view=contact">Contact us</a>
    <button class="rp-btn" id="serviceTheme" type="button">Theme</button>
  </nav>
</dialog>` : ''}`);
  header.insertAdjacentHTML('beforebegin', `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="wordmark-contrast" color-interpolation-filters="sRGB">
    <feComponentTransfer>
      <feFuncR type="linear" slope="1.38" intercept="-.28"/>
      <feFuncG type="linear" slope="1.38" intercept="-.28"/>
      <feFuncB type="linear" slope="1.38" intercept="-.28"/>
    </feComponentTransfer>
  </filter>
  <filter id="brand-ink" color-interpolation-filters="sRGB">
    <feColorMatrix type="luminanceToAlpha" result="logo-alpha"/>
    <feFlood style="flood-color:var(--logo-gold)"/>
    <feComposite in2="logo-alpha" operator="in"/>
  </filter>
  <symbol id="i-bag" viewBox="0 0 24 24"><path d="M5.2 8.5h13.6l-1 11.5H6.2z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/></symbol>
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.2A7 7 0 1 0 5 9.8C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.2"/></symbol>
  <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></symbol>
  <symbol id="i-phone" viewBox="0 0 24 24"><path d="M8.2 4.8h2.4l1.2 3-1.6 1a12 12 0 0 0 5 5l1-1.6 3 1.2v2.4A1.8 1.8 0 0 1 17.4 18 14 14 0 0 1 6 6.6a1.8 1.8 0 0 1 2.2-1.8z"/></symbol>
  <symbol id="i-email" viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m4 7 8 6 8-6"/></symbol>
  <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="3.5"/><path d="M5 20v-1.5a5.5 5.5 0 0 1 5.5-5.5h3a5.5 5.5 0 0 1 5.5 5.5V20"/></symbol>
  <symbol id="i-delivery" viewBox="0 0 24 24"><circle cx="5.5" cy="17.5" r="2.5"/><circle cx="19" cy="17.5" r="2.5"/><path d="M8 17.5h5.5l3-6-1.5-6h3M16.5 11.5h2l2 3.5M3 15l2-4h5l1 6.5M3.5 7H9v4H3.5z"/></symbol>
  <symbol id="i-header-layout" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-12 0v9"/></symbol>
  <symbol id="i-header-bell" viewBox="0 0 24 24"><path d="M9.5 19a2.6 2.6 0 0 0 5 0M5 16h14l-1.5-2.5V10a5.5 5.5 0 0 0-11 0v3.5z"/></symbol>
</svg>`);

  const storageKey = 'royal-india-header-layout';
  const picker = header.querySelector('.hdr-layout-picker');
  const trigger = picker.querySelector('summary');
  const buttons = [...picker.querySelectorAll('[data-header-choice]')];
  const start = header.querySelector('.hdr-linear-start');
  const actions = header.querySelector('.hdr-linear-actions');
  const positions = [
    ['.logo', start], ['#menuBtn', start], ['.utility-branch', actions],
    ['#customerAccount', actions], ['.hdr-offers', actions],
    ['#orderOnline', actions], ['.bag', actions], ['.hdr-layout-picker', actions]
  ].map(([selector, target]) => {
    const element = header.querySelector(selector);
    const original = document.createComment(selector);
    element.before(original);
    return { element, original, target };
  });
  function setLayout(value) {
    const layout = value === 'inline' ? 'inline' : 'classic';
    if (header.dataset.layout === layout) return;
    for (const { element, original, target } of positions) {
      if (layout === 'inline') target.append(element);
      else original.after(element);
    }
    header.dataset.layout = layout;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.headerChoice === layout)));
  }
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { /* The layout can still change for this page. */ }
  setLayout(saved);
  picker.addEventListener('click', event => {
    const button = event.target.closest('[data-header-choice]');
    if (!button) return;
    picker.open = false;
    setLayout(button.dataset.headerChoice);
    try { localStorage.setItem(storageKey, button.dataset.headerChoice); } catch { /* Keep the current selection in this page. */ }
    trigger.focus({ preventScroll: true });
  });
  picker.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !picker.open) return;
    event.stopPropagation();
    picker.open = false;
    trigger.focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  });
};
