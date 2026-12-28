export const colors=['#ff4053','#31d9ff','#ffc349','#65ed91','#cd91ff','#ff823d','#fa80bf','#5997ff','#dcf648','#3ef2cc','#c6a673','#aaaaff'];
export function seconds(s,short=false){
  if(!Number.isFinite(s))return '—';
  const ms=Math.round(Math.max(0,s)*1000);
  return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+(short?'':'.'+String(ms%1000).padStart(3,'0'));
}
export function rank(list,mode){
  for(const p of list){
    p.best=p.laps.length?Math.min(...p.laps):null;
    p.total=p.laps.reduce((a,b)=>a+b,0);
    p.score=p.laps.length+(p.progress||0);
  }
  return list.sort((a,b)=>(mode==='qualifying'?((a.best??Infinity)-(b.best??Infinity)):0)||b.score-a.score||a.total-b.total||a.number-b.number);
}
export function resultsCSV(racers){
  const rows=[['Clasificación','Piloto','Kart','Vueltas','Tiempo de vueltas','Mejor vuelta','Tiempos por vuelta','Velocidad máxima (km/h)']];
  racers.forEach((p,i)=>rows.push([i+1,p.nick,p.number,p.laps.length,p.laps.length?seconds(p.total):'—',seconds(p.best),p.laps.map(s=>seconds(s)).join(' / '),p.max==null?'—':p.max.toFixed(1)]));
  return '\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n');
}
export function downloadResults(racers,demo=false){
  const file=new Blob([resultsCSV(racers)],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(file);
  a.download=demo?'Telekart-Bikarts-simulacion.csv':'Telekart-clasificacion.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}