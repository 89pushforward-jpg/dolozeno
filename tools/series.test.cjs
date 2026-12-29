const test = require('node:test');
const assert = require('node:assert/strict');
const {merge,channelDates} = require('./series-source.cjs');
const {series} = require('./series-template.cjs');
const id = 'test0000001';
const row = {id, project:'dolozeno',slot:'evening',series:'konspiracy_debunk',platform:'youtube',
  state:'confirmed',visibility:'public',channelId:'UC0pB907lFNJ6GXoiWrf8CgA',publishedAt:'2026-01-01T15:24:00Z',
  title:'Otázka | Konspirace pod lupou',description:'Text #test https://example.org',seconds:72,
  token:'never-public'};
test('Only confirmed public episodes, deduplicated and ordered by publication',()=>{
  for (const [key,val] of Object.entries({slot:'morning',series:'other',platform:'facebook',channelId:'other',
    state:'scheduled',project:'other',visibility:'private',id:'bad',seconds:95,publishedAt:'2099-01-01T12:00:00Z'})) {
    assert.deepEqual(merge([], [{...row,[key]:val}]),[],key);
  }
  const list = merge([],[row,row,{...row,id:'test0000002',publishedAt:'2026-01-01T16:23:00Z'}]);
  assert.equal(list.length,2);
  assert.equal(list[1].id,id);
  assert.equal(list[1].title,'Otázka');
  assert.equal(list[1].description,'Text');
  assert.ok(!JSON.stringify(list).includes('never-public'));
  assert.deepEqual(merge(list,[]),list);
  for (const visibility of ['private','removed','deleted','unlisted']) {
    assert.deepEqual(merge(list,[{...row,visibility},row]),[list[0]]);
  }
});
test('Public feed accepts only Shorts from the intended channel',()=>{
  const entry='<entry><yt:videoId>'+id+'</yt:videoId><yt:channelId>'+row.channelId+'</yt:channelId><published>'+row.publishedAt+'</published><link href="https://www.youtube.com/shorts/'+id+'"/></entry>';
  assert.equal(channelDates(entry).size,1);
  assert.equal(channelDates(entry.replace('shorts','watch')).size,0);
  assert.equal(channelDates(entry.replace(row.channelId,'other')).size,0);
});
test('Empty, pilot, grid and progressive gallery',()=>{
  for (const n of [0,1,2,8,9,18]) {
    const {section,link,anchor}=series(Array.from({length:n},(_,i)=>({...row,id:'test'+String(i).padStart(7,'0'),thumbnails:[]})),6);
    assert.equal(anchor,n?'#konspirace-pod-lupou':'');
    assert.equal(!!section,n>0);
    assert.equal(!!link,n>0);
    assert.equal(section.includes('Přehrát první díl'),n===1);
    assert.equal(section.includes('series-more'),n>8);
    assert.equal(section.match(/data-episode=/g)?.length||0,n);
    assert.equal(section.match(/hidden aria-haspopup="dialog" aria-label="Přehrát/g)?.length||0,Math.max(n-8,0));
    assert.equal(section.includes('<iframe'),false);
  }
});
