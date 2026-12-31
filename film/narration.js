"use strict";
/* Reads a film aloud, one part at a time, from the recording in voice/said. A copy of the generator's narration module; the parts of it that make new recordings are not used here. */
self.natural=(()=>{
const NAMES={Heart:'af_heart',Michael:'am_michael',Emma:'bf_emma',George:'bm_george'},LEAD=.35;   /* the sentence appears a moment before it is heard */
const mark={get(){try{return JSON.parse(localStorage.getItem('film-narrator'))||{n:0}}catch(e){return{n:0}}},set(n){try{localStorage.setItem('film-narrator',JSON.stringify({n,at:Date.now()}))}catch(e){}}};
/* made twice in a row and never finished: perhaps it was too much for the device together with a film being built, so the voice then waits until the film is ready (busy_). Four times: it is left alone for an hour. A page that was closed or left while it spoke does not count, and a tap on the speaker always tries again */
let busy_=()=>false;const lost=()=>{const m=mark.get();return Date.now()-m.at<36e5?m.n:0},weak=()=>lost()>=4||lost()>=2&&busy_();
let jot=()=>{};
/* one sound element for everything: a phone lets it play again and again once a tap has started it */
const au=new Audio();au.preload='auto';au.setAttribute('playsinline','');let open_=false;
const hush=(()=>{const n=800,b=new ArrayBuffer(44+n*2),d=new DataView(b),s=(o,t)=>[...t].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));s(0,'RIFF');d.setUint32(4,36+n*2,true);s(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,16000,true);d.setUint16(32,2,true);d.setUint16(34,16,true);s(36,'data');d.setUint32(40,n*2,true);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))})();
const unlock=()=>{if(open_||q&&!au.paused)return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}au.src=hush;au.play().then(()=>{open_=true}).catch(()=>{})};
/* ---------- where the sound comes from ---------- */
const bad=new Set(),done_=new Set(),made=new Map(),name=(v,lines)=>v+'|'+lines.join('\n');
const hash=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].slice(0,10).map(x=>x.toString(16).padStart(2,'0')).join('');
const recs=()=>recs.p??=fetch('voice/said/index.json').then(r=>r.ok?r.json():{}).catch(()=>{recs.p=null;return{}});
const shelf=()=>shelf.p??=new Promise(res=>{try{const r=indexedDB.open('film-voices',1);r.onupgradeneeded=()=>r.result.createObjectStore('parts');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);setTimeout(()=>res(null),2500)}catch(e){res(null)}});
const kept=(mode,f)=>shelf().then(d=>d&&new Promise(res=>{try{const t=d.transaction('parts',mode),r=f(t.objectStore('parts'));t.oncomplete=()=>res(r?.result);t.onabort=t.onerror=()=>res(null)}catch(e){res(null)}}));
/* keeps about the last fifteen films */
const tidy=()=>kept('readwrite',s=>{const r=s.getAllKeys();r.onsuccess=()=>{const c=s.count();c.onsuccess=()=>{if(c.result>240){let n=c.result-180;const cur=s.openCursor();const old=[];cur.onsuccess=()=>{const x=cur.result;if(x){old.push([x.value.at,x.key]);x.continue()}else old.sort((a,b)=>a[0]-b[0]).slice(0,n).forEach(o=>s.delete(o[1]))}}}};return null});
/* the recording of one film, all parts in one file */
const films=new Map(),film=f=>{if(!films.has(f)){const p=fetch('voice/said/'+f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{films.delete(f);return null});films.set(f,p);if(films.size>4)films.delete(films.keys().next().value)}return films.get(f)};
/* pieces are made in the order of the film, also when a sentence was corrected after the later pieces were already waiting */
const place_=new Map();
let worker=null,busy=null,left=false,line=[],n=0,rest=0;const speed=[];
const drop=()=>{worker?.terminate();worker=null};
const hire=()=>{if(worker)return worker;worker=new Worker('voice/worker.js',{type:'module'});worker.onmessage=e=>{const m=e.data;if(m.got){got=m.got;return}if(m.up){jot(`narrator up, files ${m.fetched} ms, start ${m.built} ms`);return}const j=busy;if(!j||m.id!==j.id)return;clearTimeout(j.stop);busy=null;
  if(m.error){jot('narrator failed '+m.error);j.rej(Error(m.error))}else{mark.set(0);speed.push(m.took/m.sec);jot(`made ${m.sec.toFixed(0)} s in ${m.took.toFixed(0)} s`);const blob=new Blob([m.wav],{type:'audio/wav'}),r={bytes:()=>m.wav.slice(0),url:URL.createObjectURL(blob),starts:m.starts,sec:m.sec};kept('readwrite',s=>s.put({wav:m.wav,starts:m.starts,sec:m.sec,at:Date.now()},j.key)).then(tidy);j.res(r)}next()};
 worker.onerror=e=>{const j=busy;busy=null;drop();jot('narrator broke '+(e.message||''));clearTimeout(j?.stop);j?.rej(Error('narrator'));const l=line;line=[];l.forEach(x=>x.rej(Error('narrator')))};return worker};
