"""Generate portable HTML routes, search metadata and the sitemap using the standard library."""
import hashlib
import json
import os
import re
import unicodedata
from html import escape
from math import ceil
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

from editorial import GUIDES, GENRES, READING_NOTES

PRODUCTION = "https://inkrelay.bahukhandi-labs.com"
PAGE_SIZE = 36


def slug(value):
    ascii_name = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-") or "series"


def data(site, filename):
    text = (site / filename).read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(text.split("=", 1)[1].lstrip())[0]


def js(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")


def link(path, label, css=""):
    return f'<a class="{css}" href="{escape(path, quote=True)}">{escape(label)}</a>'


def load_titles(site):
    featured = data(site, "featured.js")
    titles = []
    for i, (name, genre, secondary, chapter, summary, *rest) in enumerate(featured["originals"] + featured["popular"]):
        pub = featured["published"].get(str(i), {})
        titles.append(dict(name=name, genre=genre, secondary=secondary, summary=summary, chapter=chapter,
                           kind="official" if pub else "preview", publisher="VIZ" if pub else "InkRelay",
                           cover=pub.get("cover", f"art/cover{i}.webp"), author=pub.get("author", ""),
                           url=pub.get("chapters", ""), first=pub.get("first", ""), panel=rest[0][0] if rest else ""))
    for work in data(site, "comics.js"):
        titles.append(dict(name=work["title"], genre=work["genre"], cover=work["cover"], author=work["author"],
                           summary=work["summary"], publisher="InkRelay", kind="hosted", work=work))
    for name, genre, publisher, url, *extra in data(site, "directory.js"):
        status, days, mature = (extra + [None, None, None])[:3]
        titles.append(dict(name=name, genre=genre, publisher=publisher, url=url, kind="directory", status=status,
                           days=days or [], mature=mature, summary=f"Find the English {publisher} edition of {name} and open its official episode or chapter list."))
    used = set()
    for i, title in enumerate(titles):
        stem = slug(title["name"])
        if stem in used:
            stem += "-" + hashlib.sha256(title["url"].encode()).hexdigest()[:10]
        if stem in used:
            raise ValueError(f"Duplicate title URL for {title['name']}")
        used.add(stem)
        title.update(id=i, path=f"series/{stem}/", stem=stem)
    return titles


def episode_path(title, episode):
    work = title["work"]
    unit = "volume" if work.get("sato") else "episode" if len(work["episodes"]) > 1 else "story"
    return f'read/{title["stem"]}/{unit}-{episode["number"]}/'


def card(title):
    name = escape(title["name"])
    if title.get("cover"):
        tag = {"preview":"Chapter preview", "hosted":"Read here", "official":"VIZ"}[title["kind"]]
        return f'<a class="book" href="{title["path"]}"><div class="cover"><img loading="lazy" decoding="async" src="{escape(title["cover"])}" alt=""><strong>{name}</strong></div><h3>{name}</h3><span class="bookgenre">{tag} · {escape(title["genre"])}</span></a>'
    return f'<a class="directory-card" href="{title["path"]}"><small>{escape(title["publisher"])} · {escape(title["genre"])}</small><h3>{name}</h3><span>Official reader</span></a>'


def shelf(label, titles):
    return f'<section class="section"><div class="rowhead"><h2><i class="slash"></i>{escape(label)}</h2></div><div class="grid">{"".join(map(card,titles))}</div></section>'


def guide_list():
    return "".join(f'<a class="entry" href="guides/{key}/"><b>{escape(g["title"])}</b></a>' for key,g in GUIDES.items())


class PublicSite:
    def __init__(self, site):
        self.site = site
        self.template = (site / "index.html").read_text()
        self.origin = os.environ.get("SITE_URL", PRODUCTION).rstrip("/") + "/"
        parts = urlsplit(self.origin)
        if parts.scheme not in ("https","http") or not parts.hostname or parts.query or parts.fragment or parts.username or parts.password:
            raise ValueError("SITE_URL must be an absolute HTTP(S) URL without credentials, query, or fragment")
        self.index = os.environ.get("SITE_INDEXING", "on").lower() != "off"
        self.urls = []

    def page(self, path, title, description, body, *, crumbs=(), view="static", index=True,
             schema=None, cover="art/share.jpg", after="", payload=None, preload=""):
        absolute = self.origin + path
        canonical = escape(absolute, quote=True)
        image = escape(cover if cover.startswith("https://") else self.origin + cover)
        trail = [("InkRelay", "")] + list(crumbs)
        bread = ""
        graph = []
        if crumbs:
            items = [link(p or "./", n) for n,p in trail[:-1]] + [f'<span aria-current="page">{escape(trail[-1][0])}</span>']
            bread = '<nav class="breadcrumb" aria-label="Breadcrumb">'+' <span aria-hidden="true">/</span> '.join(items)+'</nav>'
            graph.append({"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i,"name":n,"item":self.origin+p} for i,(n,p) in enumerate(trail,1)]})
        if schema:
            graph.append(dict(schema, url=absolute))
        head = f'<title>{escape(title)}</title><meta name="description" content="{escape(description)}"><meta name="robots" content="{"index,follow,max-image-preview:large" if index and self.index else "noindex,follow"}">'
        if view not in ("utility","error"):
            head += f'<link rel="canonical" href="{canonical}"><meta property="og:url" content="{canonical}">'
        head += f'<meta property="og:type" content="{"article" if view=="guide" else "website"}"><meta property="og:site_name" content="InkRelay"><meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(description)}"><meta property="og:image" content="{image}"><meta name="twitter:card" content="summary_large_image">'
        if graph:
            head += '<script type="application/ld+json">'+js({"@context":"https://schema.org","@graph":graph})+'</script>'
        if preload:
            head += f'<link rel="preload" as="image" href="{escape(preload)}">'
        scripts = ""
        if payload:
            scripts += '<script id="reader-data" type="application/json">'+js(payload)+'</script>'
        assets = ["public.js"]
        if view == "utility":
            assets += ["routes.js","featured.js","comics.js","directory.js","collection.js","app.js"]
        scripts += "".join(f'<script defer src="{x}"></script>' for x in assets)
        base = "../"*path.count("/") or "./"
        if view == "error":
            base = urlsplit(self.origin).path
        values = dict(BASE=base, HEAD=head, VIEW=view, BREAD=bread, BODY=body, AFTER=after, SCRIPTS=scripts)
        html = re.sub(r"@@([A-Z]+)@@", lambda m:values[m[1]], self.template)
        file = (self.site/path/"index.html") if view!="error" else self.site/"404.html"
        file.parent.mkdir(parents=True,exist_ok=True)
        file.write_text(html,encoding="utf-8")
        if index and self.index:
            self.urls.append(absolute)

    def finish(self):
        root = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
        for u in self.urls:
            ET.SubElement(ET.SubElement(root, "url"), "loc").text = u
        ET.ElementTree(root).write(self.site/"sitemap.xml",encoding="utf-8",xml_declaration=True)
        robots = "User-agent: *\nAllow: /\n"
        if self.index:
            robots += "Sitemap: "+self.origin+"sitemap.xml\n"
        (self.site/"robots.txt").write_text(robots)
        print(f"{len(self.urls):,} URLs in sitemap for {self.origin}")


def series_page(site, t, guides):
    path, name, number = t["path"], t["name"], t["id"]
    kind = t["kind"]
    description = t["summary"]
    rows = ""
    if kind=="hosted":
        w=t["work"];episodes=w["episodes"]
        first=episode_path(t,episodes[0]);action=f'<a class="btn primary" data-resume="{number}" href="{first}">Start reading</a>'
        entries={e["number"]:f'<a class="entry" data-episode="{e["number"]}" href="{episode_path(t,e)}"><b>{escape(e["title"])}</b><span>{len(e["pages"])} pages · Read here</span></a>' for e in episodes}
        for n in w.get("publisherVolumes",[]):
            entries[n]=f'<a class="entry" href="https://densho810.com/free/dl/enbj{n:03}.zip"><b>Volume {n}</b><span>Official English download · Densho Bato</span></a>'
        rows = f'<h2>{escape(w["contents"])}</h2>'+"".join(entries[n] for n in sorted(entries))
        fmt="volumes" if w.get("sato") else "episodes" if len(episodes)>1 else "short"
        pages=sum(len(e["pages"]) for e in episodes)
        description=f'Read {name} in English on InkRelay. Explore {len(episodes)} {fmt} ({pages:,} pages) by {w["author"]}.' if len(episodes)>1 else f'Read the complete {pages}-page English edition of {name} by {w["author"]} on InkRelay.'
        title=f"{name} – English {fmt} | InkRelay"
    elif kind=="preview":
        title=f'{name} – {t["chapter"]} preview | InkRelay'
        action=link(f'app/#read/{number}/1',"Read chapter preview","btn primary")
        rows=f'<article class="editorial"><h2>{escape(t["chapter"])}</h2><p>{escape(t["panel"])}</p></article>'
    else:
        title=f'{name} – where to read on {t["publisher"]} | InkRelay'
        action=link(t.get("first") or t["url"],"Read chapter 1 on VIZ" if t.get("first") else "Read on "+t["publisher"],"btn primary")
        if t.get("first"):
            rows=link(t["url"],"Browse official chapters on VIZ","entry")
        details = list(filter(None,[t.get("status"),", ".join(t.get("days",[])),"Mature content" if t.get("mature") else ""]))
        if details:rows += '<p>'+escape(" · ".join(details))+'</p>'
    image=f'<img src="{escape(t["cover"])}" alt="{escape(name)} cover" decoding="async">' if t.get("cover") else ""
    byline=f'<p>{escape(t["author"])}</p>' if t.get("author") else ""
    body=f'<section class="detail">{image}<div><div class="eyebrow">{escape(t["publisher"])} · {escape(t["genre"])}</div><h1 class="pagehead">{escape(name)}</h1>{byline}<p>{escape(t["summary"])}</p><div class="actions">{action}<button hidden class="btn" data-bookmark="{number}">Add to library</button></div></div></section>'+rows
    if t.get("note"):
        heading, note = t["note"]
        body+=f'<article class="editorial"><h2>{escape(heading)}</h2><p>{escape(note)}</p></article>'
        description=heading+". "+t["summary"]
    if guides:body+='<section class="editorial"><h2>Reading guides</h2>'+''.join(link("guides/"+key+"/",GUIDES[key]["title"],"entry") for key in guides)+'</section>'
    schema={"@type":"CreativeWorkSeries" if kind!="hosted" or len(t["work"]["episodes"])>1 else "CreativeWork","name":name,"description":description,"inLanguage":"en"}
    if t.get("author"):schema["creditText"]=t["author"]
    if t.get("url"):schema["sameAs"]=t["url"]
    site.page(path,title,description,body,crumbs=[("Discover","discover/"),(name,path)],index=kind!="directory" or bool(t.get("note")),schema=schema)


def reader_page(site, t, ep):
    w=t["work"];path=episode_path(t,ep);pages=ep["pages"];total=len(pages)
    label=ep["title"];name=t["name"];by=w["author"]
    following=next((e for e in w["episodes"] if e["number"]==ep["number"]+1),None)
    return_path=episode_path(t,following) if following else t["path"]
    end="Next "+("volume" if w.get("sato") else "episode") if following else "Back to contents"
    src=ep.get("source") or w["source"]
    title=f'{name} – {label} | InkRelay' if name!=label else f'Read {name} | InkRelay'
    desc=f'Read {label} of {name} in English. All {total} pages, creator credits and series contents are available here.' if label!=name else f'Read {name}, a complete {total}-page comic, in English on InkRelay.'
    def controls():
        return f'<div class="page-controls"><a data-prev class="btn" href="{t["path"]}">Contents</a><span data-position>1 / {total}</span><a data-next class="btn primary" href="{path}#page-2">Next page</a></div>' if total>1 else f'<div class="page-controls"><span>1 / 1</span>{link(return_path,end,"btn")}</div>'
    credits=ep.get("credits") or by
    terms="https://densho810.com/free/" if w.get("sato") else "https://creativecommons.org/licenses/by/4.0/"
    rights=f'<details class="rights"><summary>Credits and licence</summary><p>{escape(credits)}</p><p>Pages resized and converted to {"AVIF" if w.get("sato") else "WebP"}. {link(src,"Original source")} · {link(terms,"Sato Manga Works terms" if w.get("sato") else "Creative Commons Attribution 4.0")}</p></details>'
    opts="".join(f'<option value="{n}">{n}</option>' for n in range(1,total+1))
    fallback="".join(f'<img class="comic-page" loading="lazy" src="{p}" alt="{escape(label)}, page {n}">' for n,p in enumerate(pages[1:],2))
    body=f'<article class="full-reader"><h1>{escape(label)}</h1><p class="byline">{escape(name)} · {escape(by)}</p>{controls()}<img id="comic-image" class="comic-page" fetchpriority="high" src="{pages[0]}" alt="{escape(label)}, page 1"><noscript>{fallback}</noscript>{controls()}<label class="jump" hidden>Jump to page <select id="reader-jump">{opts}</select></label>{rights}</article>'
    site.page(path,title,desc,body,crumbs=[(name,t["path"]),(label,path)],view="reader",
              schema={"@type":"CreativeWork","name":label,"inLanguage":"en","isPartOf":{"@type":"CreativeWorkSeries","name":name,"url":site.origin+t["path"]},"creditText":by},
              payload=dict(id=t["id"],episode=ep["number"],pages=pages,label=label,path=path,contents=t["path"],next=return_path,end=end))


def directory_pages(site, path, name, description, entries, genres):
    count=ceil(len(entries)/PAGE_SIZE)
    def address(n):
        return path if n==1 else f"{path}page/{n}/"
    for n in range(1,count+1):
        here=address(n);items=entries[(n-1)*PAGE_SIZE:n*PAGE_SIZE]
        suffix="" if n==1 else f" – page {n}"
        crumb=[] if n==1 else [(name,path)]
        crumb.append((name if n==1 else f"Page {n}",here))
        context=description if n==1 else f'Page {n} of {count} in {name}. Browse titles from {items[0]["name"]} to {items[-1]["name"]}.'
        body=f'<h1 class="pagehead">{escape(name+suffix)}</h1><p class="directory-summary">{escape(context)}</p><p class="shelf-count">{len(entries):,} titles</p>'
        if n==1 and path=="discover/":
            body+='<div class="chips">'+''.join(link(p,g,"chip") for g,p in genres.items())+'<a class="chip" href="app/#filters">All filters</a></div>'
        buttons=[]
        if n>1:buttons.append(link(address(n-1),"Previous","btn"))
        buttons.append(f'<span>Page {n} of {count}</span>')
        if n<count:buttons.append(link(address(n+1),"Next","btn"))
        nav='<div class="paging">'+"".join(buttons)+'</div>' if count>1 else ""
        body+=nav+'<div class="grid directory">'+''.join(map(card,items))+'</div>'+nav
        schema={"@type":"CollectionPage","name":name+suffix,"mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":(n-1)*PAGE_SIZE+i,"name":t["name"],"url":site.origin+t["path"]} for i,t in enumerate(items,1)]}}
        site.page(here,name+suffix+" | InkRelay",context,body,crumbs=crumb,schema=schema)


