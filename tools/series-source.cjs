const fs = require('node:fs');
const path = require('node:path');
const {ROOT} = require('./model.cjs');
const directory = path.join(ROOT,'content/serie');
const channel = 'UC0pB907lFNJ6GXoiWrf8CgA';
const sizes = ['maxresdefault','sddefault','hqdefault','mqdefault'];
const validId = id => typeof id === 'string' && /^[\w-]{11}$/.test(id);
const clean = (text, limit) => String(text || '')
  .replace(/(?:https?:\/\/|www\.)\S+|#[\p{L}\p{M}\d_]+/giu,'')
  .replace(/\s*[-–—|:•]*\s*konspirace pod lupou\s*[-–—|:•]*/gi,' ')
  .replace(/\s+/g,' ').trim().slice(0,limit);

function normalize(row, edit = {}) {
  const {id,publishedAt,seconds} = row;
  const title = clean(edit.title || row.title,140);
  const description = clean(edit.description || row.description,240);
  if (!validId(id) || !title || !description || typeof publishedAt !== 'string' ||
      !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(publishedAt) ||
      !Number.isFinite(Date.parse(publishedAt)) || Date.parse(publishedAt)>Date.now() ||
      !Number.isInteger(seconds) || seconds<1 || seconds>90) return null;
  const thumbnails = sizes.filter(size => row.thumbnails?.includes(size));
  return {id,title,description,publishedAt,seconds,thumbnails};
}
function ordered(rows) {
  return rows.sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt) || a.id.localeCompare(b.id));
}
// The upstream must attest actual YouTube availability, not just a scheduled post.
function merge(previous, records) {
  const videos = new Map(previous.map(row=>[row.id,row]));
  const removed = new Set();
  for (const row of records) {
    if (row.project!=='dolozeno' || row.slot!=='evening' || row.series!=='konspiracy_debunk' ||
        row.platform!=='youtube' || row.channelId!==channel || !validId(row.id)) continue;
    if (['private','removed','deleted','unlisted'].includes(row.visibility)) {
      removed.add(row.id);
      continue;
    }
    if (row.state!=='confirmed' || row.visibility!=='public') continue;
    const video = normalize(row);
    if (video) videos.set(row.id,video);
  }
  for (const id of removed) videos.delete(id);
  return ordered([...videos.values()]);
}

async function saveCovers(video, dir) {
  const cached = [];
  for (const size of sizes) {
    const filename = path.join(dir,video.id+'-'+size+'.jpg');
    if (!fs.existsSync(filename)) {
      try {
        const res = await fetch('https://i.ytimg.com/vi/'+video.id+'/'+size+'.jpg',
          {redirect:'error',signal:AbortSignal.timeout(6000)});
        if (!res.ok || !res.headers.get('content-type')?.startsWith('image/jpeg')) continue;
        const bytes = Buffer.from(await res.arrayBuffer());
        if (bytes.length<1024 || bytes.length>5000000 || bytes.readUInt16BE(0)!==0xffd8) continue;
        fs.writeFileSync(filename,bytes);
      } catch { continue; }
    }
    cached.push(size);
    if (cached.length>=2 && ['hqdefault','mqdefault'].includes(size)) break;
    if (size==='maxresdefault' && fs.existsSync(path.join(dir,video.id+'-hqdefault.jpg'))) {
      cached.push('hqdefault');
      break;
    }
  }
  video.thumbnails = cached;
}

// Public Atom entries verify publication on @Dolo-p8g. Membership always
// comes from the reviewed IDs or the confirmed series source, never a title.
function channelDates(xml) {
  const dates = new Map();
  for (const [,entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const published = entry.match(/<published>([^<]+)<\/published>/)?.[1];
    if (id && entry.includes('<yt:channelId>'+channel+'</yt:channelId>') &&
        entry.includes('href="https://www.youtube.com/shorts/'+id+'"') &&
        Number.isFinite(Date.parse(published))) dates.set(id,new Date(published).toISOString());
  }
  return dates;
}
async function recent() {
  const res = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id='+channel,
    {signal:AbortSignal.timeout(8000)});
  if (!res.ok) throw Error('YouTube feed není dostupný.');
  return channelDates(await res.text());
}
async function sourceRows(url,token) {
  if (!url) return [];
  const source = new URL(url);
  if (source.protocol!=='https:') throw Error('Zdroj série vyžaduje HTTPS.');
  const response = await fetch(source,{headers:token?{Authorization:'Bearer '+token}:{},
    signal:AbortSignal.timeout(15000),redirect:'error'});
  if (!response.ok) throw Error('Zdroj série neodpověděl.');
  const records = await response.json();
  if (!Array.isArray(records)) throw Error('Chybný formát série.');
  return records;
}

async function refresh(url, token, dir=directory) {
  const records = await sourceRows(url,token);
  const dates = await recent().catch(()=>new Map());
  const file = path.join(dir,'videos.json');
  const videos = merge(JSON.parse(fs.readFileSync(file,'utf8')),records);
  let verified = 0;
  for (const video of videos) {
    const date = dates.get(video.id);
    if (date) {
      verified++;
      if (Date.parse(video.publishedAt)!==Date.parse(date)) video.publishedAt=date;
    }
    await saveCovers(video,dir);
  }
  ordered(videos);
  console.log('Doloženo CZ @Dolo-p8g — shod s veřejnými Shorts: '+verified+', dílů v sérii: '+videos.length);
  fs.writeFileSync(file+'.tmp',JSON.stringify(videos,null,2)+'\n');
  fs.renameSync(file+'.tmp',file);
}

function catalogue(rows, edits, output) {
  const unique = new Map();
  const dest = path.join(output,'serie');
  fs.mkdirSync(dest,{recursive:true});
  const wanted = new Set();
  for (const row of rows) {
    const edit = edits[row.id] || {};
    const video = normalize(row,edit);
    if (!video) continue;
    const images = [];
    for (const size of video.thumbnails) {
      const name = video.id+'-'+size+'.jpg';
      if (!fs.existsSync(path.join(directory,name))) continue;
      wanted.add(name);
      fs.copyFileSync(path.join(directory,name),path.join(dest,name));
      images.push('/serie/'+name);
    }
    unique.set(video.id,{...video,thumbnails:images,
      position:Math.max(0,Math.min(100,Number.isFinite(edit.position)?edit.position:50))});
  }
  for (const name of fs.readdirSync(dest)) {
    if (/^[\w-]{11}-(maxres|sd|hq|mq)default\.jpg$/.test(name) && !wanted.has(name))
      fs.unlinkSync(path.join(dest,name));
  }
  return ordered([...unique.values()]);
}
module.exports={merge,refresh,catalogue,channelDates,recent};
if (require.main===module) {
  refresh(process.env.DOLOZENO_SERIES_URL,process.env.DOLOZENO_SERIES_TOKEN)
    .catch(()=>{console.warn('Série nedostupná, používám poslední uložený seznam.');});
}
