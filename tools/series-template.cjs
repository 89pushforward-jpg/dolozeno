const {esc} = require('./model.cjs');
const slug = 'konspirace-pod-lupou';
const play = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3.5v17L21 12Z"/></svg>';
const glass = '<svg class="spis-heading-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><circle cx="19" cy="19" r="15.5"/><path d="m30 30 13 13" stroke-width="4"/><path d="M15 11.5v15l12-7.5Z" fill="currentColor" stroke="none"/></svg>';
function card(v, i, single) {
  const time = Math.floor(v.seconds/60)+':'+String(v.seconds%60).padStart(2,'0');
  const date = new Intl.DateTimeFormat('cs-CZ',{timeZone:'Europe/Prague'}).format(new Date(v.publishedAt));
  const yt = 'https://www.youtube.com/shorts/'+v.id;
  return `<a class="episode" data-episode="${v.id}" href="${yt}" ${i>=8?'hidden':''} aria-haspopup="dialog" aria-label="Přehrát na YouTube v dialogu – ${esc(v.title)}, ${time}">
    <div class="episode-cover" aria-hidden="true">
      <span class="cover-title">${esc(v.title)}</span>
      ${v.thumbnails.length?`<img loading="lazy" alt="" src="${v.thumbnails[0]}" data-fallback="${v.thumbnails.slice(1).join(' ')}" style="object-position:${v.position}% center">`:''}
      <span class="cover-play">${play}</span><span class="cover-time">${time}</span>
    </div>
    <div class="episode-copy">
      ${single?`<div class="episode-meta">DÍL 01 <time datetime="${esc(v.publishedAt)}">${date}</time></div>`:''}
      <h3>${esc(v.title)}</h3>
      <p ${single?'':'hidden'}>${esc(v.description)}</p>
      ${single?`<span class="button">${play} Přehrát první díl</span>`:''}
    </div>
  </a>`;
}
function series(videos, count) {
  const number = n=>String(n).padStart(2,'0');
  const topics = number(count)+' OBLASTÍ PÁTRÁNÍ';
  const formats = videos.length ? [slug] : [];
  if (!formats.length) return {topics,anchor:'',link:'',section:''};
  return {
    anchor:'#'+slug,
    topics:topics+' · '+number(formats.length)+' VIDEOSÉRIE',
    link:`<a class="series-link" href="#${slug}">${glass}<div><span class="eyebrow amber">VIDEOSÉRIE</span>
      <strong>Konspirace pod lupou</strong><p>Jedna námitka, názorný pokus a důkazy. Co z nich opravdu plyne?</p></div>
      <span class="amber">Prozkoumat videa ↓</span></a>`,
    section:`<section id="${slug}" class="section series" tabindex="-1" aria-labelledby="series-title">
      <div class="section-heading"><div><span class="eyebrow amber">KRÁTKÁ VIDEA • DO 90 SEKUND</span>
        <h2 id="series-title" class="spis-heading">${glass}<span>Konspirace pod lupou</span></h2>
        <p>Kam zmizely hvězdy na fotkách z vesmíru? Proč nás někdy klame vlastní zrak? V krátkých videích ukazujeme, co si můžete ověřit sami a kde důkazy končí.</p>
      </div></div>
      <div class="episode-grid ${videos.length===1?'pilot':''}">${videos.map((v,i)=>card(v,i,videos.length===1)).join('')}</div>
      ${videos.length>8?'<button class="button button-ghost series-more">Zobrazit další videa</button>':''}
      <div class="series-privacy">Kliknutím načtete přehrávač YouTube. <button type="button" aria-pressed="false">Pouze odkazy bez vložení</button></div>
      <span class="sr-only series-count" role="status"></span>
      <dialog class="viewer" aria-labelledby="viewer-title" aria-describedby="viewer-description">
        <div class="viewer-shell">
          <div class="viewer-top"><span>Konspirace pod lupou</span><span class="viewer-index"></span>
            <button class="viewer-close" autofocus aria-label="Zavřít video"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="m5 5 14 14M5 19 19 5"/></svg></button>
          </div>
          <div class="viewer-body">
            <div class="viewer-frame"></div>
            <div class="viewer-text">
              <div aria-live="polite" aria-atomic="true"><h3 id="viewer-title"></h3><p id="viewer-description"></p></div>
              <div class="viewer-status" role="status"></div>
              <button class="viewer-sound amber" hidden>Zapnout zvuk</button>
              <button class="button viewer-load" hidden>Načíst přehrávač YouTube</button>
              <a class="viewer-external amber" target="_blank" rel="noopener">Přehrát na YouTube ↗</a>
            </div>
          </div>
          <div class="viewer-controls" hidden>
            <button class="viewer-prev">↑ Předchozí</button><button class="viewer-next">Další ↓</button>
          </div>
        </div>
      </dialog>
    </section>`
  };
}
module.exports={series};
