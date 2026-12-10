// Small enhancements for the HTML title pages and reader. Search and library
// load the larger interactive catalogue only on routes that need it.
(() => {
  const view = document.body.dataset.view;
  if (view === 'utility') return;
  if (view === 'home' && location.hash && location.hash !== '#home') {
    location.replace(new URL('app/' + location.hash, document.baseURI));
    return;
  }

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem('inkrelay.' + key)) ?? fallback; }
    catch { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem('inkrelay.' + key, JSON.stringify(value)); }
    catch { document.querySelector('#notice').textContent = 'Browser storage is unavailable'; }
  }
  function bookmarks(root) {
    for (const button of root.querySelectorAll('[data-bookmark]')) {
      const id = Number(button.dataset.bookmark);
      function sync() {
        const active = read('library', []).includes(id);
        button.textContent = active ? 'Saved to library' : 'Add to library';
        button.setAttribute('aria-pressed', String(active));
      }
      sync();
      button.hidden = false;
      button.onclick = () => {
        const ids = read('library', []);
        write('library', ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id]);
        sync();
      };
    }
  }
  bookmarks(document);
  if (view === 'home') {
    const featured = document.querySelector('#featured');
    function prepareSlide() {
      featured.querySelector('.switch').hidden = false;
      const reader = featured.querySelector('[data-home-read]');
      const id = reader.dataset.homeRead;
      const last = read('progress', {})[id];
      if (last?.panel > 0) {
        const chapters = JSON.parse(reader.dataset.chapters);
        const path = chapters[last.episode];
        if (path || !Object.keys(chapters).length) {
          reader.href = path ? path + '#page-' + last.panel : 'app/#read/' + id + '/' + last.panel;
          reader.textContent = 'Continue reading';
        }
      }
    }
    prepareSlide();
    featured.addEventListener('click', event => {
      const button = event.target.closest('[data-slide]');
      if (!button) return;
      featured.replaceChildren(document.querySelector('#slide-' + button.dataset.slide).content.cloneNode(true));
      bookmarks(featured);
      prepareSlide();
      featured.querySelector('[data-slide="' + button.dataset.slide + '"]').focus();
    });
  }
  const resume = document.querySelector('[data-resume]');
  if (resume) {
    const previous = read('progress', {})[resume.dataset.resume];
    if (previous && Number.isInteger(previous.episode) && previous.panel > 0) {
      const row = document.querySelector('[data-episode="' + previous.episode + '"]');
      if (row) {
        resume.href = row.href + '#page-' + previous.panel;
        resume.textContent = 'Resume reading';
      }
    }
  }
  window.addEventListener('keydown', event => {
    if (event.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) {
      event.preventDefault();
      document.querySelector('#q').focus();
    }
  });
  if (view !== 'reader') return;
  const chapter = JSON.parse(document.querySelector('#reader-data').textContent);
  const jump = document.querySelector('#reader-jump');
  const img = document.querySelector('#comic-image');
  const href = n => chapter.path + (n === 1 ? '' : '#page-' + n);
  function show() {
    const match = /^#page-(\d+)$/.exec(location.hash);
    const page = Math.max(1, Math.min(match ? Number(match[1]) : 1, chapter.pages.length));
    img.src = chapter.pages[page - 1];
    img.alt = chapter.label + ', page ' + page;
    jump.value = page;
    document.querySelectorAll('[data-position]').forEach(el => { el.textContent = page + ' / ' + chapter.pages.length; });
    document.querySelectorAll('[data-prev]').forEach(el => {
      el.href = page > 1 ? href(page - 1) : chapter.contents;
      el.textContent = page > 1 ? 'Previous page' : 'Contents';
    });
    document.querySelectorAll('[data-next]').forEach(el => {
      el.href = page < chapter.pages.length ? href(page + 1) : chapter.next;
      el.textContent = page < chapter.pages.length ? 'Next page' : chapter.end;
    });
    const progress = read('progress', {});
    progress[chapter.id] = {episode:chapter.episode, panel:page, at:Date.now()};
    write('progress', progress);
  }
  jump.parentElement.hidden = false;
  jump.onchange = () => { location.href = new URL(href(Number(jump.value)), document.baseURI); };
  window.addEventListener('hashchange', () => { show(); window.scrollTo(0,0); });
  show();
})();
