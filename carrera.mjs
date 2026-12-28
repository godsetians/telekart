import {showLights,podium,saveCard} from './podium.mjs';
import {colors,seconds,downloadResults} from './race-core.mjs';
import {drawTrack,scoreboard} from './map.mjs';
const $=id=>document.getElementById(id),text=(id,value)=>$(id).textContent=value;
const tag=(t,label)=>Object.assign(document.createElement(t),{textContent:label});
const show=(id,yes)=>$(id).hidden=!yes;
const url=new URL(location.href);
let invite=url.hash.slice(1),heat=url.searchParams.get('heat');
const demo=!invite&&!heat;
let selected,view,finished=false,lastPaint=0;
const root=document.documentElement;
function fullState(){
 const full=!!(document.fullscreenElement||document.webkitFullscreenElement||root.classList.contains('expanded'));
 const label=full?'Salir de pantalla completa':'Pantalla completa';
 $('full').setAttribute('aria-pressed',String(full));$('full').setAttribute('aria-label',label);$('full').title=label;
}
$('full').onclick=async()=>{
 try{
   if(root.classList.contains('expanded'))root.classList.remove('expanded');
   else if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   else if(root.requestFullscreen||root.webkitRequestFullscreen)await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
   else root.classList.add('expanded');
 }catch{if(!document.fullscreenElement)root.classList.add('expanded')}
 fullState();
};
for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,fullState);
function neighbor(id,r,me){
 const el=$(id);el.replaceChildren();
 if(!r){el.append(tag('strong',id==='ahead'?'Lideras':'Última posición'));return}
 const who=tag('span','#'+r.number+'  '+r.nick);who.className='who';who.style.setProperty('--pilot',colors[r.color]);
 const gap=Math.abs(r.score-me.score);
 const info=r.v==null?'Sin señal':Math.round(r.v)+' km/h';
 el.append(who,tag('em',info+' · '+(gap>=1?Math.floor(gap)+' v':(gap*100).toFixed(1)+' % de vuelta')));
}
function race(state){
 view=state;
 const {phase,racers,mode,goal,elapsed:t}=state;
 const me=racers.find(r=>r.own),i=racers.indexOf(me);
 if(!me)throw Error('No encontramos tu kart en esta tanda.');
 text('event',state.title+' · '+(demo?'6 pilotos':state.track));
 text('status',demo?'Simulación':({count:'Salida en '+Math.ceil(-t)+' s',pause:'En pausa',grid:'En parrilla',end:'Finalizada',live:!me.online?'Desconectado':me.v==null?'Sin señal GPS':'En línea'})[phase]);
 const signal=phase==='count'||(phase==='live'&&t<1.15);
 show('lights',signal);
 if(signal){
   for(const id of ['lobby','hud','end'])show(id,false);
   showLights($('lights'),t,phase==='live');return;
 }
 const waiting=phase==='grid';
 show('lobby',waiting);show('hud',!waiting&&phase!=='end');show('end',phase==='end');
 if(waiting){
   text('intro','Kart '+me.number+' · '+me.nick);
   text('lead','Esperando la salida');
   scoreboard($('grid'),racers);return;
 }
 if(phase==='end'){
   finished=true;
   text('finishTitle',demo?'Bikarts · rivales virtuales':state.title);
   podium($('podium'),racers);
   $('card').onclick=()=>saveCard(state,me,demo);
   $('rows').replaceChildren();
   racers.forEach((p,j)=>{
     const tr=document.createElement('tr');
     if(p.own)tr.className='self';
     for(const val of ['P'+(j+1),p.nick+' · #'+p.number,p.laps.length,seconds(p.best),p.laps.length?seconds(p.total):'—',p.max?.toFixed(1)??'—'])tr.append(tag('td',val));
     tr.children[1].style.color=colors[p.color];$('rows').append(tr);
   });
   $('save').onclick=()=>downloadResults(racers,demo);
   show('again',demo);show('replay',demo||!!me.run);
   $('replay').href=demo?'./demo.html#bikarts':'./visor.html?id='+encodeURIComponent(me.run)+'&repetir=1&seat=1&heat='+encodeURIComponent(heat);
   return;
 }
 text('place','P'+(i+1));text('count',' / '+racers.length);
 text('lap',me.laps.length+(me.finish?0:1));text('goal',mode==='laps'?' / '+goal:'');
 text('clockLabel',mode==='laps'?'Tiempo':'Restante');
 text('clock',seconds(mode==='laps'?t:Math.max(0,goal-t),true));
 text('best',seconds(me.best));text('current',seconds(me.finish?me.laps.at(-1):Math.max(0,t-me.total)));
 text('last',seconds(me.laps.at(-1)));text('max',me.max!=null?me.max.toFixed(1)+' km/h':'—');
 text('velocity',me.v==null?'—':Math.round(me.v));text('me','#'+me.number+' · '+me.nick);
 $('me').style.setProperty('--pilot',colors[me.color]);
 $('meter').style.setProperty('--v',Math.min(100,(me.v||0)/(demo?18:70)*100)+'%');
 neighbor('ahead',racers[i-1],me);neighbor('behind',racers[i+1],me);drawTrack($('track'),state.path,racers);
}
addEventListener('resize',()=>{if(view)race(view)});
async function simulate(){
 const {field,duration}=await import('./bikarts.mjs');
 show('transport',true);show('exit',true);
 let elapsed=-6,playing=true,stamp=performance.now();
 const seek=$('seek');seek.max=duration;text('total',seconds(duration,true));
 function draw(){
   seek.value=Math.max(0,elapsed);text('stamp',seconds(elapsed,true));text('pause',playing?'Pausar':'Continuar');
   show('transport',elapsed<duration);
   const state=field(Math.max(0,elapsed));
   if(elapsed<0){state.phase='count';state.elapsed=elapsed}
   race(state);
 }
 function move(t){elapsed=Math.min(duration,t);playing=playing&&elapsed<duration;stamp=performance.now();draw()}
 $('pause').onclick=()=>{playing=!playing;move(elapsed)};
 $('again').onclick=()=>{playing=true;move(-6)};
 $('skip').onclick=()=>move(duration);
 seek.oninput=()=>move(+seek.value);
 document.addEventListener('visibilitychange',()=>stamp=performance.now());
 function frame(now){
   if(playing&&!document.hidden&&now-lastPaint>=60){
     elapsed=Math.min(duration,elapsed+Math.max(0,now-stamp)/1000);stamp=lastPaint=now;playing=elapsed<duration;draw();
   }
   requestAnimationFrame(frame);
 }
 draw();requestAnimationFrame(frame);
}
function warn(msg){show('message',!!msg);text('message',msg)}
async function post(op,data){
 const r=await fetch('/api/telekart?op='+op,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Telekart':'1'},body:JSON.stringify(data),signal:AbortSignal.timeout(6500)});
 const result=await r.json();
 if(!r.ok)throw Object.assign(Error(result.error||'No se pudo conectar.'),{status:r.status});
 return result;
}
function enter(id){
 heat=id;invite='';history.replaceState(null,'','?heat='+encodeURIComponent(id));show('joinForm',false);
}
let lastChoices='',joining=false;
function options(data){
 text('event',data.title);text('status','Inscripción');show('lobby',true);show('joinForm',true);
 const signature=JSON.stringify(data.choices);
 if(lastChoices===signature)return;
 lastChoices=signature;
 if(!data.choices.some(k=>k.number===selected&&k.online))selected=null;
 $('confirm').disabled=!selected;
 $('choices').replaceChildren();
 if(!data.choices.length)$('choices').append(tag('p','No quedan karts libres.'));
 for(const k of data.choices){
   const b=tag('button','');b.type='button';b.disabled=!k.online;
   b.append(tag('b','#'+k.number),tag('span',k.online?'En línea':'Desconectado'));
   b.setAttribute('aria-pressed',String(k.number===selected));
   b.onclick=()=>{selected=k.number;lastChoices='';options(data)};
   $('choices').append(b);
 }
}
let polling=false,timer;
async function poll(){
 if(polling||joining||finished)return;
 polling=true;clearTimeout(timer);
 let delay=2300;
 try{
   if(heat){
     const sent=performance.now();
     const state=await post('board',{id:heat});
     lastPaint=performance.now();
     if(state.phase==='count'||state.phase==='live'){
       const lag=lastPaint-sent;
       if(lag>1800)throw Error('Actualizando señal');
       state.elapsed=(Number.isFinite(state.serverTime)&&Number.isFinite(state.startAt)?(state.serverTime-state.startAt)/1000:state.elapsed)+lag/2000;
     }
     warn('');race(state);
     delay=state.phase==='count'?Math.min(480,Math.max(110,-state.elapsed*950)):state.phase==='grid'?1500:state.phase==='live'&&state.elapsed<1.15?160:1000;
   }else{
     const data=await post('grid',{invite});
     if(heat||joining)return;
     if(data.joined){enter(data.joined);delay=1}else options(data);
   }
 }catch(e){
   show('lights',false);
   if(e.status===403){finished=true;show('lobby',false);show('hud',false);text('status','Sin acceso')}
   if(view&&!finished){show('hud',false);text('status','Sin conexión')}
   warn(e.status?e.message:'Sin conexión. Intentando reconectar…');
 }finally{polling=false;if(!finished)timer=setTimeout(poll,delay)}
}
$('joinForm').onsubmit=async e=>{
 e.preventDefault();if(!selected||joining)return;
 joining=true;$('confirm').disabled=true;warn('');
 try{const r=await post('join',{invite,nick:$('nick').value,number:selected});enter(r.joined)}
 catch(e){warn(e.message);lastChoices='';selected=null}
 finally{joining=false;poll()}
};
if(!demo)setInterval(()=>{
 if(document.hidden||!view)return;
 const delta=(performance.now()-lastPaint)/1000;
 if(view.phase==='count'&&!$('lights').hidden){
   if(delta>1.8){show('lights',false);text('status','Reconectando');return}
   const t=view.elapsed+delta;
   text('status',t>=0?'Verificando':'Salida en '+Math.ceil(-t)+' s');
   showLights($('lights'),t,false);return;
 }
 if(view.phase!=='live')return;
 if(!$('lights').hidden&&view.elapsed+delta>=1.15){show('lights',false);show('hud',true);drawTrack($('track'),view.path,view.racers)}
 if($('hud').hidden)return;
 if(delta>4){show('hud',false);text('status','Sin conexión');return}
 const me=view.racers.find(r=>r.own);
 const t=view.elapsed+delta;
 text('current',seconds(Math.max(0,t-me.total)));
 text('clock',seconds(view.mode==='laps'?t:Math.max(0,view.goal-t),true));
},100);
if(demo)simulate().catch(()=>warn('No se pudo iniciar la simulación. Recarga la página.'));
else poll();