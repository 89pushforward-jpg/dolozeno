const fs = require('node:fs');
const path = require('node:path');
const {ROOT,esc,json} = require('./model.cjs');

function catalogue(articles, episodes) {
  const {channelId,articles:links} = json('content/article-shorts.json');
  if (channelId !== 'UC0pB907lFNJ6GXoiWrf8CgA') throw Error('Neznámý kanál Shorts');
  const used = new Set(episodes.map(episode=>episode.id));
  const keys = new Set(articles.map(a=>a._slug));
  for (const [slug,items] of Object.entries(links)) {
    if (!keys.has(slug) || !Array.isArray(items) || !items.length) throw Error('Chybí článek nebo Short: '+slug);
    for (const {id,title,duration,publishedAt} of items) {
      if (!/^[\w-]{11}$/.test(id) || used.has(id) || !title?.trim() ||
          !/^PT(?:\d+M)?(?:\d+S)?$/.test(duration) || duration==='PT' ||
          !Number.isFinite(Date.parse(publishedAt)) || Date.parse(publishedAt)>Date.now() ||
          !fs.existsSync(path.join(ROOT,'img/shorts',id+'.jpg'))) throw Error('Neplatný nebo duplicitní Short: '+slug);
      used.add(id);
    }
  }
  return links;
}

function markup(items) {
  const play = '<svg width="23" height="23" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3.5v17L21 12Z"/></svg>';
  return `<div class="short-intro">
    <div class="short-stack">${items.map(({id,title,duration})=>{
      const [,m,s]=duration.match(/^PT(?:(\d+)M)?(?:(\d+)S)?$/);
      return `<div class="short-item">
        <div class="short-window">
          <a class="short-play" href="https://www.youtube.com/shorts/${id}" data-short="${id}" aria-label="Přehrát na stránce – ${esc(title)}">
            <img src="/img/shorts/${id}.jpg" width="270" height="480" alt="" loading="lazy">
            <span>${play}</span><time datetime="${duration}">${m||0}:${(s||'0').padStart(2,'0')}</time>
          </a>
        </div>
        <a class="short-external" href="https://www.youtube.com/shorts/${id}" target="_blank" rel="noopener" aria-label="${esc(title)} – přehrát na YouTube v novém okně">Přehrát na YouTube ↗</a>
      </div>`;
    }).join('')}</div>
    <div class="short-lead"><span class="eyebrow amber">DOLOŽENO • YOUTUBE SHORTS</span>
      <p>${items.length===1?esc(items[0].title):'Krátká videa k článku'}</p><small>Přehrávač YouTube se načte po kliknutí na video.</small>
      <a class="short-read" href="#text-clanku">Číst článek ↓</a>
    </div>
  </div>`;
}
function metadata(items) {
  return items.map(({id,title,publishedAt,duration})=>({
    '@type':'VideoObject', name:title, uploadDate:publishedAt, duration,
    thumbnailUrl:'https://dolozeno.cz/img/shorts/'+id+'.jpg',
    embedUrl:'https://www.youtube-nocookie.com/embed/'+id,
    url:'https://www.youtube.com/shorts/'+id
  }));
}
module.exports={catalogue,markup,metadata};
