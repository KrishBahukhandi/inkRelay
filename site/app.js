const series = [
  ['Ghost Frequency','Sci-Fi','Mystery','Dead Air','A rooftop courier picks up a forbidden transmission. The voice on the other end belongs to her missing brother.',['At midnight, every antenna in Ward Nine went quiet. All except the one on Nao’s roof.','Three clicks. A pause. Two clicks. Nobody else knew the knock they used as kids.','“Nao, if you hear this, leave the dial where it is.” Her hand froze. She had buried that voice a year ago.']],
  ['Hollow Grove','Fantasy','Mystery','The White Stag','A shrine keeper follows a white stag into a forest that has started forgetting its own paths.',['Toru counted seven stone steps on the way into the grove. On the way out there were six.','A white stag stood where the last step should have been. From its antlers hung the shrine’s missing bell.','He rang it once. Somewhere beneath his feet, a child answered.']],
  ['Full Court Static','Sports','Drama','One More Shot','With one possession left, a streetball regular hears the rhythm that his team has been missing.',['The gym clock died with nine seconds left. Nobody on the court stopped moving.','Ivo could hear his teammate tapping a sneaker behind him. Two taps meant open. Three meant trust me.','For the first time all season, he let the shot go. Behind his shoulder, two hands caught the pass.']],
  ['Letters in Bloom','Romance','Drama','Return Address','A letter delivered ten springs late brings two strangers back to the same cherry tree.',['Emi found the envelope in the crook of the cherry tree. The rain had spared a single line of ink.','“Meet me when the petals fall.” No date. No name. Just the old station stamp.','On the platform, someone held a second envelope. “I thought I was the only one who came back.”']],
  ['Ashen Blade','Action','Fantasy','A Debt of Ash','A wandering swordsman returns to the village that once paid him to disappear.',['At the village gate, nobody asked for his sword. They asked for his name.','He took off his straw hat. The child holding the ledger turned to a page that had been cut in half.','“You paid your debt,” she said. “Now we need to pay ours.”']],
  ['Lunar Drift','Sci-Fi','Adventure','The Footprint','A lunar surveyor finds a set of footprints leading away from an unopened rescue capsule.',['The capsule seal was intact. The dust outside held six fresh footprints.','Ari measured the tread against her own boot. A perfect match, down to the nick at the heel.','Her radio lit up. “Walk backwards,” said her own voice. “You’ll see where we started.”']]
];
const published = {
  6: {
    author: 'Eiichiro Oda',
    cover: 'https://d28hgpri8am2if.cloudfront.net/book_images/cvr9781569319017_9781569319017_hr.jpg',
    chapters: 'https://www.viz.com/shonenjump/chapters/one-piece?locale=en',
    first: 'https://www.viz.com/shonenjump/one-piece-chapter-1/chapter/5090?action=read'
  },
  7: {
    author: 'Tatsuya Endo',
    cover: 'https://d28hgpri8am2if.cloudfront.net/book_images/onix/cvr9781974715466/spy-x-family-vol-1-9781974715466_hr.jpg',
    chapters: 'https://www.viz.com/shonenjump/chapters/spy-x-family?locale=en',
    first: 'https://www.viz.com/shonenjump/spy-x-family-chapter-1/chapter/19255?action=read'
  }
};
series.push(
  ['One Piece','Adventure','Action',null,'Monkey D. Luffy sets sail to find the treasure called the One Piece. His first challenge is finding a crew willing to chase the same impossible dream.'],
  ['Spy x Family','Comedy','Action',null,'A spy needs a family for his next assignment. He recruits a wife who secretly works as an assassin and a daughter who can read both their minds.']
);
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
function render(){const parts=location.hash.slice(1).split('/');const page=parts[0]||'home';let value='';try{value=decodeURIComponent(parts.slice(1).join('/'))}catch{}const i=Number(parts[1]);document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+(['series','read','search'].includes(page)?'discover':page)));input.value=page==='search'?value:'';let view;if(page==='library')view=library();else if((page==='read'||page==='series')&&series[i])view=page==='series'?detail(i):reader(i,Math.min(3,Math.max(1,parseInt(parts[2])||1)));else if(page==='comic'&&hosted.has(i))view=comicReader(i,Number(parts[2]),parseInt(parts[3]));else if(page==='discover'||page==='search')view=directoryView(page,parts);else view=home();app.innerHTML=view;document.title=(series[i]&&['series','read'].includes(page)?title(i):page.charAt(0).toUpperCase()+page.slice(1))+' · InkRelay'}
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.save!==undefined){const i=Number(b.dataset.save);saved=saved.includes(i)?saved.filter(n=>n!==i):[...saved,i];persist('library',saved);b.outerHTML=bookmark(i);toast(saved.includes(i)?'Added to your library':'Removed from your library')}if(b.dataset.feature!==undefined){feature=Number(b.dataset.feature);render()}if(b.dataset.finish!==undefined){const i=Number(b.dataset.finish);progress[i]={panel:1,done:true,at:Date.now()};persist('progress',progress);location.hash='library';toast('Chapter completed')}});document.querySelector('#search').onsubmit=e=>{e.preventDefault();location.hash=input.value.trim()?'search/'+encodeURIComponent(input.value.trim()):'discover';input.blur()};window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});window.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==input){e.preventDefault();input.focus()}});render();

document.addEventListener('error', e => { if(e.target.matches?.('.published-cover img'))e.target.hidden=true },true);
