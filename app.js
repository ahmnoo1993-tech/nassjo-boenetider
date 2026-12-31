const prayerOrder=[["Fajr","Fajr"],["Dhuhr","Dhuhr"],["Asr","Asr"],["Maghrib","Maghrib"],["Isha","Isha"]];
const monthNames=["Janaayo","Febraayo","Maarso","Abriil","Maajo","Juun","Luuliyo","Agoosto","Sebteembar","Oktoobar","Nofeembar","Diseembar"];
let schedule=[];
const el=id=>document.getElementById(id);
function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function monthLabel(k){const [y,m]=k.split("-").map(Number);return `${monthNames[m-1]} ${y}`}
function parseTime(date,value){const [h,m]=value.split(":").map(Number);const d=new Date(date+"T12:00:00");d.setHours(h,m,0,0);return d}
fetch("./data.json").then(r=>{if(!r.ok)throw Error("data.json lama helin");return r.json()}).then(data=>{
 schedule=data.sort((a,b)=>a.date.localeCompare(b.date));
 const months=[...new Set(schedule.map(x=>x.date.slice(0,7)))];
 const select=el("monthSelect");select.innerHTML=months.map(k=>`<option value="${k}">${monthLabel(k)}</option>`).join("");
 select.value=months[0]||"";select.addEventListener("change",renderMonth);
 renderToday();renderMonth();tick();setInterval(tick,1000);
}).catch(e=>{el("todayGrid").textContent="Jadwalka lama soo dejin karin.";el("countdown").textContent=e.message});
function renderToday(){
 const now=new Date(),key=dateKey(now),today=schedule.find(x=>x.date===key);
 el("todayDate").textContent=new Intl.DateTimeFormat("sv-SE",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
 el("clock").textContent=now.toLocaleTimeString("sv-SE",{hour:"2-digit",minute:"2-digit"});
 if(!today){el("todayGrid").innerHTML='<div class="loading">Waqtiyada salaadda maanta kuma jiraan jadwalka la daabacay.</div>';return}
 el("todayGrid").innerHTML=prayerOrder.map(([k,label])=>`<div class="prayer-row" data-prayer="${k}"><span class="prayer-name">${label}</span><strong class="prayer-time">${today.times[k]||"—"}</strong></div>`).join("");
}
function renderMonth(){const key=el("monthSelect").value;const rows=schedule.filter(x=>x.date.startsWith(key));el("monthTitle").textContent=monthLabel(key);el("monthRows").innerHTML=rows.map(x=>`<tr><td>${new Date(x.date+"T12:00:00").toLocaleDateString("sv-SE",{day:"2-digit",month:"short"})}</td>${prayerOrder.map(([k])=>`<td>${x.times[k]||"—"}</td>`).join("")}</tr>`).join("")}
function tick(){
 const now=new Date();el("clock").textContent=now.toLocaleTimeString("sv-SE",{hour:"2-digit",minute:"2-digit"});
 const today=schedule.find(x=>x.date===dateKey(now));if(!today){el("nextName").textContent="Jadwal maqan";el("nextTime").textContent="—";el("countdown").textContent="";return}
 let next=null,active=null;
 for(const [k,label] of prayerOrder){const t=parseTime(today.date,today.times[k]);if(t<=now)active=k;if(!next&&t>now)next={label,time:t}}
 document.querySelectorAll(".prayer-row").forEach(row=>{const k=row.dataset.prayer;row.classList.toggle("active",k===active);const name=row.querySelector(".prayer-name");name.innerHTML=prayerOrder.find(x=>x[0]===k)[1]+(k===active?'<span class="active-tag">HADDA</span>':"")});
 if(!next){el("nextName").textContent="Salaadihii maanta way dhammaadeen";el("nextTime").textContent="—";el("countdown").textContent="";return}
 el("nextName").textContent=next.label;el("nextTime").textContent=next.time.toLocaleTimeString("sv-SE",{hour:"2-digit",minute:"2-digit"});
 const ms=next.time-now,h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);el("countdown").textContent=`Waxaa ka harsan ${h} saac ${m} daqiiqo ${s} ilbiriqsi`;
}
