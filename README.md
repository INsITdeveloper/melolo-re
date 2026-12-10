# melolo-re

CLI + oracle untuk API Melolo (app Android `com.worldance.drama`, api.tmtreader.com).
Semua hasil reverse engineering statis (jadx) + dinamis (frida) — tidak ada APK yang
di-repack, tidak ada credential, tidak ada akun.

## Isi

| File | Fungsi |
|---|---|
| `melolo.cjs` | CLI utama (Node.js ≥ 14, tanpa dependency) |
| `oracle/oracle_server.py` | Bridge frida → ttnet app Melolo (HTTP di `:8765`) |
| `oracle/bridge8.py` | Referensi satu-shot dari resep oracle |

## Yang bisa jalan tanpa oracle (langsung)

```
node melolo.cjs search "kata kunci"     # cari drama/buku
node melolo.cjs drama <series_id>       # detail + daftar episode (vid)
node melolo.cjs book <book_id>          # daftar chapter
node melolo.cjs read <book_id> <item_id>  # isi chapter
node melolo.cjs home / category / suggest / ...
```

## Yang butuh oracle (X-Argus native)

Endpoint video (`multi_video_model`) divalidasi shark: X-Argus/X-Ladon digenerate
**di native cronet**, tidak bisa dipalsukan dari Java. Solusinya: request asli
dieksekusi oleh client ttnet milik app Melolo sendiri lewat frida.

```
node melolo.cjs dramamodel <video_id>         # raw JSON (code 0)
node melolo.cjs url <video_id> [--def 360p]   # URL MP4 siap download
node melolo.cjs allep <series_id> [--def 360p] # URL semua episode
```

### Menjalankan oracle

Syarat (pilih salah satu):
- emulator/VM Android x86_64 atau arm64 (redroid, AVD, Waydroid, dst.)
- atau HP Android rooted

Langkah:
1. Install app Melolo versi **5.5.7 (55718)** dari sumber resmi (APKPure xapk original).
   Jangan pernah pakai APK yang di-re-sign — identity hash-nya beda dan API menolak.
2. Jalankan frida-server (cocokkan versi: host pakai frida **16.7.19**):
   ```
   adb push frida-server /data/local/tmp/ && adb shell su 0 /data/local/tmp/frida-server -l 127.0.0.1:27042
   adb forward tcp:27042 tcp:27042
   ```
3. Install python deps: `pip install frida==16.7.19`
4. Start app Melolo sampai ke halaman utama, lalu:
   ```
   python3 oracle/oracle_server.py
   # (opsional, agar bisa diakses device lain di jaringan)
   ORACLE_BIND=0.0.0.0 python3 oracle/oracle_server.py
   ```
5. CLI otomatis mendeteksi oracle di `127.0.0.1:8765`. Dari mesin lain:
   ```
   ORACLE_HOST=<ip-server> node melolo.cjs url <video_id>
   ```

### Cara paling gampang (tanpa setup apa pun)

Public oracle sudah tersedia:
```
node melolo.cjs url <video_id>            # langsung, default ORACLE_HOST sudah mengarah ke server publik
```
Kalau server publik down/sibuk, jalankan oracle sendiri dengan langkah di atas dan set `ORACLE_HOST=ip-anda`.

Catatan:
- Identitas device default di `melolo.cjs` adalah identitas disposable (env
  `VDID/VIID/VCDID/VOUID/VVC/VVN` untuk override). `pm clear` di app aman —
  device_id akan reuse setelah re-register.
- `ORACLE=0` mematikan jalur oracle (endpoint video akan 300001).

## Disclaimer

Untuk riset/edukasi. Gunakan secara wajar — jangan spam endpoint, jangan
redistribusi konten berhak cipta.

## License

MIT
