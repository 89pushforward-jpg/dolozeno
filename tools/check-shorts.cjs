// Review queue only. The public channel has no LEAF publication flags.
const {recent} = require('./series-source.cjs');
const {json} = require('./model.cjs');
async function check() {
  const dates = await recent();
  if (!dates.size) throw Error('Feed neobsahuje ověřitelné Shorts.');
  const associated = new Set(Object.values(json('content/article-shorts.json').articles).flat().map(v=>v.id));
  const series = new Set(json('content/serie/videos.json').map(v=>v.id));
  let missing = 0;
  for (const [id,date] of dates) {
    if (associated.has(id) || series.has(id)) continue;
    console.log(date+'  https://www.youtube.com/shorts/'+id);
    missing++;
  }
  console.log('Čerstvé Shorts: '+dates.size+', k redakční kontrole: '+missing+'. Starší videa prověřte na záložce Shorts.');
}
check().catch(e=>{console.error('Kontrola se nezdařila:',e.message);process.exitCode=1});
