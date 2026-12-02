export var COOKIE_NAME = 'pos_auth';

export async function makeToken() {
  var pin = process.env.APP_PIN || '';
  var secret = process.env.AUTH_SECRET || '';
  var data = new TextEncoder().encode(pin + ':' + secret);
  var buf = await crypto.subtle.digest('SHA-256', data);
  var bytes = new Uint8Array(buf);
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    var h = bytes[i].toString(16);
    out += h.length === 1 ? '0' + h : h;
  }
  return out;
}

export async function isAuthed(cookieValue) {
  if (!cookieValue) return false;
  var t = await makeToken();
  return cookieValue === t;
}