def generate(folder):
    site=PublicSite(folder)
    titles=load_titles(folder)
    by_name={t["name"]:t for t in titles}
    hosted=[t for t in titles if t["kind"]=="hosted"]
    genre_paths={g:f"genres/{slug(g)}/" for g in GENRES}
    collections={"Read here":"read-here/","Manga":"manga/","WEBTOON":"webtoons/",**genre_paths}
    episodes={}
    for t in titles:
        if t["name"] in READING_NOTES:
            t["note"]=READING_NOTES[t["name"]]
        keys=[k for k,g in GUIDES.items() if t["id"] in g["ids"]]
        if t.get("note"):keys.append("official-manga-and-webtoon-readers")
        series_page(site,t,keys)
        if t["kind"]=="hosted":
            episodes[t["id"]]={}
            for e in t["work"]["episodes"]:
                episodes[t["id"]][e["number"]]=episode_path(t,e)
                reader_page(site,t,e)
    routes=dict(titles=[t["path"] for t in titles],episodes=episodes,collections=collections)
    (folder/"routes.js").write_text("const publicRoutes = "+js(routes)+";\n")

    ordered=sorted(titles,key=lambda t:t["name"].casefold())
    directory_pages(site,"discover/","Manga and webtoon directory","Find English manga, manhwa, webtoons and independent comics. Choose a genre or a publisher, or browse the complete catalogue by title.",ordered,collections)
    for genre,desc in GENRES.items():
        group=[t for t in ordered if genre in (t["genre"],t.get("secondary"))]
        directory_pages(site,genre_paths[genre],genre+" comics and manga",desc,group,collections)
    directory_pages(site,"read-here/","Comics to read on InkRelay","Open a complete English volume, a Pepper&Carrot episode or a short comic in the InkRelay reader.",hosted,collections)
    manga=[t for t in ordered if t["publisher"]=="VIZ" or t["genre"]=="Manga"]
    directory_pages(site,"manga/","English manga directory","Browse VIZ series and SHUHO SATO’s medical manga. Each title identifies where to begin reading in English.",manga,collections)
    directory_pages(site,"webtoons/","WEBTOON series directory","Browse English WEBTOON series by title and find their official episode lists.",[t for t in ordered if t["publisher"]=="WEBTOON"],collections)
    site.page("guides/","Manga and webtoon reading guides | InkRelay","Choose a starting volume, find the English edition, or pick a short comic to read in one sitting.",'<h1 class="pagehead">Reading guides</h1>'+guide_list(),crumbs=[("Reading guides","guides/")],schema={"@type":"CollectionPage","name":"InkRelay reading guides"})
    for key,g in GUIDES.items():
        path="guides/"+key+"/"
        body=f'<article class="editorial"><h1 class="pagehead">{escape(g["title"])}</h1><p>{escape(g["description"])}</p>'
        for h,p in g["sections"]:
            body+=f'<h2>{escape(h)}</h2><p>{escape(p)}</p>'
        ids=g["ids"]
        related=[titles[i] for i in ids]
        if key=="official-manga-and-webtoon-readers":related.extend([by_name["Tower of God"],by_name["Solo Leveling"]])
        body+='</article>'+shelf("Series in this guide",related)
        site.page(path,g["title"]+" | InkRelay",g["description"],body,crumbs=[("Reading guides","guides/"),(g["title"],path)],view="guide",schema={"@type":"Article","headline":g["title"],"description":g["description"],"author":{"@type":"Organization","name":"InkRelay"}})

    first=hosted[0]
    def feature(t, headline, image):
        id_ = t["id"]
        work = t.get("work")
        first_page = episode_path(t,work["episodes"][0]) if work else f"app/#read/{id_}/1"
        chapter_links = {e["number"]:episode_path(t,e) for e in work["episodes"]} if work else {}
        resume = f'data-home-read="{id_}" data-chapters="{escape(js(chapter_links))}"'
        dots = "".join(f'<button class="dot {"on" if x==id_ else ""}" aria-label="Feature {escape(titles[x]["name"])}" data-slide="{x}"></button>' for x in (8,9,0))
        return f'<section class="hero {"hosted-hero" if work else ""}" style="--hero:url({image})"><div class="herotext"><div class="eyebrow">Featured series</div><h1>{headline}</h1><div class="tags"><span>{escape(t.get("author") or t["genre"])}</span><span>{"Read here" if work else "Chapter preview"}</span></div><p>{escape(t["summary"])}</p><div class="actions"><a class="btn primary" href="{first_page}" {resume}>Start reading</a><button hidden class="btn" data-bookmark="{id_}">Add to library</button></div></div><div class="switch" hidden>{dots}</div></section>'
    slides = {8:feature(first,"Give My Regards to <span>Black Jack</span>",first["cover"]),
              9:feature(hosted[1],"Pepper<span>&amp;Carrot</span>",hosted[1]["cover"]),
              0:feature(titles[0],"Ghost<span>Frequency</span>","art/hero.webp")}
    hero = '<div id="featured">'+slides[8]+'</div>' + "".join(f'<template id="slide-{i}">{markup}</template>' for i,markup in slides.items())
    strip=f'<div class="directory-strip"><b>{len(titles):,} titles in the catalogue</b>'+link("manga/","Manga")+link("webtoons/","WEBTOON")+link("discover/","Browse all")+'</div>'
    home=hero+strip+shelf("Read on InkRelay",hosted)+shelf("Popular manga",titles[6:8])+shelf("Webtoon picks",[by_name[n] for n in ["Solo Leveling","Tower of God","Omniscient Reader","True Beauty","The God of High School","The Remarried Empress"]])+shelf("InkRelay originals",titles[:6])+'<section class="section"><h2>Browse by genre</h2><div class="chips">'+''.join(link(p,g,"chip") for g,p in genre_paths.items())+'</div></section>'
    site.page("","InkRelay – Read manga and discover English webtoons","Read English manga volumes and indie comics on InkRelay, or discover official VIZ, WEBTOON and Tapas editions in the searchable catalogue.",home,view="home",after='<section class="section"><h2>Reading guides</h2>'+guide_list()+'</section>',schema={"@type":"WebSite","name":"InkRelay","inLanguage":"en"},preload=first["cover"])
    site.page("app/","Search and My Library | InkRelay","Search the InkRelay catalogue and resume titles saved on this device.",'<h1>Search and My Library</h1><noscript><p>Enable JavaScript to search or open your saved library.</p>'+link("discover/","Browse all titles")+'</noscript>',view="utility",index=False)
    site.page("404.html","Page not found | InkRelay","Browse InkRelay to find a series or reading guide.",'<h1 class="pagehead">Page not found</h1>'+link("discover/","Browse the catalogue","btn primary"),view="error",index=False)
    site.finish()
