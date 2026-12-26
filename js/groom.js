(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var login = $("#login"), desk = $("#desk"), edit = $("#edit"), list = $("#list"), status = $("#status");
  var FIELDS = ["day", "venue", "map", "startsAt", "program"];
  var signedIn = false;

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
  async function call(action) {
    status.textContent = "";
    if (!window.inviteApi.ready()) { status.textContent = "لوحة العريس غير مفعّلة بعد."; return; }
    busy(true);
    try {
      var body = { action: action, user: login.elements.user.value, pass: login.elements.pass.value };
      if (action === "save") FIELDS.forEach(function (f) { body[f] = edit.elements[f].value; });
      var res = await window.inviteApi.post(body);
      if (!res.ok) {
        status.textContent = res.error === "forbidden" ? "تحقق من اسم الدخول وكلمة المرور." : "تعذّر إتمام الطلب.";
        return;
      }
      if (!signedIn) {
        var info = Object.assign({}, window.INVITE, await window.inviteApi.info());
        FIELDS.forEach(function (f) { edit.elements[f].value = info[f] || ""; });
        signedIn = true; login.hidden = true; desk.hidden = false;
      }
      render(res.rows);
      if (action === "save") status.textContent = "تم تحديث تفاصيل الدعوة.";
    } catch (e) {
      status.textContent = "تعذّر الاتصال. حاول مجددًا.";
    } finally { busy(false); }
  }
  login.addEventListener("submit", function (e) { e.preventDefault(); call("read"); });
  edit.addEventListener("submit", function (e) { e.preventDefault(); call("save"); });
  $("#refresh").addEventListener("click", function () { call("read"); });
  $("#logout").addEventListener("click", function () {
    login.elements.pass.value = ""; signedIn = false; list.replaceChildren();
    desk.hidden = true; login.hidden = false; status.textContent = "";
  });
})();
