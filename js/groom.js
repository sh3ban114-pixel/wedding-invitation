(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var login = $("#login"), desk = $("#desk"), edit = $("#edit"), list = $("#list"), status = $("#status");
  // Supabase يشترط صيغة بريد، فنكمل اسم الدخول بنطاق محجوز لا يستقبل رسائل
  function account(name) { return name.includes("@") ? name : name + "@groom.invalid"; }
  var FIELDS = ["day", "venue", "map", "startsAt", "program"];

  function el(tag, text) { var n = document.createElement(tag); n.textContent = text; return n; }
  function render(rows) {
    $("#totals").textContent = "تأكيدات الحضور · " + rows.filter(function (r) { return r.attending; }).length +
      "　 التهاني · " + rows.filter(function (r) { return r.message; }).length;
    list.replaceChildren.apply(list, rows.length ? rows.map(function (r) {
      var a = document.createElement("article");
      a.append(el("h3", r.name));
      if (r.attending) a.append(el("small", "أكّد الحضور"));
      a.append(el("p", r.message));
      return a;
    }) : [el("p", "هنا ستظهر أسماء ضيوفك وتهانيهم.")]);
  }
  function busy(on) {
    document.querySelectorAll("#login button, #refresh, #edit button").forEach(function (b) { b.disabled = on; });
  }
  function leave() {
    $("#code").textContent = "";
    window.inviteApi.logout();
    login.elements.pass.value = ""; list.replaceChildren();
    desk.hidden = true; login.hidden = false; status.textContent = "";
  }
  async function call(action) {
    status.textContent = "";
    if (!window.inviteApi.ready()) { status.textContent = "لوحة العريس غير مفعّلة بعد."; return; }
    busy(true);
    try {
      if (action === "login") {
        await window.inviteApi.login(account(login.elements.user.value.trim().toLowerCase()), login.elements.pass.value);
        var info = Object.assign({}, window.INVITE, await window.inviteApi.info());
        FIELDS.forEach(function (f) { edit.elements[f].value = info[f] || ""; });
      }
      if (action === "save") {
        var body = {};
        FIELDS.forEach(function (f) { body[f] = edit.elements[f].value; });
        await window.inviteApi.save(body);
      }
      render(await window.inviteApi.guests());
      if (action === "login") { login.elements.pass.value = ""; login.hidden = true; desk.hidden = false; }
      if (action === "save") status.textContent = "تم تحديث تفاصيل الدعوة.";
    } catch (e) {
      if (e.code === "forbidden") status.textContent = "تحقق من اسم الدخول وكلمة المرور.";
      else if (e.status === 401) { leave(); status.textContent = "انتهت الجلسة. سجّل الدخول من جديد."; }
      else status.textContent = e.status ? "تعذّر إتمام الطلب." : "تعذّر الاتصال. حاول مجددًا.";
    } finally { busy(false); }
  }
  login.addEventListener("submit", function (e) { e.preventDefault(); call("login"); });
  edit.addEventListener("submit", function (e) { e.preventDefault(); call("save"); });
  $("#refresh").addEventListener("click", function () { call("read"); });
  $("#keep").addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = this.querySelector("button"), note = $("#code");
    btn.disabled = true; note.textContent = "جارٍ التجهيز…";
    try {
      var rows = await window.inviteApi.guests(), code = window.vault.newCode();
      if (!rows.length) { note.textContent = "لا توجد ردود لحفظها بعد."; return; }
      var box = await window.vault.lock({ savedAt: new Date().toISOString(), rows: rows }, code);
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(box)], { type: "application/json" }));
      a.download = "data.json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
      var secret = el("b", code); secret.dir = "ltr";
      note.replaceChildren("الرقم السري لهذا الملف: ", secret, " — احفظه الآن، فلن يظهر مرة أخرى.");
    } catch (err) {
      if (err.status === 401) { leave(); status.textContent = "انتهت الجلسة. سجّل الدخول من جديد."; }
      else note.textContent = "تعذّر إنشاء الملف. حاول مجددًا.";
    } finally { btn.disabled = false; }
  });
  $("#logout").addEventListener("click", leave);
})();
