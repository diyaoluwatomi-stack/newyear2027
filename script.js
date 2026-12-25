(() => {
  const $ = (id) => document.getElementById(id);
  const fields = ["days", "hours", "minutes", "seconds"];
  let timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  // Convert an instant into the numeric UTC offset used by a time zone at that instant.
  function offsetAt(timestamp, zone) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date(timestamp));
    const values = Object.fromEntries(parts.map(p => [p.type, p.value]));
    const representedAsUTC = Date.UTC(
      Number(values.year), Number(values.month) - 1, Number(values.day),
      Number(values.hour), Number(values.minute), Number(values.second)
    );
    return representedAsUTC - Math.floor(timestamp / 1000) * 1000;
  }

  // Find the UTC instant corresponding to midnight on January 1 in the visitor's zone.
  function localNewYearInstant(year, zone) {
    const localMidnightAsUTC = Date.UTC(year, 0, 1, 0, 0, 0);
    let guess = localMidnightAsUTC;
    // Recalculate because the zone's offset can differ around daylight-saving changes.
    for (let i = 0; i < 4; i++) {
      guess = localMidnightAsUTC - offsetAt(guess, zone);
    }
    return guess;
  }

  function getLocalDate(now, zone) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, year: "numeric", month: "numeric", day: "numeric"
    }).formatToParts(now);
    return Object.fromEntries(parts.map(p => [p.type, Number(p.value)]));
  }

  function update() {
    const now = new Date();
    const local = getLocalDate(now, timeZone);
    const targetYear = local.month === 1 && local.day === 1
      ? local.year : local.year + 1;
    const target = localNewYearInstant(targetYear, timeZone);
    const remaining = Math.max(0, target - now.getTime());

    const values = [
      Math.floor(remaining / 86400000),
      Math.floor(remaining / 3600000) % 24,
      Math.floor(remaining / 60000) % 60,
      Math.floor(remaining / 1000) % 60
    ];
    fields.forEach((id, index) => {
      $(id).textContent = String(values[index]).padStart(2, "0");
    });

    if (remaining === 0) {
      $("message").textContent = "🎆 HAPPY NEW YEAR!";
    } else {
      $("message").textContent = "Something amazing is coming!";
    }
  }

  async function init() {
    // IP lookup can provide the visitor's time zone. If unavailable, use the device zone.
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const response = await fetch("https://ipapi.co/json/", {
        signal: controller.signal,
        cache: "no-store"
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error("Time-zone lookup unavailable");
      const data = await response.json();
      if (data.timezone && Intl.DateTimeFormat("en", { timeZone: data.timezone }).resolvedOptions()) {
        timeZone = data.timezone;
      }
    } catch (_) {
      // Keep the browser's time zone; the countdown still works without IP access.
    }

    $("timezone").textContent = `Your time zone: ${timeZone}`;
    update();
    setInterval(update, 1000);
  }

  init();
})();
