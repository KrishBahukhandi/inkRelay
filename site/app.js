const series = [...featuredData.originals, ...featuredData.popular];
const published = featuredData.published;
extendCatalogue(series);
const catalogueOrder = [...hosted.keys(),6,7,0,1,2,3,4,5,...partners.keys()];

function publishedCover(i) {
  return `<div class="published-cover cover-${i}"><span aria-hidden="true">${title(i)}</span><img src="${published[i].cover}" alt="${title(i)}, volume one" referrerpolicy="no-referrer"></div>`;
}
function popularShelf() {
  const cards = [6, 7].map(i => `<a class="popular-card" href="#series/${i}">
    ${publishedCover(i)}<div><small class="meta">${series[i][1]} · ${series[i][2]}</small>
    <h3>${title(i)}</h3><p>By ${published[i].author}</p><b>Explore series</b></div></a>`);
  return `<section class="section"><div class="rowhead"><h2><i class="slash"></i>Popular manga</h2></div><div class="popular-grid">${cards.join('')}</div></section>`;
}
function publishedDetail(i) {
  const manga = published[i];
  return `<a class="back" href="#discover">Discover / Series</a><section class="detail published-detail">
    ${publishedCover(i)}<div><div class="eyebrow">Shonen Jump · VIZ Media</div><h1 class="pagehead">${title(i)}</h1>
    <p>Story and art by <b>${manga.author}</b></p><div class="tags"><span>${series[i][1]}</span><span>${series[i][2]}</span></div>
    <p>${series[i][4]}</p><div class="actions"><a class="btn primary" href="${manga.first}" target="_blank" rel="noopener noreferrer">Read chapter 1 on VIZ</a>${bookmark(i)}</div></div></section>
    <h2>Chapters</h2><a class="entry" href="${manga.chapters}" target="_blank" rel="noopener noreferrer"><b>Browse the official chapter list</b><span>VIZ Media</span></a><p class="reader-note">Chapters open in the publisher’s reader. Availability varies by region and subscription.</p>`;
}
const app = document.querySelector('#app');
const input = document.querySelector('#q');
const readStore = (key, fallback) => {try{return JSON.parse(localStorage.getItem('inkrelay.'+key)) ?? fallback}catch{return fallback}};
let saved = readStore('library',[]), progress=readStore('progress',{}), feature=0;
let timeout;
function toast(message){clearTimeout(timeout);document.querySelector('#notice').textContent=message;timeout=setTimeout(()=>document.querySelector('#notice').textContent='',2000)}
function persist(key,value){try{localStorage.setItem('inkrelay.'+key,JSON.stringify(value))}catch{toast('Browser storage is unavailable')}}
const icon=type=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+({book:'<path d="M12 5c-3-2-7-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1Zm0 0v14"/>',save:'<path d="M6 3h12v18l-6-4-6 4z"/>',check:'<path d="m4 12 5 5L20 6"/>'}[type])+'</svg>';
function bookmark(i){return '<button class="btn" data-save="'+i+'" aria-pressed="'+saved.includes(i)+'">'+icon(saved.includes(i)?'check':'save')+(saved.includes(i)?'Saved to library':'Add to library')+'</button>'}
const art=i=>'art/cover'+i+'.webp';
const title=i=>series[i][0];
const genres=['All','Completed',...new Set(series.flatMap(s=>s.slice(1,3)))];
function card(i){if(hosted.has(i))return hostedCard(i);if(partners.has(i))return externalCard(i);if(published[i]) return `<a class="book" href="#series/${i}">${publishedCover(i)}<h3>${title(i)}</h3><span class="bookgenre">${series[i][1]} · ${series[i][2]}</span></a>`;return '<a class="book" href="#series/'+i+'"><div class="cover"><img src="'+art(i)+'" alt=""><strong>'+title(i)+'</strong></div><h3>'+title(i)+'</h3><span class="bookgenre">'+series[i][1]+' · '+series[i][2]+'</span></a>'}
function shelf(name,ids,more=''){return '<section class="section"><div class="rowhead"><h2><i class="slash"></i>'+name+'</h2>'+more+'</div><div class="grid">'+ids.map(card).join('')+'</div></section>'}
function chips(current){return '<div class="chips">'+genres.map(g=>'<a class="chip '+(g===current?'on':'')+'" href="#discover/'+encodeURIComponent(g)+'">'+g+'</a>').join('')+'</div>'}
function hero() {
  const features = [8, 9, 0];
  const id = features[feature];
  const work = hosted.get(id);
  const image = work ? work.cover : 'art/hero.webp';
  const savedPage = progress[id];
  const episode = work?.episodes.find(e => e.number === savedPage?.episode) || work?.episodes[0];
  const reader = work ? '#comic/'+id+'/'+episode.number+'/'+(savedPage?.panel||1) : '#read/0/'+(savedPage?.panel||1);
  const headline = id === 8 ? 'Give My Regards to <span>Black Jack</span>' : id === 9 ? 'Pepper<span>&amp;Carrot</span>' : 'Ghost<span>Frequency</span>';
  const dots = features.map((item,n) => '<button class="dot '+(n===feature?'on':'')+'" aria-label="Feature '+title(item)+'" data-feature="'+n+'"></button>').join('');
  return `<section class="hero ${work?'hosted-hero':''}" style="--hero:url(${image})"><div class="herotext"><div class="eyebrow"><b>✦</b> Featured series</div><h1>${headline}</h1><div class="tags"><span>${work?escapeHtml(work.author):series[id][1]}</span><span>Read here</span></div><p>${series[id][4]}</p><div class="actions"><a class="btn primary" href="${reader}">${icon('book')}${savedPage?'Continue reading':'Start reading'}</a>${bookmark(id)}</div></div><div class="switch" aria-label="Featured series">${dots}</div></section>`;
}
function related(){const liked=saved.flatMap(i=>series[i].slice(1,3));return series.map((_,i)=>i).filter(i=>!saved.includes(i)).sort((a,b)=>score(b)-score(a)).slice(0,3);function score(i){return series[i].slice(1,3).filter(g=>liked.includes(g)).length}}
const featuredWebtoons = ['Solo Leveling','Tower of God','Omniscient Reader','True Beauty','The God of High School','The Remarried Empress'].map(name => series.findIndex(item => item[0] === name)).filter(id => id >= 0);
function home(){return hero()+'<div class="directory-strip"><b>'+series.length.toLocaleString()+' titles in the catalogue</b><a href="#discover/Manga">Manga</a><a href="#discover/WEBTOON">WEBTOON</a><a href="#discover">Browse all</a></div>'+shelf('Read on InkRelay',[...hosted.keys()],'<a class="see" href="#discover/Read%20here">Browse full comics</a>')+popularShelf()+shelf('Webtoon picks',featuredWebtoons)+shelf('InkRelay originals',[0,1,2,3,4,5],'<a class="see" href="#discover">View all series</a>')+'<section class="section"><h2>Browse by genre</h2>'+chips('')+'</section>'}
function library(){return '<h1 class="pagehead">My library</h1><p class="meta">Saved on this browser</p>'+ (saved.length?shelf('Saved series',saved):'<div class="empty">Your shelf is ready. Add a series to keep it here. <a class="see" href="#discover">Explore the catalogue</a></div>')+Object.keys(progress).map(Number).sort((a,b)=>progress[b].at-progress[a].at).map(i=>'<a class="entry" href="'+(hosted.has(i)?'#comic/'+i+'/'+progress[i].episode:'#read/'+i)+'/'+progress[i].panel+'"><b>'+title(i)+'</b><span>'+ (progress[i].done?'Read again':'Resume · '+(hosted.has(i)?'Page ':'Panel ')+progress[i].panel)+'</span></a>').join('')+(saved.length&&related().length?shelf('For your shelf',related()):'')}
function detail(i){if(hosted.has(i))return hostedDetail(i);if(partners.has(i))return externalDetail(i);if(published[i])return publishedDetail(i);const s=series[i];return '<a class="back" href="#discover">Discover / Series</a><section class="detail"><img src="'+art(i)+'" alt="'+title(i)+' cover"><div><div class="eyebrow">InkRelay original</div><h1 class="pagehead">'+title(i)+'</h1><div class="tags"><span>'+s[1]+'</span><span>'+s[2]+'</span></div><p>'+s[4]+'</p>'+bookmark(i)+'</div></section><h2>Chapters</h2><a class="entry" href="#read/'+i+'/'+(progress[i]?.panel||1)+'"><b>01 &nbsp; '+s[3]+'</b><span>Read preview</span></a>'}
function reader(i,p){if(hosted.has(i)||partners.has(i))return detail(i);if(published[i])return publishedDetail(i);const s=series[i];progress[i]={...progress[i],panel:p,at:Date.now()};persist('progress',progress);return '<article class="read"><a class="back" href="#series/'+i+'">'+title(i)+' / Chapter 1</a><h1>'+s[3]+'</h1><div class="meta">Chapter preview · Panel '+p+' of 3</div><div class="comic"><div class="panel"><img src="'+(i===0?'art/panel'+p+'.webp':art(i))+'" alt="Illustration from '+title(i)+'" style="object-position:center '+([25,50,75][p-1])+'%"><p>'+s[5][p-1]+'</p></div></div><div class="rowhead"><a class="btn" href="'+(p>1?'#read/'+i+'/'+(p-1):'#series/'+i)+'">'+(p>1?'Previous panel':'Series details')+'</a>'+(p<3?'<a class="btn primary" href="#read/'+i+'/'+(p+1)+'">Next panel</a>':'<button class="btn primary" data-finish="'+i+'">Finish chapter</button>')+'</div></article>'}
// Published documents have real paths. Private and interactive views stay
// in app/, which also accepts bookmarks created by the original hash router.
function publicPath(fragment) {
  const [kind, value, item, page] = fragment.slice(1).split('/');
  let label;
  try { label = decodeURIComponent(value || ''); } catch { return 'discover/'; }
  if (kind === 'home' || !kind) return './';
  if (kind === 'series') return publicRoutes.titles[value] || 'discover/';
  if (kind === 'comic') {
    const chapter = publicRoutes.episodes[value]?.[item];
    return chapter ? chapter + (Number(page) > 1 ? '#page-' + Number(page) : '') : publicRoutes.titles[value] || 'discover/';
  }
  if (kind === 'discover') {
    const collection = (!label || label === 'All') ? 'discover/' : publicRoutes.collections[label];
    if (collection) return collection + (Number(item) > 1 ? 'page/' + Number(item) + '/' : '');
  }
  return 'app/' + fragment;
}
function navigateLegacy() {
  const destination = new URL(publicPath(location.hash), document.baseURI);
  if (destination.href !== location.href) {
    location.replace(destination.href);
    return true;
  }
  return false;
}
function setPublicLinks() {
  for (const a of app.querySelectorAll('a[href^="#"]')) {
    a.setAttribute('href', publicPath(a.getAttribute('href')));
  }
}

