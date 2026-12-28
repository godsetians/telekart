import {colors} from './race-core.mjs';
export function drawTrack(canvas,path,racers){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!path.length)return;
 const z=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(w*z)||canvas.height!==Math.round(h*z)){canvas.width=Math.round(w*z);canvas.height=Math.round(h*z)}
 const g=canvas.getContext('2d');g.setTransform(z,0,0,z,0,0);g.clearRect(0,0,w,h);
 const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
 const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
 const k=Math.min((w-44)/(r-l||1),(h-42)/(t-b||1));
 const X=x=>w/2+(x-(r+l)/2)*k,Y=y=>h/2-(y-(b+t)/2)*k;
 const size=Math.min(w,h)<190?6:10;
 g.lineCap='round';g.lineJoin='round';
 g.beginPath();path.forEach(([x,y])=>g.lineTo(X(x),Y(y)));g.closePath();
 for(const [color,width] of [['#555960',size+2],['#24262b',size]]){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 g.strokeStyle='#ffffff78';g.lineWidth=1;g.setLineDash([3,5]);g.stroke();g.setLineDash([]);
 g.save();g.translate(X(path[0][0]),Y(path[0][1]));
 for(let j=0;j<4;j++)for(let i=0;i<2;i++){g.fillStyle=(i+j)%2?'#111':'#fff';g.fillRect(i*4-4,j*4-8,4,4)}
 g.restore();
 const placed=[];
 const visible=racers.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.online).sort((p,q)=>Number(q.own)-Number(p.own));
 for(const p of visible){
   let x=X(p.x),y=Y(p.y),a=0;
   const radius=size+1,near=()=>placed.some(point=>Math.hypot(x-point[0],y-point[1])<2*radius+3);
   while(near()&&a<40){
     const angle=a*2.4,offset=(2*radius+4)*(1+Math.floor(a/8));
     x=Math.max(radius+1,Math.min(w-radius-1,X(p.x)+offset*Math.sin(angle)));
     y=Math.max(radius+1,Math.min(h-radius-1,Y(p.y)+offset*Math.cos(angle)));a++;
   }
   if(a){g.beginPath();g.moveTo(X(p.x),Y(p.y));g.lineTo(x,y);g.lineWidth=1;g.strokeStyle='#ffffff70';g.stroke()}
   placed.push([x,y]);
   g.save();g.translate(x,y);g.fillStyle=colors[p.color];g.lineWidth=2;g.strokeStyle=p.own?'white':'#101115';g.beginPath();
   if(p.own){
     g.rotate(p.heading||0);g.scale(radius/10,radius/10);
     g.moveTo(0,-16);g.lineTo(11,12);g.lineTo(0,7);g.lineTo(-11,12);g.closePath();
   }else g.arc(0,0,radius,0,Math.PI*2);
   g.fill();g.stroke();
   if(!p.own){g.textAlign='center';g.textBaseline='middle';g.font='900 '+(size+1)+'px Arial';g.fillStyle='#08090a';g.fillText(p.number,0,1)}
   g.restore();
 }
}
export function scoreboard(parent,racers){
 parent.replaceChildren();
 for(const [i,p] of racers.entries()){
   const row=document.createElement('div');row.className='standing'+(p.own?' self':'');
   row.style.setProperty('--pilot',colors[p.color]);
   for(const label of ['P'+(i+1),'#'+p.number,p.nick,p.laps.length+' v',p.v==null?'—':Math.round(p.v)+' km/h']){
     const cell=document.createElement('span');cell.textContent=label;row.append(cell);
   } parent.append(row);
 }
}