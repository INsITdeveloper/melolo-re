import frida, subprocess, base64, time

d = frida.get_device_manager().add_remote_device('127.0.0.1:27042')
subprocess.run('adb -s 127.0.0.1:5555 shell am start -n com.worldance.drama/com.worldance.novel.pages.splash.SplashActivity', shell=True, capture_output=True)
time.sleep(5)
r = subprocess.run('adb -s 127.0.0.1:5555 shell pidof com.worldance.drama', shell=True, capture_output=True, text=True)
pid = int(r.stdout.strip().split()[0])
print('pid', pid)
s = d.attach(pid)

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
  get: function(url, body) {
    var out = {};
    Java.perform(function() {
      try {
        if (!provider) { out.err = 'no provider'; return; }
        var P = Java.use('com.bytedance.ttnet.utils.RetrofitUtils$2');
        var client = Java.cast(provider, P).get();
        out.clientCls = String(client.$className);
        var B = Java.use('com.bytedance.retrofit2.client.Request$Builder');
        var m = 'GET';
        var to = null;
        if (typeof body !== 'string' || body.length === 0) {
          body = '{"biz_param":{"detail_page_version":0,"device_level":3,"disable_digg_stat":false,"disable_video_relate_book":false,"need_all_video_definition":true,"need_mp4_align":false,"use_os_player":false,"use_server_dns":false,"video_platform":1024},"mixed_video_id_map":{"1":["7672501830890294277"]},"video_id":"7672501830890294277"}';
        }
        out.echo = (typeof body === 'string') ? body.length : String(body);
        if (body) {
          m = 'POST';
          var TB = Java.use('com.bytedance.retrofit2.mime.TypedByteArray');
          var bytes = Java.array('byte', body.split('').map(function(c) { return c.charCodeAt(0) & 0xFF; }));
          to = TB.$new('application/json; charset=utf-8', bytes, Java.array('java.lang.String', []));
        }
        var req = B.$new().url(url).method(m, to).build();
        out.reqMethod = String(req.getMethod());
        var rb = req.getBody();
        out.reqBodyLen = rb ? rb.length() : -1;
        var SRC = Java.use('com.bytedance.ttnet.retrofit.SsRetrofitClient');
        var sc2 = Java.cast(client, SRC).newSsCall(req);
        var resp = sc2.execute();
        out.respCls = String(resp.$className);
        out.code = resp.getStatus();
        var hdrs = {};
        var hs = resp.getHeaders();
        if (hs) {
          for (var i = 0; i < hs.length; i++) hdrs[String(hs[i].getName())] = String(hs[i].getValue()).slice(0, 120);
        }
        out.headers = hdrs;
        var body = resp.getBody();
        if (body) {
          var is = body.in();
          var BAOS = Java.use('java.io.ByteArrayOutputStream');
          var baos = BAOS.$new();
          var buf = Java.array('byte', new Array(16384).fill(0));
          var n;
          while ((n = is.read(buf)) > 0) baos.write(buf, 0, n);
          var B64 = Java.use('android.util.Base64');
          out.bodyB64 = B64.encodeToString(baos.toByteArray(), 2);
        }
      } catch (err) {
        out.err = String(err).slice(0, 700);
      }
    });
    return out;
  }
};
'''
sc = s.create_script(JS)
sc.on('message', lambda m: print('MSG', m))
sc.load()
time.sleep(1)
for i in range(8):
    subprocess.run('adb -s 127.0.0.1:5555 shell input swipe 360 900 360 400 300', shell=True, capture_output=True)
    time.sleep(1.5)
    subprocess.run('adb -s 127.0.0.1:5555 shell input tap 270 1174', shell=True, capture_output=True)
    time.sleep(1.5)
ex = sc.exports_sync if hasattr(sc, 'exports_sync') else sc.exports()
print('have:', ex.have())

url = ('https://api.tmtreader.com/novel/player/multi_video_model/v1/?iid=7717226390294267701'
       '&device_id=7717224839166346805&ac=mobile&channel=gp&aid=645713&app_name=Melolo'
       '&version_code=55718&version_name=5.5.7&device_platform=android&os=android&ssmix=a'
       '&device_type=SM-A155F&device_brand=samsung&language=in&os_api=31&os_version=12'
       '&openudid=6581efa5872aab8a&manifest_version_code=55718&resolution=720*1184&dpi=160'
       '&update_version_code=55718&current_region=CN&app_language=id&sys_language=in'
       '&app_region=CN&sys_region=ID&user_language=id&time_zone=GMT&ui_language=in'
       '&cdid=8abd5cef-e474-4f12-8150-ddb5435d3ca2')
body_json = ('{"biz_param":{"detail_page_version":0,"device_level":3,"disable_digg_stat":false,'
             '"disable_video_relate_book":false,"need_all_video_definition":true,"need_mp4_align":false,'
             '"use_os_player":false,"use_server_dns":false,"video_platform":1024},'
             '"mixed_video_id_map":{"1":["7672501830890294277"]},'
             '"video_id":"7672501830890294277"}')
r = ex.get(url, body_json)
print('CLIENT:', r.get('clientCls'), 'RESP:', r.get('respCls'), 'reqMethod:', r.get('reqMethod'), 'reqBodyLen:', r.get('reqBodyLen'), 'echo:', r.get('echo'))
print('CODE:', r.get('code'), 'ERR:', str(r.get('err'))[:500])
print('HDRS:', {k: str(v)[:60] for k, v in (r.get('headers') or {}).items()})
body = base64.b64decode(r.get('bodyB64', '') or '')
print('BODY len:', len(body))
print(body[:1200])
