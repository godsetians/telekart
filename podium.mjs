import {colors,seconds} from './race-core.mjs';

export function lightsAt(elapsed,confirmed){
 if(elapsed>=0)return confirmed?'go':'check';
 return Math.max(0,6-Math.ceil(-elapsed));
}
export function showLights(el,elapsed,confirmed){
 const step=lightsAt(elapsed,confirmed);
 const label=step==='go'?'¡Salida!':step==='check'?'Confirmando salida…':step===0?'Prepárate · '+Math.ceil(-elapsed)+' s':String(Math.ceil(-elapsed));
 if(!el.hidden&&el.lastElementChild.textContent===label)return;
 el.hidden=false;
 el.classList.toggle('go',step==='go');
 el.lastElementChild.textContent=label;
 [...el.querySelectorAll('i')].forEach((lamp,i)=>lamp.classList.toggle('lit',step==='go'||i<step));
}
export function podium(root,racers){
 root.replaceChildren();
 for(const [i,r] of racers.slice(0,3).entries()){
   const step=document.createElement('div');
   step.className='step rank'+(i+1);step.style.setProperty('--color',colors[r.color]);
   for(const [tag,text] of [['strong',r.nick],['span','#'+r.number+' · '+r.laps.length+' v'],['b',String(i+1)]]){
     const e=document.createElement(tag);e.textContent=text;step.append(e);
   }
   root.append(step);
 }
}
// El PNG se crea en el teléfono con la clasificación y el trazado relativo.
export function card(state,me,demo){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
 const c=canvas.getContext('2d'),red='#ff314a',muted='#b9bbc3';
 function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function label(value,x,y,size,fill='#fff',style='bold',width=930){
   c.fillStyle=fill;c.font=style+' '+size+'px Arial,sans-serif';c.fillText(String(value),x,y,width);
 }
 rect(0,0,1080,1350,'#0d0e11');rect(0,0,1080,17,red);
 c.save();c.transform(1,0,-.26,1,0,0);for(let i=0;i<3;i++)rect(97+25*i,81,15,40,red);c.restore();
 label('TELE',165,122,54,'#fff','italic 900');label('KART',305,122,54,red,'italic 900');
 c.textAlign='right';label(demo?'SIMULACIÓN':'RESULTADO',1008,117,25,muted);c.textAlign='left';
 rect(72,170,936,2,'#34363d');
 label(state.track,72,270,68,'#fff','italic 900');
 label(demo?'BIKARTS   /   RIVALES VIRTUALES':state.title,74,326,31,muted);
 const pos=state.racers.indexOf(me)+1;
 label('P'+pos,46,637,286,red,'italic 900',470);
 label(me.nick,72,747,70,'#fff','bold',448);
 label('KART  #'+me.number+'     /     '+state.racers.length+' PILOTOS',74,807,27,muted);
 const xs=state.path.map(p=>p[0]),ys=state.path.map(p=>p[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const scale=Math.min(403/(x1-x0||1),407/(y1-y0||1));
 const X=x=>779+(x-(x0+x1)/2)*scale,Y=y=>600-(y-(y0+y1)/2)*scale;
 c.beginPath();c.lineJoin='round';
 for(const [x,y] of state.path)c.lineTo(X(x),Y(y));
 c.closePath();c.strokeStyle='#fff';c.lineWidth=10;c.stroke();
 c.fillStyle=red;c.beginPath();c.arc(X(xs[0]),Y(ys[0]),14,0,Math.PI*2);c.fill();
 const stats=[['MEJOR VUELTA',seconds(me.best)],['VELOCIDAD MÁXIMA',me.max==null?'—':me.max.toFixed(1)+' km/h'],['VUELTAS',me.laps.length],['TIEMPO DE VUELTAS',me.laps.length?seconds(me.total):'—']];
 stats.forEach(([k,v],i)=>{
   const x=74+(i%2)*485,y=900+Math.floor(i/2)*186;
   rect(x,y,448,2,'#393a3f');label(k,x,y+52,25,muted);label(v,x,y+134,67,'#fff','italic 900',440);
 });
 rect(74,1282,932,4,red);return canvas;
}
export function saveCard(state,me,demo){
 card(state,me,demo).toBlob(blob=>{
   if(!blob)return;
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Telekart-'+(demo?'demo-':'')+'kart-'+me.number+'.png';
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 },'image/png');
}