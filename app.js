
const prayerOrder=[["Fajr","Fajr"],["Dhuhr","Dhuhr"],["Asr","Asr"],["Maghrib","Maghrib"],["Isha","Isha"]];
const monthNames=["Janaayo","Febraayo","Maarso","Abriil","Maajo","Juun","Luuliyo","Agoosto","Sebteembar","Oktoobar","Nofeembar","Diseembar"];
let schedule=[];
let lastRenderedDate="";
const el=id=>document.getElementById(id);

function dateKey(d){
 return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function monthLabel(k){
 const [y,m]=k.split("-").map(Number);
 return `${monthNames[m-1]} ${y}`;
}

function parseTime(date,value){
 if(!value || !/^\d{2}:\d{2}$/.test(value)) return null;
 const [h,m]=value.split(":").map(Number),d=new Date(date+"T12:00:00");
 d.setHours(h,m,0,0);
 return d;
}

function findDay(key){
 return schedule.find(x=>x.date===key);
}

function formatTime(d){
 return d.toLocaleTimeString("sv-SE",{hour:"2-digit",minute:"2-digit"});
}

fetch("./data.json").then(r=>{
 if(!r.ok)throw Error("data.json lama helin");
 return r.json();
}).then(data=>{
 schedule=data.sort((a,b)=>a.date.localeCompare(b.date));
 const months=[...new Set(schedule.map(x=>x.date.slice(0,7)))],select=el("monthSelect");
 select.innerHTML=months.map(k=>`<option value="${k}">${monthLabel(k)}</option>`).join("");
 const currentMonth=dateKey(new Date()).slice(0,7);
 select.value=months.includes(currentMonth)?currentMonth:(months[0]||"");
 select.addEventListener("change",renderMonth);
 renderToday();
 renderMonth();
 tick();
 setInterval(tick,1000);
}).catch(e=>{
 el("todayGrid").textContent="Jadwalka lama soo dejin karin.";
 el("countdown").textContent=e.message;
});

function renderToday(){
 const now=new Date(),key=dateKey(now),today=findDay(key);
 lastRenderedDate=key;
 el("todayDate").textContent=new Intl.DateTimeFormat("sv-SE",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
 el("clock").textContent=formatTime(now);

 if(!today){
  el("todayGrid").innerHTML='<div class="loading">Waqtiyada salaadda maanta kuma jiraan jadwalka la daabacay.</div>';
  return;
 }

 el("todayGrid").innerHTML=prayerOrder.map(([k,label])=>`<div class="prayer-row" data-prayer="${k}"><span class="prayer-name">${label}</span><strong class="prayer-time">${today.times[k]||"—"}</strong></div>`).join("");
}

function renderMonth(){
 const key=el("monthSelect").value,rows=schedule.filter(x=>x.date.startsWith(key));
 el("monthTitle").textContent=key?monthLabel(key):"";
 el("monthRows").innerHTML=rows.map(x=>`<tr><td>${new Date(x.date+"T12:00:00").toLocaleDateString("sv-SE",{day:"2-digit",month:"short"})}</td>${prayerOrder.map(([k])=>`<td>${x.times[k]||"—"}</td>`).join("")}</tr>`).join("");
}

function tick(){
 const now=new Date(),todayKey=dateKey(now);

 if(todayKey!==lastRenderedDate)renderToday();

 el("clock").textContent=formatTime(now);

 const today=findDay(todayKey);
 checkPrayerNotifications(now,today);
 let next=null,active=null;

 if(today){
  for(const [k,label] of prayerOrder){
   const t=parseTime(today.date,today.times[k]);
   if(!t)continue;
   if(t<=now)active=k;
   if(!next&&t>now)next={label,time:t};
  }
 }

 if(!next){
  const upcoming=[];
  for(const day of schedule){
   if(day.date<todayKey)continue;
   if(day.date===todayKey)continue;
   for(const [k,label] of prayerOrder){
    const t=parseTime(day.date,day.times[k]);
    if(t&&t>now)upcoming.push({label,time:t});
   }
  }
  upcoming.sort((a,b)=>a.time-b.time);
  next=upcoming[0]||null;
 }

 document.querySelectorAll(".prayer-row").forEach(row=>{
  const k=row.dataset.prayer;
  row.classList.toggle("active",k===active);
  const name=row.querySelector(".prayer-name");
  if(name)name.textContent=prayerOrder.find(x=>x[0]===k)[1];
 });

 if(!next){
  el("nextName").textContent="Jadwalka salaadda xigta lama hayo";
  el("nextTime").textContent="—";
  el("countdown").textContent="";
  return;
 }

 el("nextName").textContent=next.label;
 el("nextTime").textContent=formatTime(next.time);

 const ms=next.time-now,h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);
 el("countdown").textContent=`Waxaa ka harsan ${h} saac ${m} daqiiqo ${s} ilbiriqsi`;
}


// Ogeysiisyada salaadda: waxay shaqeeyaan marka boggu furan yahay.
const notificationsEnabled = () => {
  try { return localStorage.getItem("prayerNotifications") === "enabled"; }
  catch { return false; }
};

function setNotificationStatus(message, error=false) {
  const status = el("notificationStatus");
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("error", error);
}

async function getNotificationRegistration() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("Browser-kan ma taageerayo Service Worker.");
  }
  return navigator.serviceWorker.ready;
}