const homeTitle = document.title;
function render(){
  if (location.hash && navigateLegacy()) return;
const parts=location.hash.slice(1).split('/');const page=parts[0]||'home';let value='';try{value=decodeURIComponent(parts.slice(1).join('/'))}catch{}const i=Number(parts[1]);document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+(['series','read','search'].includes(page)?'discover':page)));input.value=page==='search'?value:'';let view;if(page==='library')view=library();else if((page==='read'||page==='series')&&series[i])view=page==='series'?detail(i):reader(i,Math.min(3,Math.max(1,parseInt(parts[2])||1)));else if(page==='comic'&&hosted.has(i))view=comicReader(i,Number(parts[2]),parseInt(parts[3]));else if(page==='filters')view=directoryView('discover',['discover']);else if(page==='discover'||page==='search')view=directoryView(page,parts);else view=home();app.innerHTML=view;setPublicLinks();document.title=page==='home'?homeTitle:(series[i]&&['series','read'].includes(page)?title(i):page.charAt(0).toUpperCase()+page.slice(1))+' · InkRelay'}
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.save!==undefined){const i=Number(b.dataset.save);saved=saved.includes(i)?saved.filter(n=>n!==i):[...saved,i];persist('library',saved);b.outerHTML=bookmark(i);toast(saved.includes(i)?'Added to your library':'Removed from your library')}if(b.dataset.feature!==undefined){feature=Number(b.dataset.feature);render()}if(b.dataset.finish!==undefined){const i=Number(b.dataset.finish);progress[i]={panel:1,done:true,at:Date.now()};persist('progress',progress);location.hash='library';toast('Chapter completed')}});window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});window.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==input){e.preventDefault();input.focus()}});
if (document.body.dataset.view === 'utility' && !location.hash) {
  const query = new URLSearchParams(location.search).get('q');
  const route = query?.trim() ? '#search/'+encodeURIComponent(query.trim()) : '#filters';
  history.replaceState(null,'',new URL('app/'+route,document.baseURI));
}
render();

document.addEventListener('error', e => { if(e.target.matches?.('.published-cover img'))e.target.hidden=true },true);
