#!/usr/bin/env node
/* Checks travel-lab/weekly.json before it is published.
   node travel-lab/check-weekly.js [new file] [file that is live now]
   The function weeklyCheck is the same one the lesson page runs: a file that fails it is ignored by the page. */
const fs=require('fs'),path=require('path'),WTAG={ko:'ko',ja:'ja',en:'en',es:'es',zh:'zh-CN',vi:'vi',th:'th',ms:'ms'},SOS={KR:'112 · 119',JP:'110 · 119',CN:'110 · 120',ES:'112',VN:'113 · 115',TH:'191 · 1669',MY:'999'};
function weeklyCheck(w){
 const bad=[],say=(p,x)=>{bad.push(p+': '+x)},str=(p,x,min=1,max=400)=>{if(typeof x!=='string'||x.length<min||x.length>max||x!==x.trim())say(p,'text missing, too long or padded');else if(/[<>&"`\\\u0000-\u001f]/.test(x))say(p,'character not allowed')};
 const five=(p,x,max)=>{if(!x||typeof x!=='object'||Object.keys(x).sort().join()!=='en,es,ja,ko,zh')return say(p,'needs ko, ja, en, es, zh');for(const k of Object.keys(x))str(p+'.'+k,x[k],1,max)};
 const date=(p,x)=>{if(!/^20\d\d-\d\d-\d\d$/.test(x)||Number.isNaN(Date.parse(x))||new Date(x+'T00:00:00Z').toISOString().slice(0,10)!==x)say(p,'bad date')};
 if(!w||w.v!==1||!Array.isArray(w.idioms)||!Array.isArray(w.issues)||!w.issues.length)return ['file: wrong shape'];
 date('updated',w.updated);if(w.idioms.length>999)say('idioms','more than 999');
 const seen=new Set();
 w.idioms.forEach((x,i)=>{const p='idioms['+i+']';if(!x||!['en','zh','ja','ko','es'].includes(x.lang))return say(p,'unknown lang');
  str(p+'.text',x.text,1,80);str(p+'.ex',x.ex,1,160);for(const k of ['rom','exRom'])str(p+'.'+k,x[k],/en|es/.test(x.lang)?0:1,/en|es/.test(x.lang)?0:260);five(p+'.mean',x.mean,140);five(p+'.exMean',x.exMean,200);date(p+'.added',x.added);
  const k=x.lang+x.text;if(seen.has(k))say(p,'twice');seen.add(k)});
 const ids=new Set();let last='9999-99';
 w.issues.forEach((s,n)=>{const q='issues['+n+']';if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(s?.id))return say(q,'bad id');if(s.id>=last)say(q,'newest issue goes first');last=s.id;date(q+'.date',s.date);
  if(!Array.isArray(s.places)||!s.places.length)return say(q,'no places');
  s.places.forEach((x,i)=>{const p=q+'.places['+i+']';if(!x||!/^[a-z0-9-]{3,40}$/.test(x.id)||ids.has(x.id))return say(p,'bad or repeated id');ids.add(x.id);
   if(!Object.hasOwn(WTAG,x.lang))say(p,'unknown lang');if(!Object.hasOwn(SOS,x.country))say(p,'country has no emergency number in the page');
   str(p+'.name',x.name,1,60);str(p+'.rom',x.rom,0,80);five(p+'.names',x.names,80);str(p+'.award.by',x.award?.by,3,80);if(!/^20\d\d(–20\d\d)?$/.test(x.award?.year))say(p,'award year');
   for(const k of ['why','do','stay'])five(p+'.'+k,x[k],400);date(p+'.checked',x.checked);
   if(!Array.isArray(x.phrases)||!x.phrases.length)say(p,'no phrase');else x.phrases.forEach((f,j)=>{str(p+'.phrases['+j+']',f?.text,1,80);str(p+'.rom',f?.rom,0,120);five(p+'.phrases['+j+'].mean',f?.mean,120);if(f?.clip!==undefined&&!/^w(0|[1-9]\d?)$/.test(f.clip))say(p,'bad clip')});
   if(!Array.isArray(x.sources)||!x.sources.length)say(p,'no source');else x.sources.forEach(f=>{str(p+'.source',f?.name,2,90);if(!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s<>&"'`\\]*)?$/i.test(f?.url))say(p,'bad link '+f?.url)})})});
 return bad
}
const load=f=>JSON.parse(fs.readFileSync(f,'utf8')),now=process.argv[2]||path.join(__dirname,'weekly.json'),old=process.argv[3];
let w,bad;try{w=load(now);bad=weeklyCheck(w)}catch(e){console.error('not readable: '+e.message);process.exit(1)}
/* each text must be in the script of its language */
const need={ko:/[가-힣]/,ja:/[ぁ-んァ-ヶ一-龯]/,zh:/[一-龯]/,en:/[A-Za-z]/,es:/[A-Za-z]/},not={ko:/[ぁ-んァ-ヶ]/,ja:/[가-힣]/,zh:/[가-힣ぁ-んァ-ヶ]/,en:/[가-힣ぁ-んァ-ヶ一-龯]/,es:/[가-힣ぁ-んァ-ヶ一-龯]/};
(function walk(x,p){if(!x||typeof x!=='object')return;
 if(!Array.isArray(x)&&Object.keys(x).sort().join()==='en,es,ja,ko,zh')for(const k in x){if(!need[k].test(x[k])&&!p.endsWith('.names'))bad.push(p+'.'+k+': not written in this language');if(not[k].test(x[k]))bad.push(p+'.'+k+': letters of another language')}
 else for(const k in x)walk(x[k],p?p+'.'+k:k)})(w,'');
if(old&&!bad.length){
 const o=load(old);
 if(w.updated<o.updated)bad.push('updated: older than the live file');
 /* learners' records point at an idiom by its position, so the list only ever grows at the end */
 o.idioms.forEach((x,i)=>{if(w.idioms[i]?.lang!==x.lang||w.idioms[i]?.text!==x.text)bad.push('idioms['+i+']: moved or changed, add new ones at the end')});
 const ids=new Set(w.issues.flatMap(s=>s.places.map(p=>p.id))),was=o.issues.flatMap(s=>s.places.map(p=>p.id));
 const gone=was.filter(i=>!ids.has(i));if(gone.length)console.log('places taken out: '+gone.join(', '));
 const a=w.idioms.length-o.idioms.length,b=[...ids].filter(i=>!was.includes(i)).length;console.log('new idioms '+a+', new places '+b);
 if(a>12||b>3)bad.push('too much for one week: at most 12 idioms and 3 places')
}
if(bad.length){console.error(bad.slice(0,40).join('\n'));console.error('problems: '+bad.length);process.exit(1)}
console.log('ok: '+w.idioms.length+' idioms, '+w.issues.length+' issue(s), '+w.issues.reduce((n,s)=>n+s.places.length,0)+' places, updated '+w.updated)
