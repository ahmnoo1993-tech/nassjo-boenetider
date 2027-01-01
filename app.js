[object Object]

// Ogeysiisyada salaadda: no local alarm is claimed while the page is closed.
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
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }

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
  } catch {
    // Continue with the notification even if storage is unavailable.
  }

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