async function enablePrayerNotifications() {
  if (!("Notification" in window)) {
    setNotificationStatus("Browser-kan ma taageerayo ogeysiisyada.", true);
    return;
  }

  let permission = Notification.permission;
  if (permission === "default") permission = await Notification.requestPermission();

  if (permission !== "granted") {
    setNotificationStatus("Oggolaanshaha ogeysiiska lama helin. Ka hubi dejinta browser-ka.", true);
    return;
  }

  try {
    await getNotificationRegistration();
    localStorage.setItem("prayerNotifications", "enabled");
    setNotificationStatus("Waa la daaray. Ogeysiisyada waqtiga salaaddu waxay imanayaan inta boggu furan yahay.");
  } catch (error) {
    setNotificationStatus(error.message || "Ogeysiisyada lama daari karin.", true);
  }
}

async function testPrayerNotification() {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    setNotificationStatus("Marka hore riix ‘Daar ogeysiisyada’.", true);
    return;
  }
  try {
    const registration = await getNotificationRegistration();
    await registration.showNotification("Nässjö Bönetider", {
      body: "Tijaabada ogeysiiska way shaqaynaysaa.",
      icon: "./icon.svg",
      tag: "nassjo-prayer-test"
    });
    setNotificationStatus("Ogeysiiska tijaabada ah waa la diray.");
  } catch (error) {
    setNotificationStatus(error.message || "Tijaabada ogeysiisku way fashilantay.", true);
  }
}

async function notifyPrayerTime(prayer, key) {
  if (!notificationsEnabled() || !("Notification" in window) || Notification.permission !== "granted") return;
  const alertKey = `prayer-alert-${key}-${prayer}`;
  try {
    if (localStorage.getItem(alertKey) === "sent") return;
    localStorage.setItem(alertKey, "sent");
  } catch {}

  try {
    const registration = await getNotificationRegistration();
    await registration.showNotification(`Waqtiga salaadda ${prayer}`, {
      body: `Waxaa la gaaray waqtiga ${prayer} ee Nässjö.`,
      icon: "./icon.svg",
      tag: alertKey,
      data: { url: "./", prayer }
    });
  } catch (error) {
    console.warn("Prayer notification failed:", error);
  }
}

function checkPrayerNotifications(now, today) {
  if (!today || !notificationsEnabled()) return;
  for (const [prayer] of prayerOrder) {
    const prayerTime = parseTime(today.date, today.times[prayer]);
    if (prayerTime && now >= prayerTime && now < new Date(prayerTime.getTime() + 60000)) {
      notifyPrayerTime(prayer, today.date);
    }
  }
}

const enableNotificationsButton = el("enableNotifications");
const testNotificationButton = el("testNotification");
if (enableNotificationsButton) enableNotificationsButton.addEventListener("click", enablePrayerNotifications);
if (testNotificationButton) testNotificationButton.addEventListener("click", testPrayerNotification);

if ("Notification" in window && Notification.permission === "granted" && notificationsEnabled()) {
  setNotificationStatus("Ogeysiisyadu way daaran yihiin. Waxay shaqaynayaan inta boggu furan yahay.");
} else if ("Notification" in window && Notification.permission === "denied") {
  setNotificationStatus("Ogeysiisyada waa laga diiday browser-ka. Ka beddel dejinta site-ka.", true);
}
