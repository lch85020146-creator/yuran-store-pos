export var LEDGER_COOKIE_NAME = 'pos_ledger_auth';

export async function makeLedgerToken() {
  var pin = process.env.LEDGER_PIN || '';
  var secret = process.env.AUTH_SECRET || '';
  if (!pin) return '';
  var data = new TextEncoder().encode('ledger:' + pin + ':' + secret);
  var buf = await crypto.subtle.digest('SHA-256', data);
  var bytes = new Uint8Array(buf);
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    var h = bytes[i].toString(16);
    out += h.length === 1 ? '0' + h : h;
  }
  return out;
}

export async function isLedgerAuthed(cookieValue) {
  if (!cookieValue) return false;
  var t = await makeLedgerToken();
  if (!t) return false;
  return cookieValue === t;
}