// تشفير الذكرى: AES-256-GCM بمفتاح مشتق من الرقم السري. الملف الناتج آمن للنشر، والرقم لا يُحفظ في أي مكان.
window.vault = (function () {
  var ROUNDS = 1000000;
  function b64(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(s);
  }
  function bytes(text) { return Uint8Array.from(atob(text), function (c) { return c.charCodeAt(0); }); }
  // يقبل الأرقام العربية والمسافات
  function digits(code) {
    return code.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/\D/g, "");
  }
  async function key(code, salt, rounds, use) {
    var raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(digits(code)), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: rounds }, raw, { name: "AES-GCM", length: 256 }, false, [use]);
  }
  return {
    // 12 رقمًا عشوائيًا: الملف منشور للجميع، فالرقم القصير أو تاريخ الميلاد يسهل تخمينه
    newCode: function () {
      var out = "", b = new Uint8Array(1);
      while (out.length < 12) { crypto.getRandomValues(b); if (b[0] < 250) out += b[0] % 10; }
      return out.match(/.{4}/g).join(" ");
    },
    lock: async function (data, code) {
      var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      var sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, await key(code, salt, ROUNDS, "encrypt"), new TextEncoder().encode(JSON.stringify(data)));
      return { v: 1, rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(sealed)) };
    },
    // يرمي خطأ OperationError إذا كان الرقم خاطئًا
    open: async function (box, code) {
      var plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(box.iv) }, await key(code, bytes(box.salt), box.rounds, "decrypt"), bytes(box.data));
      return JSON.parse(new TextDecoder().decode(plain));
    }
  };
})();
