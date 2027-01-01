const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {ROOT,load,esc}=require('./model.cjs');
const read=p=>fs.readFileSync(path.join(ROOT,'dist',p),'utf8');
const media=require('../assets/article-media-map.json');
const shorts=require('../content/article-shorts.json').articles;
const model=load(),published=model.articles.filter(a=>a.status==='published');
const episodes=require('../content/serie/videos.json');
const xml=read('sitemap.xml'),urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
assert.equal(urls.length,new Set(urls).size,'duplicate sitemap URL');
assert.equal(urls.length,published.length+3,'unexpected sitemap entries');
for(const url of urls){
 const u=new URL(url);assert.equal(u.origin,'https://dolozeno.cz');
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1),html=read(file);
 const nav=html.match(/<nav id="nav"[^>]*>(.*?)<\/nav>/s)?.[1]||'';
 const anchor=(u.pathname==='/'?'':'/')+'#konspirace-pod-lupou';
 assert.equal(nav.includes('<a class="nav-series" href="'+anchor+'">Konspirace pod lupou</a>'),episodes.length>0,file+' series navigation');
 assert.ok(html.includes('rel="canonical" href="'+url+'"'),file+' canonical');
 assert.ok(html.includes('content="index,follow"'),file+' indexable');
 assert.ok(!/noindex/i.test(html),file+' noindex');
 for(const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs))JSON.parse(m[1]);
 for(const m of html.matchAll(/(?:src|href)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)){
  let p=m[1];if(p.endsWith('/'))p+='index.html';assert.ok(fs.existsSync(path.join(ROOT,'dist',p)),file+' broken '+p);
 }
}
for(const a of model.articles){
 const exists=fs.existsSync(path.join(ROOT,'dist',a._url));
 assert.equal(exists,a.status==='published',a._slug+' publication visibility');
 if(a.status==='published'){
  assert.ok(xml.includes('https://dolozeno.cz'+a._url),a._slug+' sitemap');
  const html=read(a._url);assert.ok(html.includes(esc(a.title)));
  const expected=shorts[a._slug]||[];
  const ids=[...html.matchAll(/data-short="([\w-]{11})"/g)].map(m=>m[1]);
  assert.deepEqual(ids,expected.map(v=>v.id),a._slug+' Short IDs');
  if (expected.length) {
    const photo=media[a._image];
    assert.ok(a._image && !a._image.includes('img/shorts/'),a._slug+' independent article image');
    const cover=html.indexOf('<figure class="detail-cover">');
    const video=html.indexOf('</figcaption></figure><div class="short-intro">');
    assert.ok(cover>html.indexOf('</h1>') && video>cover && video<html.indexOf('class="article-body"'),a._slug+' video follows cover');
    assert.ok(html.slice(cover,video).includes('src="'+(photo?.large||'/'+a._image)+'"'),a._slug+' detail hero');
    assert.ok(html.includes('property="og:image" content="https://dolozeno.cz/'+a._image+'"'),a._slug+' social image');
    assert.ok(!html.includes('<iframe'),a._slug+' no external player before click');
    for (const v of expected) {
      assert.ok(html.includes('https://www.youtube.com/shorts/'+v.id));
      assert.ok(html.includes('src="/img/shorts/'+v.id+'.jpg"'));
      assert.ok(html.includes('https://www.youtube-nocookie.com/embed/'+v.id));
    }
  }
  const updated=jsonDate(a);
  const ld=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1])).find(x=>['Article','NewsArticle'].includes(x['@type']));
  assert.equal(ld.datePublished,a._date,a._slug+' original publication date');
  assert.equal(ld.dateModified,updated,a._slug+' modification date');
  assert.ok(xml.includes('<loc>https://dolozeno.cz'+a._url+'</loc><lastmod>'+updated+'</lastmod>'),a._slug+' lastmod');
  for(const source of a.sources||[])assert.ok(html.includes(esc(source.url)));
  if(a.verdikt&&a.verdikt.proPct!=null)assert.ok(html.includes('width:'+a.verdikt.proPct+'%'));
 }
}
for(const s of JSON.parse(fs.readFileSync(path.join(ROOT,'content/spisy.json'),'utf8')).filter(s=>s.status==='published'))for(const id of s.articleIds||[]){
 const html=read('clanky/'+id+'.html');assert.ok(html.includes('class="section article-spis"'),id+' dossier card');assert.ok(html.includes('href="'+esc(s.url)+'"'),id+' direct dossier link');assert.ok(html.includes('src="'+esc(s.image)+'"'),id+' dossier cover');assert.ok(html.indexOf('class="section article-spis"')>html.indexOf('class="sources"'),id+' dossier after sources');
}
for (const file of ['index.html','web/map-articles.json','mapa-zahad.html']) {
  assert.ok(!read(file).includes('/img/shorts/'),file+' independent article thumbnails');
}
const home=read('index.html');
if (episodes.length) {
  assert.ok(home.indexOf('id="mapa-zahad"')<home.indexOf('id="konspirace-pod-lupou"'));
  assert.ok(home.indexOf('id="konspirace-pod-lupou"')<home.indexOf('id="archiv"'));
  assert.ok(home.includes('href="/?tema=konspirace#konspirace-pod-lupou"'));
  for(const v of episodes)assert.ok(home.includes('data-episode="'+v.id+'"'));
} else assert.ok(!home.includes('id="konspirace-pod-lupou"'));
assert.ok(read('robots.txt').includes('Allow: /'));
assert.ok(!read('robots.txt').includes('Disallow: /\n'));
assert.ok(!read('_headers').includes('noindex'));
assert.ok(read('admin.html').includes('noindex,nofollow'));
assert.ok(read('admin.html').includes('ghGetFile("index.html")'));
assert.ok(!fs.existsSync(path.join(ROOT,'dist','vesmirna-laborator')));
assert.equal(read('CNAME').trim(),'dolozeno.cz');
assert.ok(read('sw.js').includes('unregister'));
console.log(`Production verified: ${published.length} articles, ${urls.length} sitemap URLs, metadata, local links, admin and publication visibility.`);
function jsonDate(a){const p=path.join(ROOT,'content/article-updates.json');const updates=JSON.parse(fs.readFileSync(p,'utf8'));return updates[a._slug]||a._date}
