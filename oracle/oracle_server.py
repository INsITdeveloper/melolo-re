#!/usr/bin/env python3
"""Oracle server: frida bridge ke ttnet Melolo di VM redroid.

Usage: python3 oracle_server.py   (jalankan latar; HTTP di 127.0.0.1:8765)
API:   POST /req {"url": "...", "body": "...|null"} -> {"status":200,"bodyB64":"..."}
"""
import frida, subprocess, time, base64, json, threading
from http.server import BaseHTTPRequestHandler, HTTPServer

ADB = ['adb', '-s', '127.0.0.1:5555', 'shell']

def adb(*args):
    return subprocess.run(ADB + list(args), shell=False, capture_output=True, text=True)

state = {'provider': None, 'log': []}

JS = r'''
var provider = null;
Java.perform(function() {
  var Inter = Java.use('ms.bd.c.l2$a');
  Inter.intercept.implementation = function(chain) {
    if (!provider) {
      try {
        var JC = Java.use('java.lang.Class');
        var cls0 = JC.forName(String(chain.$className));
        var call = cls0.getDeclaredField('call');
        call.setAccessible(true); call = call.get(chain);
        var f = JC.forName(String(call.$className)).getDeclaredField('callServerInterceptor');
        f.setAccessible(true); var csi = f.get(call);
        var rf = JC.forName(String(csi.$className)).getDeclaredField('mRequestFactory');
        rf.setAccessible(true); rf = rf.get(csi);
        var cp = JC.forName(String(rf.$className)).getDeclaredField('clientProvider');
        cp.setAccessible(true); provider = cp.get(rf);
      } catch (e) {}
    }
    return this.intercept(chain);
  };
});
rpc.exports = {
  have: function() { return provider ? String(provider.$className) : null; },
  req: function(url, body) {
    var out = {};
    Java.perform(function() {
      try {
        if (!provider) { out.err = 'provider belum ter-capture'; return; }
        var P = Java.use('com.bytedance.ttnet.utils.RetrofitUtils$2');
        var client = Java.cast(provider, P).get();
        var B = Java.use('com.bytedance.retrofit2.client.Request$Builder');
        var m = 'GET';
        var to = null;
        if (body && typeof body === 'string' && body.length > 0) {
          m = 'POST';
          var TB = Java.use('com.bytedance.retrofit2.mime.TypedByteArray');
          var bytes = Java.array('byte', body.split('').map(function(c) { return c.charCodeAt(0) & 0xFF; }));
          to = TB.$new('application/json; charset=utf-8', bytes, Java.array('java.lang.String', []));
        }
        var req = B.$new().url(url).method(m, to).build();
        var SRC = Java.use('com.bytedance.ttnet.retrofit.SsRetrofitClient');
        var call = Java.cast(client, SRC).newSsCall(req);
        var resp = call.execute();
        out.status = resp.getStatus();
        var b = resp.getBody();
        if (b) {
          var is = b.in();
          var BAOS = Java.use('java.io.ByteArrayOutputStream');
          var baos = BAOS.$new();
          var buf = Java.array('byte', new Array(16384).fill(0));
          var n;
          while ((n = is.read(buf)) > 0) baos.write(buf, 0, n);
          var B64 = Java.use('android.util.Base64');
          out.bodyB64 = B64.encodeToString(baos.toByteArray(), 2);
        } else { out.bodyB64 = ''; }
      } catch (err) {
        out.err = String(err).slice(0, 600);
      }
    });
    return out;
  }
};
'''

def ensure_app(sc):
    if sc.exports_sync.have():
        return True
    # pancing traffic
    for _ in range(6):
        adb('input', 'swipe', '360', '900', '360', '400', '300')
        time.sleep(1.5)
    return bool(sc.exports_sync.have())

def attach():
    d = frida.get_device_manager().add_remote_device('127.0.0.1:27042')
    r = subprocess.run('adb -s 127.0.0.1:5555 shell pidof com.worldance.drama', shell=True, capture_output=True, text=True)
    if not r.stdout.strip():
        subprocess.run('adb -s 127.0.0.1:5555 shell am start -n com.worldance.drama/com.worldance.novel.pages.splash.SplashActivity', shell=True, capture_output=True)
        time.sleep(10)
        r = subprocess.run('adb -s 127.0.0.1:5555 shell pidof com.worldance.drama', shell=True, capture_output=True, text=True)
    pid = int(r.stdout.strip().split()[0])
    print('[oracle] attach pid', pid)
    s = d.attach(pid)
    sc = s.create_script(JS)
    sc.load()
    time.sleep(1)
    return sc

sc = attach()
if not ensure_app(sc):
    print('[oracle] WARNING: provider belum ketemu, request pertama akan men-trigger')

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            ln = int(self.headers.get('content-length', 0))
            j = json.loads(self.rfile.read(ln))
            url = j['url']
            body = j.get('body') or ''
            r = sc.exports_sync.req(url, body)
            if r.get('err'):
                self._send(500, {'error': r['err']})
                return
            self._send(200, {'status': r.get('status'), 'body': base64.b64decode(r.get('bodyB64') or '').decode('utf-8', 'replace')})
        except Exception as e:
            self._send(500, {'error': str(e)})
    def _send(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('content-type', 'application/json')
        self.send_header('content-length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)
    def log_message(self, *a):
        pass

BIND = __import__('os').environ.get('ORACLE_BIND', '127.0.0.1')
print('[oracle] listening %s:8765' % BIND)
HTTPServer((BIND, 8765), H).serve_forever()
