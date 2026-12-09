const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[char]));
const hosted = new Map();
const partners = new Map();

function extendCatalogue(series) {
  for (const work of hostedWorks) {
    hosted.set(series.length, work);
    series.push([escapeHtml(work.title), work.genre, 'Read here', null, work.summary]);
  }
  for (const [name, genre, publisher, url, status, days, mature] of externalDirectory) {
    partners.set(series.length, {name, genre, publisher, url, status, days, mature});
    series.push([escapeHtml(name), escapeHtml(genre), publisher]);
  }
}
function hostedCard(id) {
  const w = hosted.get(id);
  return `<a class="book" href="#series/${id}"><div class="cover"><img loading="lazy" src="${w.cover}" alt=""><strong>${escapeHtml(w.title)}</strong></div><h3>${escapeHtml(w.title)}</h3><span class="bookgenre">Read here · ${escapeHtml(w.kind)}</span></a>`;
}
function externalCard(id) {
  const item = partners.get(id);
  return `<a class="directory-card" href="#series/${id}"><small>${escapeHtml(item.publisher)} · ${escapeHtml(item.genre)}</small><h3>${escapeHtml(item.name)}</h3><span>${item.status?'Completed · ':''}Publisher reader</span></a>`;
}
function externalDetail(id) {
  const item = partners.get(id);
  const schedule = !item.status && item.days?.length ? ' · '+item.days.join(', ') : '';
  const audience = item.mature ? ' · Mature content' : '';
  return `<a class="back" href="#discover">Discover / Series</a><section class="section"><div class="eyebrow">${escapeHtml(item.publisher)} · Official listing</div><h1 class="pagehead">${escapeHtml(item.name)}</h1><p>${escapeHtml(item.genre)}${item.status?' · Completed':''}${schedule}${audience}</p><div class="actions"><a class="btn primary" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Read on ${escapeHtml(item.publisher)}</a>${bookmark(id)}</div><p class="reader-note">Chapters and access options are listed by the publisher.</p></section>`;
}
function hostedDetail(id) {
  const work = hosted.get(id);
  const savedPage = progress[id];
  const episode = work.episodes.find(e=>e.number===savedPage?.episode) || work.episodes[0];
  const byline = escapeHtml(work.author);
  const rows = work.episodes.map(e=>({number:e.number,html:`<a class="entry" href="#comic/${id}/${e.number}/1"><b>${escapeHtml(e.title)}</b><span>${e.pages.length} pages · Read here</span></a>`}));
  for(const n of (work.publisherVolumes||[])){
    rows.push({number:n,html:`<a class="entry" href="https://densho810.com/free/dl/enbj${String(n).padStart(3,'0')}.zip" target="_blank" rel="noopener"><b>Volume ${n}</b><span>Official download · Densho Bato</span></a>`});
  }
  rows.sort((a,b)=>a.number-b.number);
  return `<a class="back" href="#discover/Read%20here">Discover / Read here</a><section class="detail"><img src="${work.cover}" alt=""><div><div class="eyebrow">Read on InkRelay · English</div><h1 class="pagehead">${escapeHtml(work.title)}</h1><b>${byline}</b><p>${escapeHtml(work.summary)}</p><div class="actions"><a class="btn primary" href="#comic/${id}/${episode.number}/${savedPage?.panel||1}">${savedPage?'Resume reading':'Start reading'}</a>${bookmark(id)}</div></div></section><h2>${escapeHtml(work.contents)}</h2>${rows.map(r=>r.html).join('')}`;
}
function comicReader(id, episodeNumber, requestedPage) {
  const work = hosted.get(id);
  const episode = work.episodes.find(e=>e.number===episodeNumber);
  if(!episode)return hostedDetail(id);
  const count = episode.pages.length;
  const page = Math.max(1,Math.min(requestedPage||1,count));
  progress[id]={episode:episode.number,panel:page,at:Date.now()};
  persist('progress',progress);
  const base = '#comic/'+id+'/'+episode.number+'/';
  const next = work.episodes.find(e=>e.number===episode.number+1);
  const previousLink = page>1 ? base+(page-1) : '#series/'+id;
  const nextLink = page<count ? base+(page+1) : next ? '#comic/'+id+'/'+next.number+'/1' : '#series/'+id;
  const controls = `<div class="page-controls"><a class="btn" href="${previousLink}">${page>1?'Previous page':'Contents'}</a><span>${page} / ${count}</span><a class="btn primary" href="${nextLink}">${page<count?'Next page':next?'Continue reading':'Back to contents'}</a></div>`;
  const jump = `<label class="jump">Jump to page <select id="jump-page">${episode.pages.map((_,idx)=>`<option value="${base}${idx+1}" ${idx+1===page?'selected':''}>${idx+1}</option>`).join('')}</select></label>`;
  const source=episode.source || work.source;
  const terms = work.sato ? '<a href="https://densho810.com/free/">Sato Manga Works terms of use</a>' : '<a href="https://creativecommons.org/licenses/by/4.0/">Creative Commons Attribution 4.0</a>';
  return `<article class="full-reader"><a class="back" href="#series/${id}">${escapeHtml(work.title)} / Contents</a><h1>${escapeHtml(episode.title)}</h1><p class="byline">${escapeHtml(work.title)} · ${escapeHtml(work.author)}</p>${controls}<img class="comic-page" src="${episode.pages[page-1]}" alt="${escapeHtml(episode.title)}, page ${page}">${controls}${jump}<details class="rights"><summary>Credits and licence</summary><p>${escapeHtml(episode.credits||work.author)}</p><p>Pages resized and converted to ${work.sato?'AVIF':'WebP'}. <a href="${escapeHtml(source)}">Original source</a> · ${terms}</p></details></article>`;
}
function directoryView(route, parts) {
  const searching = route==='search';
  let term='';try {term=decodeURIComponent(parts[1]||'')} catch {}
  if(searching)input.value=term;
  const filter=genres.includes(term)?term:'All';
  const matches=catalogueOrder.filter(id=>{
    const name = partners.get(id)?.name || hosted.get(id)?.title || series[id][0];
    const values=[name,...series[id].slice(1,3),published[id]?.author||hosted.get(id)?.author||''];
    if(!searching && filter==='Manga' && published[id])return true;
    if(!searching && filter==='Completed')return partners.get(id)?.status==='Completed';
    return searching ? values.join(' ').toLowerCase().includes(term.toLowerCase().trim()) : filter==='All'||series[id].slice(1,3).includes(filter);
  });
  const size=36, pages=Math.max(1,Math.ceil(matches.length/size));
  const current=Math.max(1,Math.min(parseInt(parts[2])||1,pages));
  const base='#'+route+'/'+encodeURIComponent(term)+'/';
  const nav=pages===1?'':`<div class="page-controls">${current>1?`<a class="btn" href="${base}${current-1}">Previous</a>`:''}<span>Page ${current} of ${pages}</span>${current<pages?`<a class="btn" href="${base}${current+1}">Next</a>`:''}</div>`;
  return `<h1 class="pagehead">${searching?'Search results':'Discover manga & webtoons'}</h1>${searching?'':chips(filter)}<p class="shelf-count">${matches.length.toLocaleString()} titles</p>${nav}${matches.length?`<div class="grid directory">${matches.slice((current-1)*size,current*size).map(card).join('')}</div>`:'<div class="empty">No matches. Try another title, creator or genre.</div>'}${nav}`;
}
document.addEventListener('change',e=>{if(e.target.id==='jump-page')location.hash=e.target.value;});