let got=0;
const leave=()=>{if(busy&&!left){left=true;mark.set(Math.max(0,mark.get().n-1))}},back_=()=>{if(busy&&left)mark.set(mark.get().n+1);left=false};
addEventListener('pagehide',leave);addEventListener('pageshow',back_);document.addEventListener('visibilitychange',()=>document.hidden?leave():back_());
const next=()=>{clearTimeout(rest);if(busy)return;if(!line.length){rest=setTimeout(function off(){if(busy||line.length)return;if(busy_())rest=setTimeout(off,45000);else drop()},45000);return}line.sort((a,b)=>b.now-a.now||(place_.get(a.key)??1e3)-(place_.get(b.key)??1e3));const j=busy=line.shift();if(document.hidden)left=true;else{left=false;mark.set(lost()+1)}try{hire().postMessage({id:j.id,voice:j.voice,lines:j.lines})}catch(e){busy=null;j.rej(e);return}j.stop=setTimeout(()=>{if(busy!==j)return;busy=null;drop();jot('narrator too slow');j.rej(Error('slow'));next()},240000)};
/* one part as sound. now: somebody is waiting for it */
function part(voice,lines,now){const key=name(voice,lines);let m=made.get(key);if(m){if(now){m.now=1;const j=line.find(j=>j.key===key);if(j)j.now=1}return m}
 m=(async()=>{const r=!bad.has(key)&&(await recs())[await hash(key).catch(()=>'')];if(r)try{const f=await film(r.f);if(f)return{bytes:()=>f.slice(r.o,r.o+r.n),url:URL.createObjectURL(new Blob([f.slice(r.o,r.o+r.n)],{type:'audio/mpeg'})),starts:r.s,sec:r.d,rec:true}}catch(e){}
  /* kept as plain bytes: an iPhone refuses to play a Blob that comes back from the store (NotSupportedError, 2026-12-31). Older entries are Blobs and are copied out */
  const k=await kept('readonly',s=>s.get(key));if(k){const b=k.wav||await k.blob?.arrayBuffer().catch(()=>null);if(b?.byteLength>44&&new DataView(b).getUint32(0)===0x52494646)return{bytes:()=>b.slice(0),url:URL.createObjectURL(new Blob([b],{type:'audio/wav'})),starts:k.starts,sec:k.sec,old:true};jot('kept sound was broken');await kept('readwrite',s=>s.delete(key))}
  if(weak())throw Error('weak');return new Promise((res,rej)=>{line.push({id:++n,key,voice,lines,res,rej,now:now||m?.now?1:0});next()})})();
 const mine=m;m.catch(()=>{if(made.get(key)===mine)made.delete(key)});m.then(()=>{if(made.get(key)===mine)done_.add(key)},()=>done_.delete(key));made.set(key,m);return m}
