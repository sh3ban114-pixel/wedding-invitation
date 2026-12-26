(function () {
  "use strict";
  var $ = function (s, root) { return (root || document).querySelector(s); };
  var asset = function (p) { return new URL("assets/" + p, document.baseURI).href; };
  var reduced = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches; };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // التصميم المرسوم في صور البطاقة؛ إذا غيّر العريس القيم يظهر النص الجديد بدل الصورة.
  var ART = { day: "الثلاثاء، 04 شعبان 1448 هـ · 12 يناير 2027 م", venue: "قاعة الأفراح الذهبية بجدة" };
  var PIECES = [
    ["family", 27.01998, 3.07617, 49.08775, 9.0332, "أفراح آل الحسن"],
    ["prayer", 25.19548, 13.13477, 50.2172, 4.44336, "بارك الله لهما وبارك عليهما وجمع بينهما بخير"],
    ["welcome", 28.93136, 21.38672, 42.57168, 3.27148, "بكل الود والحب"],
    ["host", 29.36577, 24.95117, 43.26672, 3.27148, "تتشرف عائلة"],
    ["father", 28.3232, 28.32031, 43.87489, 3.85742, "حسين أحمد الحسن"],
    ["invite-revised", 27.54127, 33.05664, 44.91746, 2.49023, "بدعوتكم لحضور حفل زواج ابنهم"],
    ["name", 26.4987, 37.98828, 46.04692, 13.13477, "رمضان"],
    ["surname", 41.18158, 49.56055, 17.89748, 4.6875, "حسين الحسن"],
    ["will", 33.70982, 55.12695, 32.49348, 3.56445, "وذلك بمشيئة الله تعالى"],
    ["date", 28.93136, 59.66797, 41.78975, 9.375, "الثلاثاء 04 شعبان 1448 هـ، 12 يناير 2027 م"],
    ["venue", 29.10513, 69.92188, 41.70287, 9.42383, "قاعة الأفراح الذهبية بجدة"],
    ["flourish", 35.6212, 80.81055, 29.27889, 2.44141, ""],
    ["blessing", 26.67246, 84.61914, 46.1338, 5.37109, "والعاقبة لديكم بالأفراح"],
    ["contact", 32.75413, 91.65039, 35.01303, 2.19727, "للاستفسار 0577389680"]
  ];

  var info = Object.assign({}, window.INVITE);
  var opened = false;

  function mapHref() {
    if (/^https?:\/\//i.test(info.map || "")) return info.map;
    if (info.venue === ART.venue) return "https://maps.app.goo.gl/me5uMpiYRqQPf3fJ7";
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(info.venue);
  }

  /* الموسيقى */
  (function () {
    var box = $(".invitation-sound"), audio = $("audio", box), btn = $("button", box), label = $("span", btn);
    var ICON = {
      play: '<circle cx="8" cy="18" r="4"></circle><path d="M12 18V2l7 4"></path>',
      pause: '<rect x="14" y="3" width="5" height="18" rx="1"></rect><rect x="5" y="3" width="5" height="18" rx="1"></rect>'
    };
    function playing(on) {
      btn.setAttribute("aria-pressed", String(on));
      $("svg", btn).innerHTML = on ? ICON.pause : ICON.play;
      label.textContent = on ? "إيقاف الموسيقى" : "تشغيل الموسيقى";
    }
    function failed(on) {
      var note = $("small", box);
      if (!on) { if (note) note.remove(); return; }
      if (note) return;
      note = document.createElement("small");
      note.setAttribute("role", "status");
      note.textContent = "تعذّر التشغيل. اضغط للمحاولة مجددًا.";
      box.append(note);
    }
    audio.addEventListener("play", function () { playing(true); });
    audio.addEventListener("pause", function () { playing(false); });
    audio.addEventListener("ended", function () { playing(false); });
    audio.addEventListener("error", function () { failed(true); playing(false); });
    btn.addEventListener("click", async function () {
      failed(false);
      if (!audio.paused) { audio.pause(); return; }
      try {
        if (audio.error) audio.load();
        await audio.play();
      } catch (e) {
        if (e.name !== "AbortError") failed(true);
      }
    });
  })();

  /* التمرير السينمائي — يتوقف فور تدخل الزائر */
  var gliding = null;
  function glide(el) {
    if (!el) return;
    if (gliding) gliding.abort();
    el.focus({ preventScroll: true });
    if (reduced()) { el.scrollIntoView({ behavior: "instant" }); return; }
    var ctl = gliding = new AbortController();
    ["touchstart", "wheel", "keydown", "pointerdown"].forEach(function (ev) {
      window.addEventListener(ev, function () { ctl.abort(); }, { signal: ctl.signal, passive: true });
    });
    var from = window.scrollY;
    var to = Math.min(document.documentElement.scrollHeight - innerHeight, from + el.getBoundingClientRect().top);
    var ms = Math.min(1450, 780 + Math.abs(to - from) * 0.33), start = performance.now();
    requestAnimationFrame(function step(now) {
      if (ctl.signal.aborted) return;
      var t = Math.max(0, Math.min(1, (now - start) / ms));
      window.scrollTo({ top: from + (to - from) * t * t * t * (t * (t * 6 - 15) + 10), behavior: "instant" });
      if (t < 1) requestAnimationFrame(step); else ctl.abort();
    });
  }

  /* العد التنازلي */
  function tick() {
    var host = $("#clock");
    if (!host) return;
    var left = Date.parse((info.startsAt || "2027-01-12T00:00") + ":00+03:00") - Date.now();
    if (!Number.isFinite(left)) { host.replaceChildren(); return; }
    if (left <= 0) {
      if (!host.dataset.done) {
        host.dataset.done = "1";
        host.innerHTML = "<p>بارك الله لهما وجمع بينهما في خير</p>";
      }
      return;
    }
    if (!$(".wedding-clock", host)) {
      delete host.dataset.done;
      host.innerHTML = '<section class="wedding-clock"><p></p><div role="timer" aria-label="الوقت المتبقي للزواج">' +
        "<span><b></b>إجمالي الأيام</span><span><b></b>إجمالي الساعات</span><span><b></b>إجمالي الدقائق</span></div></section>";
    }
    $("p", host).textContent = info.startsAt ? "باقي على الحفل" : "باقي على يوم الزواج";
    var values = [Math.floor(left / 864e5), Math.floor(left / 36e5), Math.ceil(left / 6e4)];
    host.querySelectorAll("b").forEach(function (b, i) {
      var text = values[i].toLocaleString("ar-SA", { numberingSystem: "latn", useGrouping: true });
      if (b.textContent !== text) b.textContent = text;
    });
  }

  /* بطاقة الدعوة */
  function pieceContent(piece) {
    var id = piece[0], edited = "";
    if (id === "date" && info.day !== ART.day) edited = info.day;
    if (id === "venue" && info.venue !== ART.venue) edited = info.venue;
    var el = document.createElement(edited ? "span" : "img");
    if (edited) { el.className = "edited-art"; el.textContent = edited; }
    else { el.src = asset("invite/" + id + ".webp"); el.alt = piece[5]; }
    return el;
  }
  function buildCard() {
    var card = $(".invite-art");
    PIECES.forEach(function (p) {
      var id = p[0], el = document.createElement(id === "venue" || id === "contact" ? "a" : "div");
      el.className = "art-piece" + (["name", "family", "blessing"].includes(id) ? " gilded" : "");
      el.dataset.piece = id;
      el.style.cssText = "left:" + p[1] + "%;top:" + p[2] + "%;width:" + p[3] + "%;height:" + p[4] + "%";
      el.style.setProperty("--ink", 'url("' + asset("invite/" + id + ".webp") + '")');
      if (id === "venue") { el.target = "_blank"; el.rel = "noreferrer"; }
      if (id === "contact") el.href = "tel:0577389680";
      el.append(pieceContent(p));
      card.append(el);
    });
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
      var n = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.style.setProperty("--delay", Math.min(n++ * 95, 550) + "ms");
        en.target.classList.add("in-view");
        io.unobserve(en.target);
      });
    }, { threshold: 0.35 });
    card.querySelectorAll(".art-piece").forEach(function (el) { el.classList.add("awaiting"); io.observe(el); });
  }

  // من ظهر اليوم التالي للزواج بتوقيت مكة تتحول الدعوة إلى ذكرى:
  // يختفي ما عليه data-before ويظهر ما عليه data-after
  function showMemories() {
    var noon = Date.parse(String(info.startsAt || "").slice(0, 10) + "T12:00:00+03:00");
    var over = Date.now() >= noon + 864e5;
    document.querySelectorAll("[data-after]").forEach(function (n) { n.hidden = !over; });
    document.querySelectorAll("[data-before]").forEach(function (n) { n.hidden = over; });
  }
  // يعكس تفاصيل الحفل الحالية على الصفحة المفتوحة
  function applyInfo() {
    showMemories();
    if (!opened) return;
    PIECES.forEach(function (p) {
      if (p[0] === "date" || p[0] === "venue") $('[data-piece="' + p[0] + '"]').replaceChildren(pieceContent(p));
    });
    var venue = $('[data-piece="venue"]');
    venue.href = mapHref();
    venue.setAttribute("aria-label", "عرض " + info.venue + " في الخرائط");
    $(".venue-map-link").href = mapHref();
    var lines = (info.program || "").split("\n").filter(Boolean), box = $(".program");
    box.hidden = !lines.length;
    box.querySelectorAll("p").forEach(function (p) { p.remove(); });
    lines.forEach(function (line) { var p = document.createElement("p"); p.textContent = line; box.append(p); });
    tick();
  }

  /* تأكيد الحضور والتهنئة */
  function setupForm() {
    var form = $(".reply-sheet form"), name = $("#nm"), msg = $("#msg");
    var main = $(".primary-action", form), only = $(".message-only", form);
    var badge = $(".attended", form), status = $("[role=status]", form);
    var busy = false, attended = store.get("attended") === "1";
    name.value = store.get("guestName") || "";
    function refresh() {
      var has = !!msg.value.trim();
      badge.hidden = !attended;
      main.disabled = busy || (attended && !has);
      main.textContent = busy ? "جارٍ الحفظ…" : attended ? "إرسال التهنئة" : has ? "تأكيد حضوري وإرسال التهنئة" : "تأكيد حضوري";
      only.hidden = attended || !has;
      only.disabled = busy;
    }
    async function send(attending) {
      status.textContent = "";
      if (!name.value.trim() || (!attending && !msg.value.trim())) { status.textContent = "أدخل اسمك ونص التهنئة."; return; }
      if (!window.inviteApi.ready()) { status.textContent = "تسجيل الحضور غير مفعّل بعد."; return; }
      busy = true; refresh();
      try {
        var id = store.get("guestId") || crypto.randomUUID();
        store.set("guestId", id);
        await window.inviteApi.guest({ id: id, name: name.value, message: msg.value, attending: attending });
        store.set("guestName", name.value);
        if (attending) { store.set("attended", "1"); attended = true; }
        status.textContent = !attending ? "وصلت تهنئتك إلى رمضان باسمك."
          : msg.value.trim() ? "تم تأكيد حضورك ووصلت تهنئتك إلى رمضان." : "تم تأكيد حضورك. نسعد بلقائك!";
        msg.value = "";
      } catch (e) {
        status.textContent = "تعذّر الحفظ. حاول مرة أخرى.";
      } finally {
        busy = false; refresh();
      }
    }
    msg.addEventListener("input", refresh);
    form.addEventListener("submit", function (e) { e.preventDefault(); if (!busy) send(!attended); });
    only.addEventListener("click", function () { send(false); });
    refresh();
  }

  /* فتح الظرف */
  function open() {
    if (opened) { glide($(".portrait-stage")); return; }
    opened = true;
    $(".cinema").append($("#after-open").content.cloneNode(true));
    buildCard(); applyInfo(); setupForm();
    setInterval(tick, 1000);
    var note = document.createElement("div");
    note.className = "opened-note";
    note.innerHTML = "<span>دعوة خاصة</span>";
    $(".scene").insertBefore(note, $(".private-link"));
    $(".scene").classList.add("playing");
    $(".scroll-cue").addEventListener("click", function () { glide($(".art-section")); });
    $(".chapter-button").addEventListener("click", function () { glide($(".guestbook")); });
    setTimeout(function () {
      glide($(".portrait-stage"));
      $(".portrait-stage").classList.add("reveal");
    }, reduced() ? 0 : 3850);
  }
  $(".stamp").addEventListener("click", open);
  $(".film-open").addEventListener("click", open);

  showMemories();
  if (window.inviteApi.ready()) {
    window.inviteApi.info().then(function (data) { Object.assign(info, data); applyInfo(); }).catch(function () {});
  }
})();
