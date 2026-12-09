/* 刘子声 · 个人主页
   1. 中英文切换、深浅色切换（选择保存在 localStorage）
   2. 首屏红笔划线动效
   3. 复制邮箱
   4. 页脚的访问次数与访客人数（Vercount）
   5. 从 GitHub 读取公开仓库，自动补充页面上还没写到的项目 */
(function () {
  'use strict';

  var root = document.documentElement;
  var GITHUB_USER = 'Chielax-dev';
  // 已在页面上单独介绍的仓库，不再重复列出
  var FEATURED = ['fengyue', 'ai-law-radar', 'mail-briefing-assistant', 'mail-assistant', 'personal-portfolio'];

  var TEXT = {
    zh: {
      title: '刘子声 | 法律、产品与数据',
      langLabel: 'Switch to English',
      toLight: '切换到浅色',
      toDark: '切换到深色'
    },
    en: {
      title: 'Zisheng Liu | Law, product and data',
      langLabel: '切换到中文',
      toLight: 'Switch to light mode',
      toDark: 'Switch to dark mode'
    }
  };

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  var langButton = document.getElementById('lang-toggle');
  var themeButton = document.getElementById('theme-toggle');
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function lang() { return root.getAttribute('data-lang') === 'en' ? 'en' : 'zh'; }
  function theme() {
    var t = root.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return darkQuery && darkQuery.matches ? 'dark' : 'light';
  }

  function updateLabels() {
    var t = TEXT[lang()];
    document.title = t.title;
    if (langButton) langButton.setAttribute('aria-label', t.langLabel);
    if (themeButton) {
      var label = theme() === 'dark' ? t.toLight : t.toDark;
      themeButton.setAttribute('aria-label', label);
      themeButton.title = label;
    }
  }

  function setLang(next) {
    root.setAttribute('data-lang', next);
    root.lang = next === 'en' ? 'en' : 'zh-CN';
    store.set('portfolio-lang', next);
    updateLabels();
  }

  function setTheme(next) {
    root.setAttribute('data-theme', next);
    store.set('portfolio-theme', next);
    var meta = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < meta.length; i++) meta[i].setAttribute('content', next === 'dark' ? '#161a22' : '#f7f7f4');
    updateLabels();
  }

  if (langButton) langButton.addEventListener('click', function () { setLang(lang() === 'zh' ? 'en' : 'zh'); });
  if (themeButton) themeButton.addEventListener('click', function () { setTheme(theme() === 'dark' ? 'light' : 'dark'); });
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', updateLabels);
  updateLabels();

  /* ---------- 首屏动效：字体就绪后再画线，保证划线落在正确位置 ---------- */
  function ink() {
    window.requestAnimationFrame(function () { root.classList.add('inked'); });
  }
  if (document.fonts && document.fonts.ready) {
    Promise.race([
      document.fonts.ready,
      new Promise(function (resolve) { setTimeout(resolve, 1200); })
    ]).then(ink);
  } else {
    ink();
  }

  /* ---------- 复制邮箱 ---------- */
  var copyButtons = document.querySelectorAll('[data-copy]');
  Array.prototype.forEach.call(copyButtons, function (button) {
    button.addEventListener('click', function () {
      var value = button.getAttribute('data-copy');
      var done = function () {
        var idle = button.querySelector('.copy-idle');
        var ok = button.querySelector('.copy-done');
        if (idle && ok) {
          idle.hidden = true; ok.hidden = false;
          setTimeout(function () { idle.hidden = false; ok.hidden = true; }, 1800);
        }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, function () { fallbackCopy(value); done(); });
      } else {
        fallbackCopy(value); done();
      }
    });
  });

  function fallbackCopy(value) {
    var area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(area);
  }

  /* ---------- 访问统计（Vercount） ---------- */
  (function () {
    var box = document.getElementById('visits');
    var pv = document.getElementById('vercount_value_site_pv');
    var uv = document.getElementById('vercount_value_site_uv');
    if (!box || !pv || !uv || !window.MutationObserver) return;

    function toNumber(el) {
      var n = parseInt(String(el.textContent || '').replace(/[^0-9]/g, ''), 10);
      return isNaN(n) ? null : n;
    }
    function render() {
      var p = toNumber(pv), u = toNumber(uv);
      if (p === null || u === null || p === 0) return false;
      var fmt = function (n) { return n.toLocaleString('en-US'); };
      Array.prototype.forEach.call(box.querySelectorAll('[data-count]'), function (el) {
        el.textContent = fmt(el.getAttribute('data-count') === 'pv' ? p : u);
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-plural]'), function (el) {
        var n = el.getAttribute('data-plural') === 'pv' ? p : u;
        el.textContent = el.getAttribute(n === 1 ? 'data-one' : 'data-many');
      });
      box.hidden = false;
      return true;
    }
    var watcher = new MutationObserver(function () { if (render()) watcher.disconnect(); });
    watcher.observe(pv, { childList: true, characterData: true, subtree: true });
    watcher.observe(uv, { childList: true, characterData: true, subtree: true });
    // 统计服务 10 秒内没有返回就放弃，这一行继续保持隐藏
    setTimeout(function () { watcher.disconnect(); }, 10000);
  })();

  /* ---------- GitHub：补充新的公开仓库 ---------- */
  var CACHE_KEY = 'portfolio-github-repos';
  var CACHE_MS = 60 * 60 * 1000;

  function renderMoreRepos(repos) {
    var wrap = document.getElementById('more-repos');
    var list = document.getElementById('more-repos-list');
    if (!wrap || !list) return;
    var extra = repos.filter(function (r) {
      return r && r.name && FEATURED.indexOf(r.name) === -1 && !r.fork && !r.archived && !r.private;
    });
    if (!extra.length) return;
    list.textContent = '';
    extra.forEach(function (repo) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = repo.html_url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = repo.name;
      li.appendChild(a);
      if (repo.description) {
        var p = document.createElement('p');
        p.textContent = repo.description;
        li.appendChild(p);
      }
      list.appendChild(li);
    });
    wrap.hidden = false;
  }

  function loadRepos() {
    try {
      var cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (cached && Date.now() - cached.time < CACHE_MS) { renderMoreRepos(cached.repos); return; }
    } catch (e) {}
    if (!window.fetch) return;
    fetch('https://api.github.com/users/' + GITHUB_USER + '/repos?per_page=100&sort=updated&type=owner', {
      headers: { Accept: 'application/vnd.github+json' }
    })
      .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(function (data) {
        if (!Array.isArray(data)) return;
        var repos = data.map(function (r) {
          return { name: r.name, description: r.description, html_url: r.html_url, fork: r.fork, archived: r.archived, private: r.private };
        });
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), repos: repos })); } catch (e) {}
        renderMoreRepos(repos);
      })
      .catch(function () { /* 读取失败时保留页面上已写好的项目，不提示错误 */ });
  }
  loadRepos();
})();