/* is it there at once? */
const there=async(voice,lines)=>{const key=name(voice,lines);return done_.has(key)&&made.has(key)||!bad.has(key)&&!!(await recs())[await hash(key).catch(()=>'')]||!!await kept('readonly',s=>s.getKey(key))};
/* all: every line of the film as {text,gap}. A long gap opens a new part */
const parts=all=>{const out=[];all.forEach((l,i)=>{if(!i||l.gap>=1000)out.push({from:i,lines:[],len:[]});out.at(-1).lines.push(l.text);out.at(-1).len.push(+l.len||0)});return out};
/* a chapter that is not recorded or kept as a whole is made in pieces of two or three sentences: the first one is there sooner, and a corrected sentence costs less */
const cuts=new Map(),cut=async(voice,all)=>{const out=[];for(const p of parts(all)){const N=p.lines.length,key=name(voice,p.lines);let whole=N<4||made.has(key);
  if(!whole){if(!cuts.has(key))cuts.set(key,!bad.has(key)&&!!(await recs())[await hash(key).catch(()=>'')]||!!await kept('readonly',s=>s.getKey(key)));whole=cuts.get(key)}
  const n=whole?1:Math.ceil(N/3);for(let c=0,at=0;c<n;c++){const to=at+Math.ceil((N-at)/(n-c));out.push({from:p.from+at,lines:p.lines.slice(at,to),len:p.len.slice(at,to),more:c<n-1});at=to}}return out};
let warming=0;
/* ---------- reading ---------- */
/* the silences are part of the sound itself. A sound that was stopped between two sentences and started again lost the first word of the next one on an iPhone (2026-12-31), and so did one that began with its first word */
const FRONT=.4,spaced=async(r,p,pace)=>{const key=pace+'|'+p.len.join();if(r.sp?.key===key)return r.sp;const b=r.bytes();let hz=24000,pcm;
 if(new DataView(b).getUint32(0)===0x52494646)pcm=new Int16Array(b,44,(b.byteLength-44)>>1);else{hz=48000;const d=(await new(self.OfflineAudioContext||self.webkitOfflineAudioContext)(1,1,hz).decodeAudioData(b)).getChannelData(0);pcm=new Int16Array(d.length);for(let i=0;i<d.length;i++)pcm[i]=Math.max(-32767,Math.min(32767,d[i]*32767))}
 const bits=[],starts=[];let n=0,at=0;const quiet=s=>{n+=Math.round(s*hz)};quiet(FRONT);r.starts.forEach((a,k)=>{const to=k+1<r.starts.length?Math.round((r.starts[k+1]-.3)*hz):pcm.length,shift=n/hz-at/hz;starts.push(a+shift);bits.push([n,pcm.subarray(at,to)]);n+=to-at;at=to;if(k+1<r.starts.length)quiet(rest_(p.len[k],(r.starts[k+1]-a)/pace)*pace)});
 const h=new DataView(new ArrayBuffer(44)),s=(o,t)=>[...t].forEach((c,i)=>h.setUint8(o+i,c.charCodeAt(0))),out=new Int16Array(n);for(const[o,d]of bits)out.set(d,o);s(0,'RIFF');h.setUint32(4,36+n*2,true);s(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,hz,true);h.setUint32(28,hz*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);s(36,'data');h.setUint32(40,n*2,true);
 if(r.sp)URL.revokeObjectURL(r.sp.url);return r.sp={key,url:URL.createObjectURL(new Blob([h.buffer,out.buffer],{type:'audio/wav'})),starts,sec:n/hz}};
