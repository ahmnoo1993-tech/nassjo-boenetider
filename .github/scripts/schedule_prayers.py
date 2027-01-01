import datetime as dt
import hashlib
import json
import os
import sys
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Europe/Stockholm")
APP_ID = os.environ.get("ONESIGNAL_APP_ID", "7a5ab558-7a16-4705-94ef-5d304dc402fc")
API_KEY = os.environ.get("ONESIGNAL_REST_API_KEY")
SITE_URL = "https://ahmnoo1993-tech.github.io/nassjo-boenetider/"
PRAYERS = [
    ("Fajr", "Fajr"),
    ("Dhuhr", "Dhuhr"),
    ("Asr", "Asr"),
    ("Maghrib", "Maghrib"),
    ("Isha", "Isha"),
]

def main():
    if not API_KEY:
        raise RuntimeError("Missing GitHub secret: ONESIGNAL_REST_API_KEY")

    today = dt.datetime.now(TZ).date()
    data = json.loads(Path("data.json").read_text(encoding="utf-8"))
    day = next((item for item in data if item.get("date") == today.isoformat()), None)
    if not day:
        raise RuntimeError(f"No prayer timetable found in data.json for {today.isoformat()}")

    scheduled = 0
    for prayer, label in PRAYERS:
        value = day.get("times", {}).get(prayer)
        if not value:
            print(f"Skipping {prayer}: no time in data.json")
            continue

        hour, minute = map(int, value.split(":"))
        send_at = dt.datetime.combine(today, dt.time(hour, minute), TZ)
        if send_at <= dt.datetime.now(TZ):
            print(f"Skipping {prayer} {value}: time has already passed")
            continue

        # Stable UUID makes reruns safe: OneSignal will not send the same prayer twice.
        key_source = f"nassjo-boenetider:{today.isoformat()}:{prayer}"
        idempotency_key = str(uuid.uuid5(uuid.NAMESPACE_URL, key_source))
        payload = {
            "app_id": APP_ID,
            "target_channel": "push",
            "included_segments": ["Subscribed Users"],
            "headings": {"en": f"{label} – Nässjö Bönetider"},
            "contents": {
                "en": f"It's time for {label} prayer in Nässjö.",
                "so": f"Waa la gaaray waqtigii salaadda {label} ee Nässjö."
            },
            "url": SITE_URL,
            "send_after": send_at.isoformat(),
            "idempotency_key": idempotency_key
        }

        request = urllib.request.Request(
            "https://api.onesignal.com/notifications",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Key {API_KEY}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                result = json.loads(response.read().decode("utf-8"))
            if not result.get("id"):
                raise RuntimeError(f"OneSignal did not create {prayer} notification: {result}")
            print(f"Scheduled {prayer} for {send_at.isoformat()} (notification {result['id']})")
            scheduled += 1
        except urllib.error.HTTPError as error:
            details = error.read().decode("utf-8", errors="replace")
            # A duplicate idempotency request is safe; OneSignal reports a conflict.
            if error.code == 409:
                print(f"{prayer}: already scheduled (idempotent duplicate)")
                continue
            raise RuntimeError(f"OneSignal API error {error.code}: {details}") from error

    print(f"Finished. Scheduled {scheduled} prayer notification(s) for {today.isoformat()}.")

if __name__ == "__main__":
    main()
