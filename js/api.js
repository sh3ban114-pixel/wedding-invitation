// الاتصال بـ Google Apps Script. النوع text/plain مقصود: يتجنّب طلب CORS المسبق الذي لا يدعمه Apps Script.
window.inviteApi = {
  ready: function () { return !!window.INVITE.apiUrl; },
  info: async function () {
    var r = await fetch(window.INVITE.apiUrl);
    if (!r.ok) throw Error("http " + r.status);
    var data = await r.json();
    if (data.error) throw Error(data.error);
    return data;
  },
  post: async function (body) {
    var r = await fetch(window.INVITE.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw Error("http " + r.status);
    return r.json();
  }
};