/* how long to wait after line k, so that its picture has its time. sec: from its beginning to that of the next */
const rest_=(len,sec)=>Math.min(.7,Math.max(0,(len||0)-sec));
let q=null,rate=1,boost=1;const on={line(){},pos(){},state(){},wait(){},ready(){},lend(){}};
const end=(reason,code)=>{const z=q;if(!z)return;q=null;clearInterval(z.beat);clearTimeout(z.gap);clearInterval(z.slow);au.onended=null;au.pause();on.state({state:'idle',reason});for(const c of z.calls)reason==='completed'?c.res({playedMs:0}):c.rej({code:code||'stopped',reason:code?'':reason,message:z.why||''})};
const go=async z=>{if(q!==z)return;const l=z.lines[z.n];if(!l){end('completed');return}
 const i=+String(l.id).split(':')[1],ps=await cut(z.voice,z.all);if(q!==z)return;const x=ps.findLastIndex(p=>p.from<=i);let p=ps[x];if(!p){z.why='no part';end('error','upstream_error');return}
 const asked=Date.now();z.slow=setInterval(()=>{if(q===z)on.wait((Date.now()-asked)/1000)},900);let r=null;
 /* another voice was chosen and is not made yet: the one that is there goes on speaking, and the new one takes over at the next piece */
 let lend=null;if(!await there(z.voice,p.lines))for(const v of Object.values(NAMES)){if(v===z.voice)continue;const qs=await cut(v,z.all),y=qs.findLastIndex(p=>p.from<=i);if(qs[y]&&await there(v,qs[y].lines)){lend={v,p:qs[y],x:y};break}}if(q!==z){clearInterval(z.slow);return}
 clear(new Set(ps.map(p=>name(z.voice,p.lines))));if(lend){const to=lend.p.from+lend.p.lines.length,next_=ps.findIndex(a=>a.from+a.lines.length>to);if(next_>=0)part(z.voice,ps[next_].lines,1).catch(()=>{});p=lend.p;on.lend()}
 const got_=part(lend?lend.v:z.voice,p.lines,1);
 /* the film went on without the voice: it is told as soon as a piece of this chapter is there, and the voice joins at the next sentence */
 if(!lend)for(let c=x;ps[c];c++){const a=ps[c];part(z.voice,a.lines,c===x).then(()=>{if(q!==z)on.ready({id:l.id,from:a.from,to:a.from+a.lines.length-1})},()=>{});if(!a.more)break}
 for(const a of ps.slice(x+1))part(z.voice,a.lines).catch(()=>{});
 try{r=await got_}catch(e){z.why=e.message}clearInterval(z.slow);if(q!==z)return;if(!r){end('error','upstream_error');return}const w=await spaced(r,p,rate).catch(e=>{jot('silences left out '+e.name);return r});if(q!==z)return;
 const play=()=>{if(q!==z)return;if(z.held){z.due=play;return}let k=i-p.from;const last=p.from+p.lines.length;au.src=w.url;au.defaultPlaybackRate=au.playbackRate=rate*boost;const span_=k=>((k+1<w.starts.length?w.starts[k+1]:w.sec)-w.starts[k])/rate,tail_=k=>k+1<p.lines.length?0:1;au.preservesPitch=true;
  const from=k?Math.max(0,w.starts[k]-.3):0;if(from){const seek=()=>{if(q!==z||au.src!==w.url||Math.abs(au.currentTime-from)<.3)return;try{au.currentTime=from}catch(e){}};au.readyState?seek():au.addEventListener('loadedmetadata',seek,{once:true});au.addEventListener('playing',seek,{once:true})}
  const say=()=>{const l=z.lines[z.n];if(l)on.line({line:z.n,id:l.id,sec:Math.max(span_(k)+tail_(k),p.len[k]||0)})};say();
  z.beat=setInterval(()=>{if(q!==z||z.held)return;
   if(au.paused)return;const t=au.currentTime;
   while(k+1<w.starts.length&&t>=w.starts[k+1]-LEAD*rate&&z.lines[z.n+1]){k++;z.n++;settle(z);say()}if(t>=w.starts[k])on.pos({ms:Math.max(1,(t-w.starts[k])*1000),line:z.n,id:z.lines[z.n].id})},60);
  au.onended=()=>{if(q!==z)return;clearInterval(z.beat);while(z.lines[z.n]&&+String(z.lines[z.n].id).split(':')[1]<last)z.n++;settle(z);if(!z.lines[z.n]){end('completed');return}z.gap=setTimeout(()=>go(z),(350+1000*rest_(p.len[k],span_(k)+1))/boost)};
  z.gap=setTimeout(()=>{if(q!==z)return;if(z.held){z.due=start;return}start()},60)};
 const start=()=>{if(q!==z)return;au.play().then(()=>{open_=true}).catch(e=>{if(q===z&&e.name==='NotAllowedError'){z.why=e.message;end('no_gesture','no_gesture')}else if(q===z&&e.name!=='AbortError'){
   /* a sound that does not play is thrown away and made again, once */
   if(!r.again){jot('sound refused '+e.name+', made again');clearInterval(z.beat);const key=name(lend?lend.v:z.voice,p.lines);made.delete(key);bad.add(key);kept('readwrite',s=>s.delete(key)).then(()=>{part(lend?lend.v:z.voice,p.lines,1).then(x=>{x.again=true},()=>{});if(q===z)go(z)});return}
   z.why=e.name;end('error','upstream_error')}})};
 play()};
