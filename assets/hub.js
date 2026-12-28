// BuckMe Extensions: renders the catalog in index.json as a storefront with
// search, category filters, sorting and extension detail pages.
(function () {
  'use strict';

  var state = { catalog: null, category: 'all', query: '', sort: 'recommended' };
  var toastTimer = null;

  var CATEGORY = {
    weather: { label: 'Weather', color: '#2563eb' },
    finance: { label: 'Finance', color: '#059669' },
    tools: { label: 'Tools', color: '#7c3aed' },
    social: { label: 'Social', color: '#ea580c' },
    fun: { label: 'Fun', color: '#db2777' },
    ai: { label: 'AI', color: '#0891b2' },
    media: { label: 'Media', color: '#dc2626' },
    community: { label: 'Community', color: '#b45309' },
    utilities: { label: 'Utilities', color: '#4f46e5' },
    productivity: { label: 'Productivity', color: '#4f46e5' },
    other: { label: 'Other', color: '#52525b' }
  };

  var NEWGEN = { color: '#e11d48' };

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

  function catMeta(c) {
    var m = CATEGORY[c];
    if (m) return m;
    var label = String(c || 'other');
    label = label.charAt(0).toUpperCase() + label.slice(1);
    return { label: label, color: '#52525b' };
  }

  function catLabel(c) { return catMeta(c).label; }

  function colorFor(e) {
    if (e.id === 'com.example.video_providers') return NEWGEN.color;
    return catMeta(e.category).color;
  }

  function appIcon(e, cls) {
    return '<div class="app-icon' + (cls ? ' ' + cls : '') + '" style="background:' +
      colorFor(e) + '" aria-hidden="true">' + esc(initials(e.name)) + '</div>';
  }

  function rating(e) {
    var value = Math.max(0, Math.min(5, Number(e.rating) || 0));
    if (!value) return '<span class="rating">Unrated</span>';
    var text = Number.isInteger(value) ? String(value) : value.toFixed(1);
    return '<span class="rating" aria-label="' + text + ' out of 5">' +
      '<span class="star" aria-hidden="true">★</span>' + text + '</span>';
  }

  function installLink(e) {
    return 'buckme://extension?repo=' + encodeURIComponent(e.repo) +
      '&id=' + encodeURIComponent(e.id);
  }

  function releaseUrl(e) {
    return 'https://github.com/' + e.repo + '/releases/tag/' +
      encodeURIComponent(e.tag);
  }

  function byRank(a, b) {
    var oa = a.official ? 1 : 0, ob = b.official ? 1 : 0;
    if (oa !== ob) return ob - oa;
    var ra = Number(a.rating) || 0, rb = Number(b.rating) || 0;
    if (ra !== rb) return rb - ra;
    var ia = Number(a.installs) || 0, ib = Number(b.installs) || 0;
    if (ia !== ib) return ib - ia;
    return String(a.name || '').localeCompare(String(b.name || ''));
  }

  function matches(e, q) {
    if (!q) return true;
    return (e.name + ' ' + e.id + ' ' + e.description + ' ' + e.publisher + ' ' + e.category)
      .toLowerCase().indexOf(q) >= 0;
  }

  function sortList(list) {
    var arr = list.slice();
    if (state.sort === 'rating') {
      return arr.sort(function (a, b) {
        return (Number(b.rating) || 0) - (Number(a.rating) || 0) ||
          String(a.name || '').localeCompare(String(b.name || ''));
      });
    }
    if (state.sort === 'name') {
      return arr.sort(function (a, b) {
        return String(a.name || '').localeCompare(String(b.name || ''));
      });
    }
    return arr.sort(byRank);
  }

  function filter() {
    var q = state.query.trim().toLowerCase();
    return sortList((state.catalog.extensions || []).filter(function (e) {
      if (state.category !== 'all' && e.category !== state.category) return false;
      return matches(e, q);
    }));
  }

  function findExtension(id) {
    return (state.catalog.extensions || []).filter(function (e) { return e.id === id; })[0];
  }

  function pickFeatured() {
    var preferred = findExtension('com.example.video_providers');
    if (preferred) return preferred;
    return (state.catalog.extensions || []).slice().sort(byRank)[0];
  }

  // ---------- home ----------

  function featured() {
    var el = $('featured');
    var hidden = !!state.query.trim() || state.category !== 'all';
    var t = pickFeatured();
    el.hidden = hidden || !t;
    if (el.hidden) return;

    var meta = catMeta(t.category);
    el.innerHTML =
      appIcon(t, 'spot-icon') +
      '<div class="spot-copy">' +
        '<p class="kicker">Featured</p>' +
        '<h2 class="spot-title">' + esc(t.name) + '</h2>' +
        '<p class="spot-desc">' + esc(t.description) + '</p>' +
        '<div class="spot-meta">' +
          '<span>' + esc(t.publisher || 'BytArch') + '</span>' +
          '<span class="sep">·</span><span>' + esc(meta.label) + '</span>' +
          '<span class="sep">·</span><span>v' + esc(t.version) + '</span>' +
          '<span class="sep">·</span>' + rating(t) +
        '</div>' +
        '<div class="spot-actions">' +
          '<a class="btn primary" href="' + esc(installLink(t)) + '">Open in BuckMe</a>' +
          '<button class="btn" type="button" data-view="' + esc(t.id) + '">Details</button>' +
        '</div>' +
      '</div>';
  }

  function tabs() {
    var all = state.catalog.extensions || [];
    var q = state.query.trim().toLowerCase();
    var counts = { all: 0 };
    all.forEach(function (e) {
      if (!matches(e, q)) return;
      counts.all += 1;
      counts[e.category] = (counts[e.category] || 0) + 1;
    });

    var seen = {};
    ((state.catalog.categories || []).concat(all.map(function (e) { return e.category; })))
      .forEach(function (c) { if (c) seen[c] = true; });
    var cats = ['all'].concat(Object.keys(seen));

    $('categories').innerHTML = cats.map(function (c) {
      var label = c === 'all' ? 'All' : catLabel(c);
      var active = state.category === c;
      return '<button class="tab' + (active ? ' active' : '') + '" type="button" data-c="' + esc(c) +
        '" aria-pressed="' + active + '">' + esc(label) +
        '<span class="tab-count">' + (counts[c] || 0) + '</span></button>';
    }).join('');
  }

  function cards() {
    var items = filter();
    $('empty').hidden = items.length > 0;
    $('list').innerHTML = items.map(function (e) {
      var meta = catMeta(e.category);
      return '<article class="app" data-id="' + esc(e.id) + '" tabindex="0" role="link" aria-label="' + esc(e.name) + '">' +
        '<div class="app-top">' +
          appIcon(e) +
          '<div class="app-info">' +
            '<div class="app-name">' + esc(e.name) +
              (e.official ? '<span class="official" title="Official publisher" aria-label="Official publisher">✓</span>' : '') +
            '</div>' +
            '<p class="app-pub">' + esc(e.publisher || '') + '</p>' +
          '</div>' +
          '<span class="app-chev" aria-hidden="true">›</span>' +
        '</div>' +
        '<p class="app-desc">' + esc(e.description) + '</p>' +
        '<div class="app-foot">' +
          rating(e) +
          '<span class="sep">·</span><span>' + esc(meta.label) + '</span>' +
          '<span class="ver">v' + esc(e.version) + '</span>' +
        '</div>' +
      '</article>';
    }).join('');
    updateHead(items.length);
  }

  function updateHead(count) {
    var title = 'All extensions';
    if (state.query.trim()) {
      title = 'Results for “' + state.query.trim() + '”';
    } else if (state.category !== 'all') {
      title = catLabel(state.category);
    }
    $('list-title').textContent = title;
    $('list-count').textContent = count ? count + (count === 1 ? ' extension' : ' extensions') : '';
    document.title = title === 'All extensions' ? 'BuckMe Extensions' : title + ' — BuckMe Extensions';
  }

  function render() {
    if (!state.catalog) return;
    featured();
    tabs();
    cards();
  }

  // ---------- detail ----------

  function show(id) {
    var e = findExtension(id);
    if (!e) { home(); return; }
    var meta = catMeta(e.category);
    var link = installLink(e);
    var installs = Number(e.installs) || 0;
    var installsLabel = installs === 0 ? 'Not tracked' : String(installs);

    var related = (state.catalog.extensions || []).filter(function (x) {
      return x.id !== e.id && x.category === e.category;
    }).sort(byRank).slice(0, 4);
    var relatedTitle = 'More in ' + meta.label;
    if (!related.length) {
      related = (state.catalog.extensions || []).filter(function (x) {
        return x.id !== e.id && x.official;
      }).sort(byRank).slice(0, 4);
      relatedTitle = 'More extensions';
    }

    var perms = (e.permissions && e.permissions.length)
      ? '<p class="section-note">This extension asks BuckMe for access to:</p>' +
        '<ul class="perm-list">' + e.permissions.map(function (p) {
          return '<li>' + esc(p) + '</li>';
        }).join('') + '</ul>'
      : '<p class="section-note">This extension does not request any permissions.</p>';

    $('detail-body').innerHTML =
      '<div class="detail-head">' +
        appIcon(e, 'detail-icon') +
        '<div class="detail-title">' +
          '<p class="kicker">' + esc(meta.label) + '</p>' +
          '<h1>' + esc(e.name) + '</h1>' +
          '<p class="detail-pub">by ' + esc(e.publisher || 'Unknown developer') +
            (e.official ? ' <span class="official">✓ Official</span>' : '') +
          '</p>' +
          '<div class="detail-meta">' +
            rating(e) + '<span class="sep">·</span>' +
            '<span>v' + esc(e.version) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="detail-actions">' +
          '<a class="btn primary" href="' + esc(link) + '">Open in BuckMe</a>' +
          '<a class="btn" href="' + esc(releaseUrl(e)) + '" target="_blank" rel="noopener">Release</a>' +
        '</div>' +
      '</div>' +
      '<div class="detail-grid">' +
        '<div class="detail-main">' +
          '<section>' +
            '<h2>About</h2>' +
            '<p class="detail-desc">' + esc(e.description) + '</p>' +
          '</section>' +
          '<section>' +
            '<h2>Permissions</h2>' +
            perms +
          '</section>' +
        '</div>' +
        '<aside class="detail-side">' +
          '<h2>Details</h2>' +
          '<dl class="facts">' +
            '<div class="fact"><dt>Version</dt><dd>' + esc(e.version) + '</dd></div>' +
            '<div class="fact"><dt>Category</dt><dd>' + esc(meta.label) + '</dd></div>' +
            '<div class="fact"><dt>Rating</dt><dd>' + (Number(e.rating) || 0) + ' / 5</dd></div>' +
            '<div class="fact"><dt>Installs</dt><dd>' + esc(installsLabel) + '</dd></div>' +
          '</dl>' +
          '<div class="install-block">' +
            '<h2>Get this extension</h2>' +
            '<div class="link-row">' +
              '<pre class="link">' + esc(link) + '</pre>' +
              '<button class="btn small" type="button" data-copy="' + esc(link) + '">Copy</button>' +
            '</div>' +
            '<p class="section-note">Open this link on your phone to install it in BuckMe.</p>' +
            '<div class="link-actions">' +
              '<a class="btn small" href="' + esc(e.manifestUrl) + '" target="_blank" rel="noopener">Manifest</a>' +
              '<a class="btn small" href="https://github.com/' + esc(e.repo) + '" target="_blank" rel="noopener">Source</a>' +
            '</div>' +
          '</div>' +
          (related.length
            ? '<div class="related">' +
                '<h2>' + esc(relatedTitle) + '</h2>' +
                related.map(function (x) {
                  return '<div class="side-item" data-id="' + esc(x.id) + '">' + appIcon(x) +
                    '<div><div class="side-item-name">' + esc(x.name) + '</div>' +
                    '<div class="side-item-meta">v' + esc(x.version) + ' · ' + esc(catLabel(x.category)) + '</div></div></div>';
                }).join('') +
              '</div>'
            : '') +
        '</aside>' +
      '</div>';

    $('home').hidden = true;
    $('detail').hidden = false;
    window.scrollTo(0, 0);
    document.title = e.name + ' — BuckMe Extensions';
  }

  function home() {
    $('detail').hidden = true;
    $('home').hidden = false;
    $('loaderror').hidden = true;
    updateHead(filter().length);
  }

  function route() {
    var id = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (id && findExtension(id)) show(id);
    else home();
  }

  function navigate(id) {
    if (location.hash === '#' + encodeURIComponent(id)) {
      show(id);
    } else {
      history.pushState({ id: id }, '', '#' + encodeURIComponent(id));
      show(id);
    }
  }

  function goHome() {
    if (location.hash) history.pushState({}, '', location.pathname + location.search);
    home();
  }

  // ---------- helpers ----------

  function toast(message) {
    var el = $('toast');
    el.textContent = message;
    el.hidden = false;
    window.requestAnimationFrame(function () { el.classList.add('show'); });
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove('show');
      window.setTimeout(function () { el.hidden = true; }, 220);
    }, 2200);
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? 'Install link copied' : 'Could not copy, select the link instead');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('Install link copied');
      }, fallback);
    } else {
      fallback();
    }
  }

  // ---------- events ----------

  $('back').addEventListener('click', goHome);
  $('brand').addEventListener('click', function (ev) { ev.preventDefault(); goHome(); });

  $('search').addEventListener('input', function (ev) {
    state.query = ev.target.value;
    $('clear-search').hidden = !state.query;
    if (!$('detail').hidden) goHome();
    render();
  });

  $('clear-search').addEventListener('click', function () {
    state.query = '';
    $('search').value = '';
    $('clear-search').hidden = true;
    $('search').focus();
    if (!$('detail').hidden) goHome();
    render();
  });

  $('sort').addEventListener('change', function (ev) {
    state.sort = ev.target.value;
    render();
  });

  $('reset-filters').addEventListener('click', function () {
    state.category = 'all';
    state.query = '';
    $('search').value = '';
    $('clear-search').hidden = true;
    render();
  });

  $('categories').addEventListener('click', function (ev) {
    var tab = ev.target.closest('.tab');
    if (!tab) return;
    state.category = tab.dataset.c;
    render();
  });

  $('list').addEventListener('click', function (ev) {
    var card = ev.target.closest('.app');
    if (card) navigate(card.dataset.id);
  });

  $('list').addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var card = ev.target.closest('.app');
    if (!card) return;
    ev.preventDefault();
    navigate(card.dataset.id);
  });

  $('featured').addEventListener('click', function (ev) {
    var view = ev.target.closest('[data-view]');
    if (view) navigate(view.dataset.view);
  });

  $('detail-body').addEventListener('click', function (ev) {
    var copy = ev.target.closest('[data-copy]');
    if (copy) { copyText(copy.dataset.copy); return; }
    var side = ev.target.closest('.side-item');
    if (side) navigate(side.dataset.id);
  });

  document.addEventListener('keydown', function (ev) {
    var search = $('search');
    if (ev.key === '/' && document.activeElement !== search &&
        !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
      ev.preventDefault();
      search.focus();
    } else if (ev.key === 'Escape' && document.activeElement === search) {
      if (search.value) {
        search.value = '';
        state.query = '';
        $('clear-search').hidden = true;
        render();
      }
      search.blur();
    }
  });

  window.addEventListener('popstate', route);

  // ---------- boot ----------

  fetch('index.json', { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      state.catalog = data;
      render();
      route();
    })
    .catch(function () {
      $('home').hidden = true;
      $('loaderror').hidden = false;
    });
})();
