(() => {
  'use strict';
  const section = document.querySelector('#konspirace-pod-lupou');
  if (!section) return;
  const $ = selector => section.querySelector(selector);
  const cards = [...section.querySelectorAll('.episode')];
  const base = '#' + section.id;
  const viewer = $('.viewer'), frame = $('.viewer-frame'), status = $('.viewer-status');
  const load = $('.viewer-load'), close = $('.viewer-close'), more = $('.series-more');
  const prev = $('.viewer-prev'), next = $('.viewer-next'), privacy = $('.series-privacy button');
  const sound = $('.viewer-sound');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1, origin, player, ready = false, api, generation = 0, timer, muted = false, triedMuted = false;
  let consent = false, refused = false;
  let visible = Math.min(8,cards.length);
  function reveal(end) {
    visible = Math.min(cards.length,Math.max(visible,end));
    for (const card of cards.slice(0,visible)) card.hidden = false;
    if (more) more.hidden = visible === cards.length;
  }
  more?.addEventListener('click', () => {
    const first = cards[visible];
    reveal(visible+8);
    first.focus({preventScroll:true});
    $('.series-count').textContent = 'Zobrazeno '+visible+' z '+cards.length+' videí.';
  });
  for (const img of section.querySelectorAll('.episode-cover img')) {
    const urls = img.dataset.fallback.split(' ').filter(Boolean);
    function retry() {
      if (urls.length) img.src = urls.shift();
      else img.remove();
    }
    img.addEventListener('error',retry);
    img.addEventListener('load',()=>{ if(img.naturalWidth<200) retry(); });
    if (img.complete && img.naturalWidth<200) retry();
  }
  privacy.onclick = () => {
    refused = !refused;
    privacy.setAttribute('aria-pressed',String(refused));
    for (const link of cards) {
      if (!link.dataset.label) link.dataset.label = link.getAttribute('aria-label');
      link.setAttribute('aria-label', refused ? link.dataset.label.replace(' v dialogu',' v novém okně') : link.dataset.label);
      link.setAttribute('aria-haspopup',refused?'false':'dialog');
      link.target = refused ? '_blank' : '_self';
      link.rel = 'noopener';
    }
    privacy.parentNode.firstChild.textContent = refused ? 'Vložení je vypnuté. Videa se otevřou na YouTube. ' : 'Kliknutím načtete přehrávač YouTube. ';
  };

  function youtube() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!api) api = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      window.onYouTubeIframeAPIReady = () => resolve(window.YT);
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => { api = null; script.remove(); reject(); };
      document.head.append(script);
    });
    return api;
  }
  function stop() {
    generation++;
    sound.hidden = true;
    clearTimeout(timer);
    if (player) {
      if (ready) muted = player.isMuted() || player.getVolume()===0;
      ready = false;
      player.stopVideo?.();
      player.destroy();
      player = null;
    }
    frame.replaceChildren();
  }
  function poster(message, retry=true) {
    stop();
    const cover = cards[current].querySelector('.episode-cover').cloneNode(true);
    const image = cover.querySelector('img');
    if (image) {
      image.loading = 'eager';
      image.onerror = () => image.remove();
    }
    cover.querySelector('.cover-play').remove();
    frame.append(cover);
    status.textContent = message;
    load.hidden = !retry;
  }
  async function start() {
    // Keep a ready YouTube frame between swipes. Loading by ID replaces the
    // previous stream without reloading the API or adding a browser history entry.
    if (ready && player && !document.hidden) {
      muted = player.isMuted() || player.getVolume()===0;
      triedMuted = muted;
      player.stopVideo();
      player.getIframe().title = $('#viewer-title').textContent;
      status.textContent = '';
      sound.hidden = !muted;
      player.loadVideoById(cards[current].dataset.episode);
      return;
    }
    stop();
    triedMuted = muted;
    const active = generation;
    load.hidden = true;
    status.textContent = 'Načítám přehrávač YouTube…';
    timer = setTimeout(()=>poster('Načtení trvá příliš dlouho. Zkuste to znovu nebo otevřete video na YouTube.'),18000);
    try {
      const YT = await youtube();
      if (active!==generation) return;
      const mount = document.createElement('div');
      frame.append(mount);
      player = new YT.Player(mount,{
        host:'https://www.youtube-nocookie.com',
        width:'100%',height:'100%',videoId:cards[current].dataset.episode,
        playerVars:{playsinline:1,origin:location.origin,rel:0},
        events:{
          onReady({target}) {
            if (active!==generation) return;
            clearTimeout(timer);
            ready = true;
            status.textContent = '';
            if (muted) target.mute();
            sound.hidden = !muted;
            if (!document.hidden) target.playVideo();
          },
          onStateChange({data}) {
            if (active!==generation) return;
            if (data===YT.PlayerState.PLAYING) {
              status.textContent = '';
              sound.hidden = !player.isMuted() && player.getVolume()>0;
            }
          },
          onAutoplayBlocked() {
            if (active!==generation || document.hidden) return;
            if (triedMuted) {
              status.textContent = 'Spusťte video tlačítkem v přehrávači.';
              return;
            }
            triedMuted = true;
            player.mute();
            sound.hidden = false;
            player.playVideo();
          },
          onError() {
            if (active===generation) poster('YouTube nepovolil přehrání na této stránce. Zkuste přímý odkaz.',false);
          }
        }
      });
      player.getIframe().title = $('#viewer-title').textContent;
    } catch {
      if (active===generation) poster('Přehrávač YouTube se nepodařilo načíst. Zkontrolujte připojení nebo použijte přímý odkaz.');
    }
  }
  sound.onclick = () => {
    if (!ready) return;
    player.unMute();
    if (!player.getVolume()) player.setVolume(75);
    muted = false;
    sound.hidden = true;
    close.focus({preventScroll:true});
  };
  load.onclick = () => { consent = true; close.focus(); start(); };
  document.addEventListener('visibilitychange',()=>{
    if (viewer.open && document.hidden && consent && load.hidden) poster('Přehrávání bylo zastaveno při opuštění stránky.');
  });
  window.addEventListener('pagehide',()=>{if(viewer.open) poster('Přehrávání bylo zastaveno.');});

  function show(index) {
    const direction = Math.sign(index-current);
    current = index;
    const card = cards[index];
    $('.viewer-index').textContent = (index+1)+' / '+cards.length;
    $('#viewer-title').textContent = card.querySelector('h3').textContent;
    $('#viewer-description').textContent = card.querySelector('p').textContent;
    $('.viewer-external').href = card.href;
    $('.viewer-controls').hidden = cards.length===1;
    prev.disabled = index===0;
    next.textContent = index===cards.length-1 ? 'Zpět do galerie' : 'Další ↓';
    if (prev.disabled && document.activeElement===prev) next.focus();
    viewer.scrollTop = 0;
    if (!reduced.matches) $('.viewer-body').animate([
      {opacity:.45,transform:'translateY('+direction*(cards.length>1?72:24)+'px)'},{opacity:1,transform:'none'}
    ],{duration:230,easing:'cubic-bezier(.22,1,.36,1)'});
    if (consent && !document.hidden) start();
    else poster(refused?'Vložení je vypnuté. Video můžete přehrát přímo na YouTube.':'Přehrávač YouTube se načte až po kliknutí.',!refused);
  }
  function url(index) { return location.pathname+location.search+base+'/'+cards[index].dataset.episode; }
  function move(by) {
    const index = current+by;
    if (index<0 || index>=cards.length) return;
    history.replaceState(history.state,'',url(index));
    show(index);
  }
  function open(index,fromCard,revisit=false) {
    origin = {y:scrollY,card:cards[index],fromCard,restoration:history.scrollRestoration};
    history.scrollRestoration = 'manual';
    if (fromCard) history.pushState({series:true},'',url(index));
    else if (!revisit) {
      // A shared link also gets a single, local Back destination.
      history.replaceState(null,'',location.pathname+location.search+base);
      history.pushState({series:true},'',url(index));
    }
    consent = fromCard && !refused;
    document.documentElement.classList.add('viewer-open');
    viewer.showModal();
    show(index);
  }
  function finish() {
    stop();
    viewer.close();
    document.documentElement.classList.remove('viewer-open');
    history.scrollRestoration = origin.restoration;
    if (!origin.fromCard) reveal(Math.ceil((cards.indexOf(origin.card)+1)/8)*8);
    // The browser can move focus to the fragment after popstate.
    const saved = origin;
    requestAnimationFrame(()=>{
      if (viewer.open) return;
      saved.card.focus({preventScroll:true});
      if (saved.fromCard) scrollTo({top:saved.y,behavior:'instant'});
      else saved.card.scrollIntoView({block:'center',behavior:'instant'});
    });
    current = -1;
  }
  function route(event) {
    const index = cards.findIndex(c=>location.hash===base+'/'+c.dataset.episode);
    if (index<0) {
      if (viewer.open) finish();
    } else if (!viewer.open) {
      open(index,false,event?.type==='popstate' && history.state?.series);
    } else if (current!==index) show(index);
  }
  cards.forEach((card,index)=>card.addEventListener('click',e=>{
    if (refused || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open(index,true);
  }));
  close.onclick = () => history.back();
  viewer.addEventListener('cancel',e=>{e.preventDefault();close.click();});
  window.addEventListener('popstate',route);
  window.addEventListener('hashchange',route);
  prev.onclick = () => move(-1);
  next.onclick = () => current===cards.length-1 ? close.click() : move(1);
  viewer.addEventListener('keydown',e=>{
    if (['ArrowDown','ArrowUp'].includes(e.key) && !e.altKey && cards.length>1) {
      e.preventDefault();
      if (!e.repeat) move(e.key==='ArrowDown'?1:-1);
    }
  });
  // Snap exactly one item per gesture. Leave the cross-origin player untouched.
  let wheel = 0, last = 0, snapped = false, touch;
  function canScroll(delta) {
    return delta>0 ? viewer.scrollTop+viewer.clientHeight<viewer.scrollHeight-2 : viewer.scrollTop>1;
  }
  viewer.addEventListener('wheel',e=>{
    if (e.ctrlKey || cards.length===1 || canScroll(e.deltaY)) return;
    e.preventDefault();
    if (e.timeStamp-last>180 || wheel*e.deltaY<0) {wheel=0;snapped=false;}
    last=e.timeStamp;
    wheel+=e.deltaY*(e.deltaMode?32:1);
    if (!snapped && Math.abs(wheel)>=38) {snapped=true;move(Math.sign(wheel));}
  },{passive:false});
  viewer.addEventListener('touchstart',e=>{
    touch = e.touches.length===1 ? {y:e.touches[0].clientY,x:e.touches[0].clientX,top:viewer.scrollTop} : null;
  },{passive:true});
  viewer.addEventListener('touchend',e=>{
    if (!touch || Math.abs(viewer.scrollTop-touch.top)>2) return;
    const point=e.changedTouches[0],dy=touch.y-point.clientY;
    if (Math.abs(dy)>48 && Math.abs(dy)>Math.abs(touch.x-point.clientX) && !canScroll(dy)) move(Math.sign(dy));
    touch=null;
  });
  route();
})();