const settle=z=>{while(z.calls[0]&&z.calls[0].at<=z.n&&z.calls.length>1)z.calls.shift().res({playedMs:0})};
const put=l=>new Promise((res,rej)=>{q.lines.push(...l);q.calls.push({at:q.lines.length,res,rej})});
/* the whole narration as one sound, for a film that is saved as a file: when every line begins, and the samples */
const track=async(all,who,tell_=()=>{},off=()=>false)=>{const RATE=48000,ps=await cut(NAMES[who]||NAMES.Heart,all),ctx=new(self.OfflineAudioContext||self.webkitOfflineAudioContext)(1,RATE,RATE),marks=[],bits=[];let at=.6;
 for(let i=0;i<ps.length;i++){const p=ps[i],get=()=>part(NAMES[who]||NAMES.Heart,p.lines,1).then(r=>ctx.decodeAudioData(r.bytes()).then(b=>[r,b]));if(off())throw Error('stopped');let r,b;try{[r,b]=await get()}catch(e){if(e.message==='weak')throw e;const key=name(NAMES[who]||NAMES.Heart,p.lines);made.delete(key);bad.add(key);[r,b]=await get()}
  const d=b.getChannelData(0);let from=0,add=0;p.lines.forEach((_,k)=>{const last=k+1>=p.lines.length;marks.push([Math.max(0,at+add+r.starts[k]-(k?.1:LEAD)),p.from+k]);const cut=last?b.duration:r.starts[k+1]-.3;bits.push([at+add+from,d.subarray(Math.round(from*RATE),Math.round(cut*RATE))]);from=cut;add+=rest_(p.len[k],(last?r.sec:r.starts[k+1])-r.starts[k]+(last?1:0))});at+=b.duration+add+(p.more?.35:.75);tell_((i+1)/ps.length)}
 const sec=at+1.2,pcm=new Float32Array(Math.ceil(sec*RATE));for(const[a,d]of bits)pcm.set(d,Math.round(a*RATE));return{marks,sec,sound:{pcm,rate:RATE}}};
addEventListener('click',unlock,true);addEventListener('touchend',unlock,true);
/* the narrator is fetched and started while the film is still being thought out, so that its first sentence does not wait for that */
const early=()=>{if(!weak()&&!busy)try{hire().postMessage({})}catch(e){}};
/* pieces that nobody waits for and that do not belong to this film are left out */
const clear=keep=>{let n=0;place_.clear();for(const k of keep)place_.set(k,n++);line=line.filter(j=>{if(j.now||keep.has(j.key))return true;made.delete(j.key);j.rej(Error('old'));return false})};
return{track,early,can:()=>!!(self.Worker&&self.WebAssembly&&self.crypto?.subtle),again:()=>mark.set(0),lost,building:f=>{busy_=f},own:true,natural:true,log:f=>{jot=f},names:()=>Object.keys(NAMES),wake:unlock,
 warm(all,who){const mine=++warming,v=NAMES[who]||NAMES.Heart;cut(v,all).then(ps=>{if(mine!==warming)return;clear(new Set(ps.map(p=>name(v,p.lines))));for(const p of ps)part(v,p.lines).catch(()=>{})})},
 speak(l,o){if(q)end('replaced');rate=o?.rate||1;q={lines:[],n:0,calls:[],all:o.all,voice:NAMES[o.who]||NAMES.Heart};const p=put(l);on.state({state:'starting'});go(q);return p},add(l,o){if(!q)return this.speak(l,o);q.all=o.all;return put(l)},
 stop:async()=>end('stopped'),pause:async()=>{if(q){q.held=true;au.pause()}},resume:async()=>{const z=q;if(!z)return;z.held=false;const d=z.due;z.due=null;if(d)d();else if(au.src&&au.src!==hush&&z.beat&&!au.ended)au.play().catch(()=>{})},setRate:async x=>{rate=x;au.playbackRate=x*boost},boost(x){boost=x;au.playbackRate=rate*x},active:()=>!!q,onLine:f=>{on.line=f},onPosition:f=>{on.pos=f},onState:f=>{on.state=f},onWait:f=>{on.wait=f},onReady:f=>{on.ready=f},onLend:f=>{on.lend=f},now:()=>q&&!au.paused&&au.currentTime>0&&q.beat?q.lines[q.n]?.text||'':''}})();
