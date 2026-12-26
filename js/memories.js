(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var form = $("#unlock"), book = $("#book"), status = $("#status");
  function el(tag, text) { var n = document.createElement(tag); n.textContent = text; return n; }
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = form.querySelector("button");
    btn.disabled = true; status.textContent = "جارٍ الفتح…";
    try {
      var r = await fetch("data.json", { cache: "no-store" });
      if (r.status === 404) { status.textContent = "لم تُحفظ الذكرى هنا بعد."; return; }
      if (!r.ok) throw Error("http " + r.status);
      var memory = await window.vault.open(await r.json(), form.elements.code.value);
      var rows = memory.rows;
      $("#totals").textContent = "تأكيدات الحضور · " + rows.filter(function (g) { return g.attending; }).length +
        "　 التهاني · " + rows.filter(function (g) { return g.message; }).length;
      $("#list").replaceChildren.apply($("#list"), rows.map(function (g) {
        var a = document.createElement("article");
        a.append(el("h3", g.name));
        if (g.attending) a.append(el("small", "أكّد الحضور"));
        if (g.message) a.append(el("p", g.message));
        return a;
      }));
      form.reset(); form.hidden = true; book.hidden = false; status.textContent = "";
    } catch (err) {
      status.textContent = err.name === "OperationError" ? "الرقم السري غير صحيح." : "تعذّر فتح الذكرى. حاول مجددًا.";
    } finally { btn.disabled = false; }
  });
  $("#close").addEventListener("click", function () { $("#list").replaceChildren(); book.hidden = true; form.hidden = false; });
})();
