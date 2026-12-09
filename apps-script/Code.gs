/** @OnlyCurrentDoc */
/**
 * Spin & Eat — Google Sheets backend (Apps Script Web App) · READ-ONLY
 *
 * The web app can only READ the shared menu list. Shared menus are edited directly in this sheet
 * (protected by Google login + version history); menus people add in the app stay on their own device.
 * `@OnlyCurrentDoc` above → the script can only touch this one spreadsheet.
 *
 * Setup:
 *  1. Create a new Google Sheet → Extensions → Apps Script → paste this file
 *  2. Run setup() once (creates the menus tab + sample menus)
 *  3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone
 *  4. Put the resulting URL in the app's VITE_SHEETS_API_URL
 *  Keep the sheet itself private — share it (Editor) only with people who should edit the shared menus.
 *
 * Editing in the sheet: type a name + pick a cat in a new row (id / active / created_at are filled in
 * automatically on the next read) · untick `active` to pause · delete the row to remove.
 *
 * API
 *  GET ?action=menus → { ok, menus: Menu[] }
 */

const SHEET_MENUS = 'menus';
const MENU_HEADERS = ['id', 'name', 'cat', 'active', 'created_at'];
const CATS = ['rice', 'noodle', 'soup', 'isan', 'sweet'];

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('missing sheet: ' + name + ' (run setup())');
  return sh;
}

function rows_(name) {
  const values = sheet_(name).getDataRange().getValues();
  const head = values.shift();
  return values
    .filter((r) => r[0] !== '')
    .map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

/** Rows typed directly into the sheet (no id yet) → assign an id and set active = true */
function ensureIds_() {
  const sh = sheet_(SHEET_MENUS);
  const last = sh.getLastRow();
  if (last < 2) return;
  const ids = sh.getRange(2, 1, last - 1, 2).getValues();
  if (!ids.some((r) => r[1] !== '' && r[0] === '')) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    const rng = sh.getRange(2, 1, last - 1, 5);
    const v = rng.getValues();
    v.forEach((r) => {
      if (r[1] !== '' && r[0] === '') {
        r[0] = Utilities.getUuid();
        r[3] = true;
        if (r[4] === '') r[4] = new Date();
      }
    });
    rng.setValues(v);
  } finally {
    lock.releaseLock();
  }
}

function readMenus_() {
  ensureIds_();
  return rows_(SHEET_MENUS).map((m) => ({
    id: String(m.id),
    name: String(m.name),
    cat: String(m.cat),
    active: m.active === true || String(m.active).toUpperCase() === 'TRUE',
    createdAt: m.created_at ? new Date(m.created_at).toISOString() : null,
  }));
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'menus';
    if (action === 'menus') return json_({ ok: true, menus: readMenus_() });
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    console.error(err); // details stay in the Apps Script log, not in the public response
    return json_({ ok: false, error: 'server error' });
  }
}

/** Run once at install: create the menus tab + headers + sample menus */
function setup() {
  const ss = SpreadsheetApp.getActive();
  let menus = ss.getSheetByName(SHEET_MENUS);
  if (!menus) menus = ss.insertSheet(SHEET_MENUS);
  if (menus.getLastRow() === 0) {
    menus.appendRow(MENU_HEADERS);
    menus.setFrozenRows(1);
    const seed = {
      rice: ['กะเพราหมูสับไข่ดาว', 'ข้าวมันไก่', 'ข้าวผัดปู', 'ข้าวขาหมู', 'ข้าวหมูแดง', 'ข้าวไข่เจียวหมูสับ', 'ข้าวคลุกกะปิ', 'ข้าวหน้าเป็ด'],
      noodle: ['ผัดไทยกุ้งสด', 'ก๋วยเตี๋ยวเรือ', 'ผัดซีอิ๊วหมู', 'ราดหน้าหมูหมัก', 'บะหมี่เกี๊ยวหมูแดง', 'ขนมจีนน้ำยา', 'เย็นตาโฟ'],
      soup: ['ต้มยำกุ้งน้ำข้น', 'แกงเขียวหวานไก่', 'ต้มข่าไก่', 'แกงส้มชะอม', 'สุกี้น้ำ', 'พะแนงหมู'],
      isan: ['ส้มตำไทย + ไก่ย่าง', 'ลาบหมู', 'ยำวุ้นเส้น', 'คอหมูย่าง', 'น้ำตกหมู'],
      sweet: ['บัวลอยไข่หวาน', 'ข้าวเหนียวมะม่วง', 'ขนมปังเย็น', 'ทับทิมกรอบ'],
    };
    const now = new Date();
    const rows = [];
    Object.keys(seed).forEach((cat) => seed[cat].forEach((name) => rows.push([Utilities.getUuid(), name, cat, true, now])));
    menus.getRange(2, 1, rows.length, MENU_HEADERS.length).setValues(rows);
    // Make the active column a checkbox so it's easy to edit in the sheet
    menus.getRange(2, 4, 500, 1).insertCheckboxes();
    // category dropdown
    const rule = SpreadsheetApp.newDataValidation().requireValueInList(CATS, true).build();
    menus.getRange(2, 3, 500, 1).setDataValidation(rule);
  }
}
