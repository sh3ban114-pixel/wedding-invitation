/**
 * خادم الدعوة: يحفظ الحضور والتهاني في جدول Google.
 * اسم الدخول وكلمة المرور لا يُكتبان هنا، بل في:
 * Project Settings ← Script Properties ← GROOM_USER و GROOM_PASS
 */
var SHEET = 'الضيوف';
var FIELDS = ['day', 'venue', 'map', 'startsAt', 'program'];

function doGet() {
  return json_(JSON.parse(PropertiesService.getScriptProperties().getProperty('INFO') || '{}'));
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.action === 'guest') return json_(saveGuest_(body));
    if (body.action === 'read' || body.action === 'save') return json_(groom_(body));
    return json_({ error: 'bad_request' });
  } catch (err) {
    console.error(err);
    return json_({ error: 'server' });
  }
}

function saveGuest_(b) {
  var id = text_(b.id, 64), name = text_(b.name, 80), message = text_(b.message, 1600);
  var attending = b.attending === true;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !name || (!attending && !message)) return { error: 'bad_request' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = sheet_(), rows = rows_(sheet), at = -1;
    for (var i = 0; i < rows.length; i++) if (rows[i][0] === id) { at = i; break; }
    if (at >= 0) { // نفس الضيف: لا يُلغى حضوره، وتُضاف تهنئته الجديدة إلى السابقة
      attending = attending || rows[at][3] === 'نعم';
      message = [rows[at][2], message].filter(String).join('\n').slice(0, 8000);
    }
    // الفاصلة العليا تمنع تفسير ما يكتبه الضيف كمعادلة
    sheet.getRange(at >= 0 ? at + 2 : sheet.getLastRow() + 1, 1, 1, 5)
      .setValues([["'" + id, "'" + name, "'" + message, attending ? 'نعم' : 'لا', new Date()]]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function groom_(b) {
  var props = PropertiesService.getScriptProperties();
  var user = props.getProperty('GROOM_USER'), pass = props.getProperty('GROOM_PASS');
  if (!user || !pass || b.user !== user || b.pass !== pass) {
    Utilities.sleep(1500); // يبطّئ تخمين كلمة المرور
    return { error: 'forbidden' };
  }
  if (b.action === 'save') {
    var info = {};
    FIELDS.forEach(function (f) { info[f] = text_(b[f], f === 'program' ? 1600 : 600); });
    props.setProperty('INFO', JSON.stringify(info));
  }
  return {
    ok: true,
    rows: rows_(sheet_()).reverse().map(function (r) {
      return { name: String(r[1]), message: String(r[2]), attending: r[3] === 'نعم' };
    })
  };
}

function sheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET);
  if (!sheet) {
    sheet = book.insertSheet(SHEET);
    sheet.appendRow(['المعرّف', 'الاسم', 'التهنئة', 'الحضور', 'آخر تحديث']);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function rows_(sheet) {
  var n = sheet.getLastRow() - 1;
  return n > 0 ? sheet.getRange(2, 1, n, 5).getValues() : [];
}

function text_(v, max) { return String(v == null ? '' : v).trim().slice(0, max); }

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
