const prayers=[['Fajr','Fajr'],['Dhuhr','Dhuhr'],['Asr','Asr'],['Maghrib','Maghrib'],['Isha','Isha']];
const monthNames=['Janaayo','Febraayo','Maarso','Abriil','Maajo','Juun','Luuliyo','Agoosto','Sebteembar','Oktoobar','Nofeembar','Diseembar'];
let schedule=[];
let selectedMonth='';
fetch('./data.json').then(r=>{if(!r.ok)throw new Error('data.json lama helin');return r.json()}).then(data=>{
  schedule=Array.isArray(data)?data:[];
  schedule.sort((a,b)=>a.date.localeCompare(b.date));
  if(!schedule.length)throw new Error('Jadwalku waa madhan yahay');
  const available=[...new Set(schedule.map(x=>x.date.slice(0,7)))];
  const todayKey=dateKey(new Date()).slice(0,7);
  selectedMonth=available.includes(todayKey)?todayKey:available[0];
  const select=document.getElementById('monthSelect');
  select.innerHTML=available.map(key=>{const [y,m]=key.split('-').map(Number);return `<option value="${key}">${monthNames[m-1]} ${y}</option>`}).join('');
  select.value=selectedMonth;
  select.addEventListener('change',()=>{selectedMonth=select.value;renderMonth()});
  render();
  setInterval(renderNext,1000);
}).catch(err=>{
  document.getElementById('todayGrid').textContent='Jadwalka lama soo dejin karin.';
  document.getElementById('countdown').textContent=err.message;
});
function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function monthLabel(key){const [y,m]=key.split('-').map(Number);return `${monthNames[m-1]} ${y}`}
function render(){
  const now=new Date();
  const today=schedule.find(x=>x.date===dateKey(now));
  document.getElementById('todayDate').textContent=new Intl.DateTimeFormat('sv-SE',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now);
  document.getElementById('todayGrid').innerHTML=today
    ?prayers.map(([key,label])=>`<div class="prayer"><span>${label}</span><strong>${today.times[key]}</strong></div>`).join('')
    :'<p class="no-schedule">Waqtiyada salaadda maanta kuma jiraan xogta la daabacay.</p>';
  renderMonth();
  renderNext();
}
function renderMonth(){
  const rows=schedule.filter(x=>x.date.startsWith(selectedMonth));
  const label=monthLabel(selectedMonth);
  document.getElementById('monthTitle').textContent=label;
  document.getElementById('heroMonth').textContent=`${label.toUpperCase()} · NÄSSJÖ, SWEDEN`;
  document.getElementById('heroDescription').textContent=`Jadwalka rasmiga ah ee bisha ${label}.`;
  document.getElementById('monthRows').innerHTML=rows.map(x=>`<tr><td>${new Date(x.date+'T12:00:00').toLocaleDateString('sv-SE',{day:'2-digit',month:'short'})}</td>${prayers.map(([k])=>`<td>${x.times[k]||'—'}</td>`).join('')}</tr>`).join('');
}
function renderNext(){
  if(!schedule.length)return;
  const now=new Date();
  let next=null;
  for(const row of schedule){
    const d=new Date(row.date+'T12:00:00');
    for(const [key,label] of prayers){
      const value=row.times?.[key];
      if(!value)continue;
      const [hh,mm]=value.split(':').map(Number);
      const t=new Date(d);t.setHours(hh,mm,0,0);
      if(t>now){next={label,time:t};break}
    }
    if(next)break;
  }
  document.getElementById('nextName').textContent=next?next.label:'Jadwalka xiga';
  if(!next){document.getElementById('nextTime').textContent='—';document.getElementById('countdown').textContent='';return}
  document.getElementById('nextTime').textContent=next.time.toLocaleTimeString('sv-SE',{hour:'2-digit',minute:'2-digit'});
  const ms=next.time-now,h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);
  document.getElementById('countdown').textContent=`Waxaa ka harsan ${h} saac ${m} daqiiqo ${s} ilbiriqsi`;
}
