// BuckMe extension hub: renders the catalog from index.json (same file the
// app's marketplace reads) and an install link for the app.
(function () {
  'use strict';

  var state = { catalog: null, category: 'all', query: '' };

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initials(name) {
    var parts = String(name || '?').trim().split(/\s+/);
    return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  // The deep link the app understands (see ExtensionRegistry.parseInstallLink).
  function installLink(e) {
    return 'buckme://extension?repo=' + encodeURIComponent(e.repo) +
      '&id=' + encodeURIComponent(e.id);
  }

  function releaseUrl(e) {
    return 'https://github.com/' + e.repo + '/releases/tag/' +
      encodeURIComponent(e.tag);
  }

  function filter() {
    var q = state.query.trim().toLowerCase();
    return (state.catalog.extensions || []).filter(function (e) {
      if (state.category !== 'all' && e.category !== state.category) return false;
      if (!q) return true;
      return (e.name + ' ' + e.id + ' ' + e.description + ' ' + e.publisher)
        .toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return (a.name || '').localeCompare(b.name || ''); });
  }

  function hero() {
    var list = state.catalog.extensions || [];
    var cats = (state.catalog.categories || []).length;
    $('hero').innerHTML =
      '<h1>Extensions for BuckMe</h1>' +
      '<p>Tiny source bundles that add screens and powers to the app: a feed, ' +
      'savings tools, community boards and more. Pick what you need.</p>' +
      '<div class="stats">' +
      '<div><b>' + list.length + '</b>extensions</div>' +
      '<div><b>' + cats + '</b>categories</div>' +
      '<div><b>' + list.filter(function (e) { return e.official; }).length + '</b>official</div>' +
      '</div>';
  }

  function chips() {
    var list = state.catalog.extensions || [];
    // The index lists some categories, but entries may use more (ai,
    // community, utility): show every category that has an extension.
    var seen = {};
    ((state.catalog.categories || []).concat(list.map(function (e) { return e.category; })))
      .forEach(function (c) { if (c) seen[c] = true; });
    var cats = ['all'].concat(Object.keys(seen).sort());
    $('categories').innerHTML = cats.map(function (c) {
      var n = c === 'all' ? list.length : list.filter(function (e) { return e.category === c; }).length;
      return '<button class="chip' + (state.category === c ? ' active' : '') +
        '" data-c="' + esc(c) + '">' + esc(c === 'all' ? 'All' : c) +
        '<small>' + n + '</small></button>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (b) {
      b.addEventListener('click', function () { state.category = b.dataset.c; render(); });
    });
  }

  function cards() {
    var items = filter();
    $('empty').hidden = items.length > 0;
    $('list').innerHTML = items.map(function (e, i) {
      return '<article class="card" data-id="' + esc(e.id) + '">' +
        '<div class="head"><div class="icon">' + esc(initials(e.name)) + '</div>' +
        '<div><h3>' + esc(e.name) + '</h3>' +
        '<div class="meta">' + esc(e.publisher || '') + ' · v' + esc(e.version) + '</div></div></div>' +
        '<p>' + esc(e.description) + '</p>' +
        '<div>' + (e.official ? '<span class="badge official">Official</span> ' : '') +
        '<span class="badge">' + esc(e.category || 'other') + '</span></div>' +
        '</article>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('.card'), function (card) {
      card.addEventListener('click', function () { show(card.dataset.id); });
    });
  }

  function render() {
    if (!state.catalog) return;
    hero();
    chips();
    cards();
  }

  function show(id) {
    var e = (state.catalog.extensions || []).filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    var perms = (e.permissions && e.permissions.length)
      ? e.permissions.map(function (p) { return '<span class="perm">' + esc(p) + '</span>'; }).join('')
      : '<span class="perm">no permissions</span>';
    $('detail-body').innerHTML =
      '<div class="detail-head"><div class="icon">' + esc(initials(e.name)) + '</div>' +
      '<div><h1>' + esc(e.name) + '</h1>' +
      '<div class="meta">' + esc(e.publisher || '') + ' · v' + esc(e.version) +
      ' · ' + esc(e.category || 'other') +
      (e.official ? ' · <span class="badge official">Official</span>' : '') + '</div></div></div>' +
      '<p class="detail-desc">' + esc(e.description) + '</p>' +
      '<h3>Permissions it asks for</h3><div class="perms">' + perms + '</div>' +
      '<div class="actions">' +
      '<a class="btn primary" href="' + esc(installLink(e)) + '">Open in BuckMe</a>' +
      '<a class="btn" href="' + esc(releaseUrl(e)) + '" target="_blank" rel="noopener">Release on GitHub</a>' +
      '<a class="btn" href="' + esc(e.manifestUrl) + '" target="_blank" rel="noopener">Manifest</a>' +
      '</div>' +
      '<h3>Install link</h3><pre class="link">' + esc(installLink(e)) + '</pre>' +
      '<p class="meta">Paste it in a browser on your phone, or scan a QR of it, to open the extension in the app.</p>';
    $('home').hidden = true;
    $('detail').hidden = false;
    window.scrollTo(0, 0);
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  }

  function home() {
    $('detail').hidden = true;
    $('home').hidden = false;
    if (location.hash) history.replaceState(null, '', location.pathname);
  }

  $('back').addEventListener('click', home);
  $('brand').addEventListener('click', function (ev) { ev.preventDefault(); home(); });
  $('search').addEventListener('input', function (ev) { state.query = ev.target.value; render(); });

  fetch('index.json', { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      state.catalog = data;
      render();
      var id = location.hash.replace('#', '');
      if (id) show(id);
    })
    .catch(function () {
      $('loaderror').hidden = false;
      $('hero').innerHTML = '<h1>BuckMe Extensions</h1><p>The catalog could not be loaded.</p>';
    });
})();
