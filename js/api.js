// الاتصال بـ Supabase مباشرة عبر HTTP. جلسة العريس تبقى في الذاكرة فقط وتنتهي بإغلاق الصفحة.
window.inviteApi = (function () {
  var session = null;
  async function call(path, method, body, headers) {
    var cfg = window.INVITE, h = Object.assign({ apikey: cfg.supabaseKey }, headers);
    if (body) h["Content-Type"] = "application/json";
    if (session) h.Authorization = "Bearer " + session;
    var r = await fetch(cfg.supabaseUrl.replace(/\/+$/, "") + path, {
      method: method || "GET", headers: h, body: body ? JSON.stringify(body) : undefined
    });
    var text = await r.text(), data = text ? JSON.parse(text) : null;
    if (!r.ok) {
      var e = Error("http " + r.status);
      e.status = r.status;
      e.code = data && (data.error_code || data.code);
      throw e;
    }
    return data;
  }
  function forbidden() { var e = Error("forbidden"); e.code = "forbidden"; return e; }
  return {
    ready: function () { return !!(window.INVITE.supabaseUrl && window.INVITE.supabaseKey); },
    info: async function () {
      var rows = await call("/rest/v1/event_info?id=eq.1&select=day,venue,map,startsAt,program");
      return rows[0] || {};
    },
    guest: function (g) {
      return call("/rest/v1/rpc/submit_guest", "POST", { p_id: g.id, p_name: g.name, p_message: g.message, p_attending: g.attending });
    },
    login: async function (email, password) {
      session = null;
      try {
        session = (await call("/auth/v1/token?grant_type=password", "POST", { email: email, password: password })).access_token;
      } catch (e) {
        if (e.code === "invalid_credentials") throw forbidden();
        throw e;
      }
      // الحساب وحده لا يكفي: يجب أن يكون مضافًا إلى جدول grooms
      if (!(await call("/rest/v1/grooms?select=user_id")).length) { session = null; throw forbidden(); }
    },
    logout: function () { session = null; },
    guests: function () {
      return call("/rest/v1/guests?select=name,message,attending&order=updated_at.desc");
    },
    save: async function (info) {
      var rows = await call("/rest/v1/event_info?id=eq.1", "PATCH", info, { Prefer: "return=representation" });
      if (!rows.length) throw forbidden();
    }
  };
})();
