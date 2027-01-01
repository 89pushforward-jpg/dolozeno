const {chromium,webkit,devices} = require(require.resolve('playwright',{paths:[process.cwd(),process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}));
const {series}=require('./series-template.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base='http://127.0.0.1:4182/',hash='#konspirace-pod-lupou';
const html=fs.readFileSync('dist/index.html','utf8');
const sample={title:'Testovací otázka',description:'Ukázka pro test rozložení.',publishedAt:'2026-01-01T00:00:00Z',seconds:77,thumbnails:[]};
const id=i=>'test'+String(i).padStart(7,'0');
const stub=()=>{
  window.YT={PlayerState:{PLAYING:1,PAUSED:2},Player:class {
    constructor(el,{events,videoId}){
      this.el=document.createElement('iframe');
      this.el.dataset.id=videoId;
      el.replaceWith(this.el);
      this.events=events;
      setTimeout(()=>window.block ? events.onError() : events.onReady({target:this}),10);
    }
    destroy(){this.el.remove()}
    getIframe(){return this.el}
    stopVideo(){delete this.el.dataset.playing}
    loadVideoById(id){this.el.dataset.id=id;this.playVideo()}
    unMute(){delete this.el.dataset.muted}
    isMuted(){return !!this.el.dataset.muted}
    mute(){this.el.dataset.muted='1'}
    playVideo(){
      if (window.blockSound && !this.isMuted()) return this.events.onAutoplayBlocked();
      this.el.dataset.playing='1';this.events.onStateChange({data:1})}
    getVolume(){return 100}
  }};
};
async function check(engine,device,name) {
  const browser=await engine.launch({headless:true});
  try {
    const page=await browser.newPage({...device,reducedMotion:'reduce'});
    const errors=[];
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.message));
    let total=1,missing=false,calls=0,delay=0;
    await page.route('**/*',async route=>{
      const req=route.request();
      if (!req.url().startsWith(base)) {
        calls++;
        if (delay) await page.waitForTimeout(delay);
        if (req.url().includes('/iframe_api')) return route.fulfill({contentType:'text/javascript',body:'('+stub.toString()+')();onYouTubeIframeAPIReady()'});
        return route.abort();
      }
      if (req.url().includes('/serie/') && missing) return route.abort();
      if (req.resourceType()!=='document') return route.continue();
      // Keep the single-episode test independent of the growing public catalogue.
      const videos=total===1
        ? [{...sample,id:'soAP8hAQFeI',thumbnails:['/serie/soAP8hAQFeI-hqdefault.jpg']}]
        : Array.from({length:total},(_,i)=>({...sample,id:id(i),title:sample.title+' '+i}));
      const {section,link}=series(videos,6);
      return route.fulfill({contentType:'text/html; charset=utf-8',body:html
        .replace(/<section id="konspirace-pod-lupou"[\s\S]*?<\/section>/,()=>section)
        .replace(/<a class="series-link"[\s\S]*?<\/a>/,()=>link)});
    });
    const $=s=>page.locator(s);
    const wait=ms=>page.waitForTimeout(ms);
    const index=async n=>{await page.waitForFunction(s=>document.querySelector('.viewer-index').textContent===s,n+' / '+total);await $('iframe[data-playing]').waitFor();assert.equal(await $('iframe').count(),1);};
    const go=async (n,suffix=hash)=>{
      total=n;
      await page.goto('about:blank');
      await page.goto(base+suffix);
      await page.waitForFunction(()=>document.querySelector('#pagination button'));
      await page.evaluate(()=>document.fonts.ready);
      await wait(140);
    };
    await go(0);
    assert.equal(await $('.series,.series-link').count(),0);
    await go(1);
    assert.equal(await $('.topic-link').count(),6);
    assert.equal(await $('#mapa-zahad + .series + #archiv').count(),1);
    assert.equal(await $('iframe').count(),0);
    assert.equal(calls,0);
    await $('.topic-link').last().click();
    await wait(180);
    assert.equal(new URL(page.url()).hash,hash);
    assert.equal(await $('#topic').inputValue(),'konspirace');
    const titleInView=async()=>assert.ok(await $('#series-title').evaluate(el=>{
      const y=el.getBoundingClientRect().top;
      return y>=document.querySelector('.header').getBoundingClientRect().bottom && y<innerHeight/2;
    }));
    await titleInView();
    await page.evaluate(()=>scrollTo(0,0));
    if (await $('.menu-toggle').isVisible()) await $('.menu-toggle').click();
    const seriesLink=$('#nav .nav-series');
    assert.ok(await seriesLink.isVisible());
    await seriesLink.click();
    await wait(200);
    await titleInView();
    assert.equal(await $('.menu-toggle').getAttribute('aria-expanded'),'false');
    await $('.series-privacy button').click();
    assert.equal(await $('.episode').getAttribute('target'),'_blank');
    assert.equal(calls,0);
    await $('.series-privacy button').click();
    await page.evaluate(()=>window.blockSound=true);
    await $('.episode').focus();
    await page.keyboard.press('Enter');
    await $('iframe[data-playing][data-muted]').waitFor();
    await $('.viewer-sound').click();
    assert.equal(await $('iframe').getAttribute('data-muted'),null);
    assert.equal(await $('.viewer-controls').isVisible(),false);
    assert.ok((await $('.viewer').ariaSnapshot()).includes('Zavřít video'));
    await page.keyboard.press('Escape');
    await wait(250);
    assert.equal(await $('iframe').count(),0);
    assert.equal(await $('.episode:focus').count(),1,'focus on Escape');
    await go(1,'?tema=konspirace'+hash+'/soAP8hAQFeI');
    await $('.viewer-load').waitFor();
    assert.equal(await $('iframe').count(),0);
    await $('.viewer-close').click();
    await wait(300);
    assert.equal(new URL(page.url()).hash,hash);
    assert.equal(await $('#topic').inputValue(),'konspirace');
    assert.equal(await $('.episode:focus').count(),1,'shared link focus');
    assert.ok(await $('.episode').evaluate(el=>el.getBoundingClientRect().bottom>80 && el.getBoundingClientRect().top<innerHeight));
    missing=true;
    await go(1);
    await page.waitForFunction(()=>!document.querySelector('.episode-cover img'));
    assert.ok(await $('.episode .cover-title').isVisible());
    await page.evaluate(()=>{window.block=true});
    await $('.episode').click();
    await page.getByText(/YouTube nepovolil/).waitFor();
    assert.ok((await $('.viewer-external').getAttribute('href')).includes('soAP8hAQFeI'));
    missing=false;
    delay=600;
    await go(2);
    await $('.episode').first().click();
    await $('.viewer-close').click();
    await wait(750);
    assert.equal(await $('iframe').count(),0,'no late player after slow API and close');
    delay=0;
    await $('.episode').nth(0).click();
    await $('iframe').waitFor();
    await page.evaluate(()=>{
      const el=document.querySelector('.viewer-text');
      for(const [type,y] of [['touchstart',290],['touchend',110]]) {
        const e=new Event(type,{bubbles:true});
        e.touches=e.changedTouches=[{clientX:35,clientY:y}];
        el.dispatchEvent(e);
      }
    });
    await index(2);
    await $('.viewer-prev').click();
    await index(1);
    await $('iframe[data-playing]').waitFor();
    await $('iframe').evaluate(el=>el.dataset.reuse='yes');
    await $('.viewer-text').dispatchEvent('wheel',{deltaY:80});
    await index(2);
    assert.equal(await $('iframe[data-playing][data-reuse]').getAttribute('data-id'),id(1));
    await $('.viewer-next').click();
    await wait(200);
    assert.ok(!await $('.viewer').isVisible());
    await go(18,'?strana=2'+hash);
    assert.equal(await $('.episode:visible').count(),8);
    await $('.series-more').scrollIntoViewIfNeeded();
    const y=await page.evaluate(()=>scrollY);
    await $('.series-more').click();
    assert.equal(await $('.episode:visible').count(),16);
    assert.ok(Math.abs(await page.evaluate(()=>scrollY)-y)<3,'no jump');
    await $('.series-more').click();
    assert.equal(await $('.episode:visible').count(),18);
    const card=$('.episode').nth(3);
    await card.evaluate(el=>el.scrollIntoView({block:'center'}));
    await wait(180);
    const position=await page.evaluate(()=>scrollY);
    await card.click();
    await index(4);
    await $('iframe[data-playing]').waitFor();
    await $('iframe').evaluate(el=>el.dataset.muted='1');
    for(let i=5;i<=15;i++){await page.keyboard.press('ArrowDown');await index(i)}
    await wait(100);
    assert.equal(await $('iframe').getAttribute('data-muted'),'1');
    assert.equal(new URL(page.url()).hash,hash+'/'+id(14));
    await page.goBack();
    await wait(350);
    assert.equal(await $('iframe').count(),0);
    assert.equal(await $('.episode:focus').getAttribute('data-episode'),id(3));
    assert.ok(Math.abs(await page.evaluate(()=>scrollY)-position)<2,'restored y');
    assert.equal(await $('#pagination button[aria-current]').innerText(),'2');
    for(const [width,height,cols] of [[320,568,1],[390,844,2],[844,390,3],[768,1024,3],[1280,900,4]]) {
      await page.setViewportSize({width,height});
      await wait(100);
      assert.equal(await $('.episode-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),cols);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
    }
    await go(1);
    await $('.episode').click();
    await $('iframe').waitFor();
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
    });
    assert.equal(await $('iframe').count(),0);
    await $('.viewer-load').click();
    await $('iframe').waitFor();
    for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1280,900]]) {
      await page.setViewportSize({width,height});
      await wait(80);
      const [w,h,excess]=await $('.viewer').evaluate(el=>[el.querySelector('iframe').clientWidth,el.querySelector('iframe').clientHeight,el.scrollHeight-el.clientHeight]);
      assert.ok(Math.abs(w/h-9/16)<.015,'player aspect '+width);
      console.log(name,width,w,h,'overflow y',excess);
    }
    assert.deepEqual(errors,[]);
    console.log(name,'PASS');
  } finally {await browser.close()}
}
(async()=>{
 await Promise.all([[chromium,{viewport:{width:1440,height:900}},'Desktop'],[chromium,devices['Pixel 7'],'Android'],[webkit,devices['iPhone 13'],'iOS']].map(async config=>{
    try {await check(...config)}catch(e){console.error(config[2],e);process.exitCode=1}
 }));
})();
