#!/usr/bin/env node

/*
 * MELOLO SCRAPER
 *
 * Developer : INs Sanjay
 * Copyright : (c) 2026 INs Sanjay
 *
 * ===== SETTING (edit di sini) ===== */
const SETTING = {
  region: 'ID',              // US, ID, MY, TH, PH, VN, BR, SG, ...
  device_type: 'SM-A155F',    // model HP (spoof)
  device_brand: 'samsung',      // brand (spoof)
  device_model: 'SM-A155F',   // yang muncul di user-agent
};

let fs, path, zlib, crypto, http, https;

async function loadMods() {
  if (fs) return;
  if (typeof require === 'function') {
    fs = require('fs');
    path = require('path');
    zlib = require('zlib');
    crypto = require('crypto');
    http = require('http');
    https = require('https');
  } else {
    const g = async (n) => (await import(n)).default;
    fs = await g('node:fs');
    path = await g('node:path');
    zlib = await g('node:zlib');
    crypto = await g('node:crypto');
    http = await g('node:http');
    https = await g('node:https');
  }
}

const PROF = Object.assign({
  device_id: '7717224839166346805',
  install_id: '7717226390294267701',
  aid: 645713,
  app_id: 645713,
  app_name: 'Melolo',
  channel: 'gp',
  app_version: '5.5.7',
  version_code: '55718',
  version_name: '5.5.7',
  manifest_version_code: '55718',
  update_version_code: '55718',
  device_type: SETTING.device_type,
  device_brand: SETTING.device_brand,
  device_platform: 'android',
  os_version: '12',
  os_api: 31,
  sdk_version: 'v04.04.05-ov-android',
  sdk_version_int: 134744640,
  cdid: '4153216d-0269-4cb1-ac11-195f2f1f8f02',
  resolution: '720*1184',
  dpi: '160',
  user_agent: `com.worldance.drama/55119 (Linux; U; Android 12; en; ${SETTING.device_model}; Build/SP1A.210812.016;tt-ok/3.12.13.21)`,
  api_host: 'api.tmtreader.com',
}, Object.fromEntries(Object.entries({
  // override runtime via env (VDID/VIID/VVC/VVN/VUA/VCDID/VRES/VDPI)
  device_id: process.env.VDID,
  install_id: process.env.VIID,
  version_code: process.env.VVC,
  version_name: process.env.VVN,
  app_version: process.env.VAV || process.env.VVN,
  manifest_version_code: process.env.VVC,
  update_version_code: process.env.VVC,
  user_agent: process.env.VUA,
  cdid: process.env.VCDID,
  resolution: process.env.VRES,
  dpi: process.env.VDPI,
}).filter(([, v]) => v !== undefined && v !== 'undefined')));

const REGION_PRESETS = {
  US: { region: 'US', op_region: 'US', sys_region: 'US', language: 'en', app_language: 'en', locale: 'en', timezone_name: 'GMT', timezone_offset: '0' },
  ID: { region: 'ID', op_region: 'ID', sys_region: 'US', language: 'in', app_language: 'id', locale: 'id', timezone_name: 'Asia/Jakarta', timezone_offset: '25200' },
  MY: { region: 'MY', op_region: 'MY', sys_region: 'MY', language: 'ms', app_language: 'ms', locale: 'ms', timezone_name: 'Asia/Kuala_Lumpur', timezone_offset: '28800' },
  SG: { region: 'SG', op_region: 'SG', sys_region: 'SG', language: 'en', app_language: 'en', locale: 'en-SG', timezone_name: 'Asia/Singapore', timezone_offset: '28800' },
  TH: { region: 'TH', op_region: 'TH', sys_region: 'TH', language: 'th', app_language: 'th', locale: 'th', timezone_name: 'Asia/Bangkok', timezone_offset: '25200' },
  VN: { region: 'VN', op_region: 'VN', sys_region: 'VN', language: 'vi', app_language: 'vi', locale: 'vi', timezone_name: 'Asia/Ho_Chi_Minh', timezone_offset: '25200' },
  PH: { region: 'PH', op_region: 'PH', sys_region: 'PH', language: 'en', app_language: 'en', locale: 'en-PH', timezone_name: 'Asia/Manila', timezone_offset: '28800' },
  BR: { region: 'BR', op_region: 'BR', sys_region: 'BR', language: 'pt', app_language: 'pt', locale: 'pt-BR', timezone_name: 'America/Sao_Paulo', timezone_offset: '-10800' },
  MX: { region: 'MX', op_region: 'MX', sys_region: 'MX', language: 'es', app_language: 'es', locale: 'es-MX', timezone_name: 'America/Mexico_City', timezone_offset: '-21600' },
  ES: { region: 'ES', op_region: 'ES', sys_region: 'ES', language: 'es', app_language: 'es', locale: 'es-ES', timezone_name: 'Europe/Madrid', timezone_offset: '3600' },
  GB: { region: 'GB', op_region: 'GB', sys_region: 'GB', language: 'en', app_language: 'en', locale: 'en-GB', timezone_name: 'Europe/London', timezone_offset: '0' },
  DE: { region: 'DE', op_region: 'DE', sys_region: 'DE', language: 'de', app_language: 'de', locale: 'de-DE', timezone_name: 'Europe/Berlin', timezone_offset: '3600' },
  FR: { region: 'FR', op_region: 'FR', sys_region: 'FR', language: 'fr', app_language: 'fr', locale: 'fr-FR', timezone_name: 'Europe/Paris', timezone_offset: '3600' },
  IT: { region: 'IT', op_region: 'IT', sys_region: 'IT', language: 'it', app_language: 'it', locale: 'it-IT', timezone_name: 'Europe/Rome', timezone_offset: '3600' },
  NL: { region: 'NL', op_region: 'NL', sys_region: 'NL', language: 'nl', app_language: 'nl', locale: 'nl-NL', timezone_name: 'Europe/Amsterdam', timezone_offset: '3600' },
  PL: { region: 'PL', op_region: 'PL', sys_region: 'PL', language: 'pl', app_language: 'pl', locale: 'pl-PL', timezone_name: 'Europe/Warsaw', timezone_offset: '3600' },
  TR: { region: 'TR', op_region: 'TR', sys_region: 'TR', language: 'tr', app_language: 'tr', locale: 'tr-TR', timezone_name: 'Europe/Istanbul', timezone_offset: '10800' },
  SA: { region: 'SA', op_region: 'SA', sys_region: 'SA', language: 'ar', app_language: 'ar', locale: 'ar-SA', timezone_name: 'Asia/Riyadh', timezone_offset: '10800' },
  AE: { region: 'AE', op_region: 'AE', sys_region: 'AE', language: 'ar', app_language: 'ar', locale: 'ar-AE', timezone_name: 'Asia/Dubai', timezone_offset: '14400' },
  EG: { region: 'EG', op_region: 'EG', sys_region: 'EG', language: 'ar', app_language: 'ar', locale: 'ar-EG', timezone_name: 'Africa/Cairo', timezone_offset: '7200' },
  IN: { region: 'IN', op_region: 'IN', sys_region: 'IN', language: 'hi', app_language: 'hi', locale: 'hi-IN', timezone_name: 'Asia/Kolkata', timezone_offset: '19800' },
  PK: { region: 'PK', op_region: 'PK', sys_region: 'PK', language: 'ur', app_language: 'ur', locale: 'ur-PK', timezone_name: 'Asia/Karachi', timezone_offset: '18000' },
  JP: { region: 'JP', op_region: 'JP', sys_region: 'JP', language: 'ja', app_language: 'ja', locale: 'ja-JP', timezone_name: 'Asia/Tokyo', timezone_offset: '32400' },
  KR: { region: 'KR', op_region: 'KR', sys_region: 'KR', language: 'ko', app_language: 'ko', locale: 'ko-KR', timezone_name: 'Asia/Seoul', timezone_offset: '32400' },
  TW: { region: 'TW', op_region: 'TW', sys_region: 'TW', language: 'zh-TW', app_language: 'zh-TW', locale: 'zh-TW', timezone_name: 'Asia/Taipei', timezone_offset: '28800' },
  AU: { region: 'AU', op_region: 'AU', sys_region: 'AU', language: 'en', app_language: 'en', locale: 'en-AU', timezone_name: 'Australia/Sydney', timezone_offset: '36000' },
  CA: { region: 'CA', op_region: 'CA', sys_region: 'CA', language: 'en', app_language: 'en', locale: 'en-CA', timezone_name: 'America/Toronto', timezone_offset: '-18000' },
  ZA: { region: 'ZA', op_region: 'ZA', sys_region: 'ZA', language: 'en', app_language: 'en', locale: 'en-ZA', timezone_name: 'Africa/Johannesburg', timezone_offset: '7200' },
  NG: { region: 'NG', op_region: 'NG', sys_region: 'NG', language: 'en', app_language: 'en', locale: 'en-NG', timezone_name: 'Africa/Lagos', timezone_offset: '3600' },
};
function activeRegionKey() {
  const a = process.argv;
  const i = a.indexOf('--region');
  if (i !== -1 && a[i + 1]) return String(a[i + 1]).toUpperCase();
  return process.env.PD_REGION ? String(process.env.PD_REGION).toUpperCase() : null;
}
const REGION_KEY = activeRegionKey() || (process.env.PD_REGION ? process.env.PD_REGION.toUpperCase() : SETTING.region);
const REG = REGION_PRESETS[REGION_KEY] || {
  region: REGION_KEY, op_region: REGION_KEY, sys_region: REGION_KEY,
  language: 'en', app_language: 'en', locale: 'en', timezone_name: 'GMT', timezone_offset: '0',
};


const COMMON = [
  ['device_platform', 'android'], ['os', 'android'], ['ssmix', 'a'],
  ['_rticket', '0'], ['ts', '0'], ['cdid', PROF.cdid], ['channel', PROF.channel],
  ['aid', String(PROF.aid)], ['app_name', PROF.app_name], ['app_id', String(PROF.app_id)],
  ['version_code', PROF.version_code], ['version_name', PROF.version_name],
  ['manifest_version_code', PROF.manifest_version_code], ['update_version_code', PROF.update_version_code],
  ['ab_version', PROF.version_name], ['resolution', PROF.resolution], ['dpi', PROF.dpi],
  ['device_type', PROF.device_type], ['device_brand', PROF.device_brand],
  ['language', REG.language], ['os_api', String(PROF.os_api)], ['os_version', PROF.os_version],
  ['ac', 'wifi'], ['is_pad', '0'], ['app_type', 'normal'], ['sys_region', REG.sys_region],
  ['timezone_name', REG.timezone_name], ['app_language', REG.app_language],
  ['sys_language', 'en'], ['user_language', REG.app_language], ['ui_language', 'en'], ['time_zone', 'GMT'], ['device_dpi', '160'],
  ['app_package', 'com.worldance.drama'], ['timezone_offset', REG.timezone_offset],
  ['host_abi', 'arm64-v8a'], ['locale', REG.locale],
  ['op_region', REG.op_region], ['build_number', PROF.version_name],
  ['region', REG.region], ['current_region', REG.region], ['app_region', REG.region],
  ['iid', PROF.install_id], ['device_id', PROF.device_id], ['openudid', '881c12b87962b8f7'],
];

const HOST = 'https://' + PROF.api_host;

const EP = {
  // ByteDance i18n_novel (TMT reader) endpoints — dari dex com.worldance.drama 5.5.1
  tab:        { path: '/i18n_novel/bookmall/tab/v1/',              extra: [] },
  plan:       { path: '/i18n_novel/bookmall/plan/v1/',             extra: [] },
  category:   { path: '/i18n_novel/book/category/list/v1/',        extra: [] },
  directory:  { path: '/i18n_novel/book/directory/info/v1/',       extra: [['book_id', '0']] },
  landpage:   { path: '/i18n_novel/book/land_page_info/v1/',       extra: [['book_id', '0']] },
  search:     { path: '/i18n_novel/search/page/v1/',               extra: [['query', ''], ['offset', '0'], ['limit', '10'], ['search_source_id', 'clks###'], ['IsFetchDebug', 'false'], ['cancel_search_category_enhance', 'false'], ['client_ab_params', '{"remind_me":{"version":1}}']] },
  searchrec:  { path: '/i18n_novel/search/scroll_recommend/v1/',   extra: [['keyword', '']] },
  suggest:    { path: '/i18n_novel/search/suggest/v1/',            extra: [['keyword', '']] },
  items:      { path: '/i18n_novel/reader/items/full/v1/',         extra: [['item_id', '0'], ['book_id', '0']] },
  history:    { path: '/i18n_novel/reader/history/list/v1/',       extra: [] },
  shelf:      { path: '/i18n_novel/book/bookshelf/list/v1/',       extra: [] },
  video:      { path: '/novel/player/video_detail/v1/',            extra: [] },
  videomodel: { path: '/novel/player/video_model/v1/',             extra: [] },
  multivideo: { path: '/novel/player/multi_video_detail/v1/',      extra: [] },
  multimodel: { path: '/novel/player/multi_video_model/v1/',       extra: [] },
  shortplay:  { path: '/i18n_novel/reader/short_play/get_time/v1/',extra: [['item_id', '0']] },
  vip:        { path: '/i18n_novel/trade/vip/product_list_v3/v1/', extra: [] },
  comment:    { path: '/i18n_novel/ugc/comment/item/list/v1/',     extra: [['item_id', '0'], ['cursor', '0'], ['count', '20']] },
  usertoken:  { path: '/i18n_novel/reader/user/token/v1/',         extra: [] },
};

function buildUrl(epKey, overrides) {
  const ep = EP[epKey];
  if (!ep) throw new Error('endpoint nggak dikenal: ' + epKey);
  const now = Date.now();
  const fresh = { _rticket: String(now), ts: String(Math.floor(now / 1000)) };
  const ov = Object.assign({}, overrides || {}, fresh);
  const map = new Map();
  for (const [k, v] of ep.extra) map.set(k, String(v));
  for (const [k, v] of COMMON) map.set(k, String(v));
  for (const [k, v] of Object.entries(ov)) {
    if (v === null || v === undefined) { map.delete(k); continue; }
    map.set(k, String(v));
  }
  const qs = [...map.entries()].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return `${HOST}${ep.path}?${qs}`;
}

const SM3_IV = [0x7380166f, 0x4914b2b9, 0x172442d7, 0xda8a0600, 0xa96f30bc, 0x163138aa, 0xe38dee4d, 0xb0fb0e4e];
function rotl32(a, k) {
  k %= 32;
  return (((a << k) | (a >>> (32 - k))) & 0xFFFFFFFF) >>> 0;
}
function sm3(msg) {
  const len = msg.length;

  const padLen = (len % 64 < 56) ? (56 - len % 64) : (120 - len % 64);
  const buf = Buffer.alloc(len + padLen + 8);
  msg.copy(buf, 0);
  buf[len] = 0x80;
  const bits = BigInt(len) * 8n;
  buf.writeUInt32BE(Number((bits >> 32n) & 0xFFFFFFFFn), len + padLen);
  buf.writeUInt32BE(Number(bits & 0xFFFFFFFFn), len + padLen + 4);

  let V = SM3_IV.slice();
  const groups = buf.length / 64;
  for (let g = 0; g < groups; g++) {
    const B = buf.subarray(g * 64, (g + 1) * 64);
    const W = new Array(68);
    for (let i = 0; i < 16; i++) W[i] = B.readUInt32BE(i * 4);
    for (let j = 16; j < 68; j++) {
      const x = W[j - 16] ^ W[j - 9] ^ rotl32(W[j - 3], 15);
      const p1 = x ^ rotl32(x, 15) ^ rotl32(x, 23);
      W[j] = (p1 ^ rotl32(W[j - 13], 7) ^ W[j - 6]) >>> 0;
    }
    const W1 = new Array(64);
    for (let j = 0; j < 64; j++) W1[j] = (W[j] ^ W[j + 4]) >>> 0;

    let [A, Bb, C, D, E, F, G, H] = V;
    for (let j = 0; j < 64; j++) {
      const T = j < 16 ? 0x79cc4519 : 0x7a879d8a;
      const SS1 = rotl32((rotl32(A, 12) + E + rotl32(T, j)) & 0xFFFFFFFF, 7);
      const SS2 = SS1 ^ rotl32(A, 12);
      const FF = j < 16 ? (A ^ Bb ^ C) : ((A & Bb) | (A & C) | (Bb & C));
      const GG = j < 16 ? (E ^ F ^ G) : ((E & F) | ((~E) & G));
      const TT1 = (FF + D + SS2 + W1[j]) & 0xFFFFFFFF;
      const TT2 = (GG + H + SS1 + W[j]) & 0xFFFFFFFF;
      D = C;
      C = rotl32(Bb, 9);
      Bb = A;
      A = TT1;
      H = G;
      G = rotl32(F, 19);
      F = E;
      E = (TT2 ^ rotl32(TT2, 9) ^ rotl32(TT2, 17)) >>> 0;
    }
    const NV = [A ^ V[0], Bb ^ V[1], C ^ V[2], D ^ V[3], E ^ V[4], F ^ V[5], G ^ V[6], H ^ V[7]];
    V = NV.map((x) => x >>> 0);
  }
  const out = Buffer.alloc(32);
  V.forEach((v, i) => out.writeUInt32BE(v >>> 0, i * 4));
  return out;
}

const U64M = 0xFFFFFFFFFFFFFFFFn;
const U64Z = 0x3DC94C3A046D678Bn;
function rotl64(v, n) { return ((v << n) | (v >> (64n - n))) & U64M; }
function rotr64(v, n) { return ((v << (64n - n)) | (v >> n)) & U64M; }
function simonKeyExpand(k) {
  const key = new Array(72).fill(0n);
  key[0] = k[0]; key[1] = k[1]; key[2] = k[2]; key[3] = k[3];
  for (let i = 4; i < 72; i++) {
    let tmp = rotr64(key[i - 1], 3n);
    tmp = tmp ^ key[i - 3];
    tmp = tmp ^ rotr64(tmp, 1n);
    const zbit = (U64Z >> BigInt((i - 4) % 62)) & 1n;
    key[i] = (((key[i - 4] ^ U64M) ^ tmp ^ zbit ^ 3n) & U64M);
  }
  return key;
}
function simonEnc(pt, k) {
  const key = simonKeyExpand(k);
  let xi = pt[0], xi1 = pt[1];
  for (let i = 0; i < 72; i++) {
    const tmp = xi;
    const f = ((rotl64(xi, 1n) & rotl64(xi, 8n)) ^ rotl64(xi, 2n)) & U64M;
    xi = (xi1 ^ f ^ key[i]) & U64M;
    xi1 = tmp;
  }
  return [xi, xi1];
}

function pbEncode(fields) {
  const parts = [];
  const pushVarint = (v) => {
    let x = BigInt(v);
    const tmp = [];
    for (;;) {
      if (x >= 0x80n) { tmp.push(Number((x & 0x7Fn) | 0x80n)); x >>= 7n; }
      else { tmp.push(Number(x)); break; }
    }
    parts.push(Buffer.from(tmp));
  };
  for (const f of fields) {
    pushVarint(BigInt(f.idx) * 8n + (f.t === 'v' ? 0n : 2n));
    if (f.t === 'v') pushVarint(f.val);
    else {
      const b = Buffer.isBuffer(f.val) ? f.val : Buffer.from(String(f.val), 'utf8');
      pushVarint(b.length);
      parts.push(b);
    }
  }
  return Buffer.concat(parts);
}

const ARGUS_SIGN_KEY = Buffer.from('ac1adaae95a7af94a5114ab3b3a97dd80050aa0a39314c40528caec95256c28c', 'hex');
function bodyHash(stub) {
  const input = stub ? Buffer.from(stub, 'hex') : Buffer.alloc(16);
  return sm3(input).subarray(0, 6);
}
function queryHash(query) {
  return sm3(Buffer.from(String(query || ''), 'utf8')).subarray(0, 6);
}
function argusGetSign(o) {
  const ts = o.ts || Math.floor(Date.now() / 1000);
  const rand3 = o.rand !== undefined ? o.rand : crypto.randomInt(0, 0x80000000);
  const fields = [
    { idx: 1, t: 'v', val: 1077940818 },
    { idx: 2, t: 'v', val: 2 },
    { idx: 3, t: 'v', val: rand3 },
    { idx: 4, t: 'b', val: String(o.aid) },
    { idx: 5, t: 'b', val: String(o.device_id) },
    { idx: 6, t: 'b', val: String(o.license_id) },
    { idx: 7, t: 'b', val: String(o.app_version) },
    { idx: 8, t: 'b', val: String(o.sdk_version) },
    { idx: 9, t: 'v', val: o.sdk_version_int },
    { idx: 10, t: 'b', val: Buffer.alloc(8) },
    { idx: 11, t: 'v', val: 0 },
    { idx: 12, t: 'v', val: BigInt(ts) * 2n },
    { idx: 13, t: 'b', val: bodyHash(o.stub) },
    { idx: 14, t: 'b', val: queryHash(o.query) },
    { idx: 15, t: 'pb', val: pbEncode([
      { idx: 1, t: 'v', val: 1 },
      { idx: 2, t: 'v', val: 1 },
      { idx: 3, t: 'v', val: 1 },
      { idx: 7, t: 'v', val: 3348294860 },
    ]) },
    { idx: 16, t: 'b', val: '' },
    { idx: 20, t: 'b', val: 'none' },
    { idx: 21, t: 'v', val: 738 },
    { idx: 25, t: 'v', val: 2 },
    { idx: 26, t: 'b', val: String(o.install_id) },
  ];
  if (o.device_type) fields.push({ idx: 23, t: 'pb', val: pbEncode([{ idx: 1, t: 'b', val: String(o.device_type) }]) });

  const pb = pbEncode(fields);
  const padded = Buffer.concat([pb, Buffer.alloc(16 - (pb.length % 16), 16 - (pb.length % 16))]);

  const sm3Key = sm3(Buffer.concat([ARGUS_SIGN_KEY, Buffer.from([0xf2, 0x81, 0x61, 0x6f]), ARGUS_SIGN_KEY]));
  const simonKey = [0, 1, 2, 3].map((i) => sm3Key.readBigUInt64LE(i * 8));

  const enc = Buffer.alloc(padded.length);
  for (let i = 0; i < padded.length / 16; i++) {
    const blk = padded.subarray(i * 16, (i + 1) * 16);
    const ct = simonEnc([blk.readBigUInt64LE(0), blk.readBigUInt64LE(8)], simonKey);
    enc.writeBigUInt64LE(ct[0], i * 16);
    enc.writeBigUInt64LE(ct[1], i * 16 + 8);
  }

  const bbuf = Buffer.concat([Buffer.from([0xf2, 0xf7, 0xfc, 0xff, 0xf2, 0xf7, 0xfc, 0xff]), enc]);
  for (let i = 8; i < bbuf.length; i++) bbuf[i] ^= bbuf[i % 8];
  const rev = Buffer.from(bbuf).reverse();

  const payload = Buffer.concat([
    Buffer.from([0xa6, 0x6e, 0xad, 0x9f, 0x77, 0x01, 0xd0, 0x0c, 0x18]),
    rev,
    Buffer.from([0x61, 0x6f]),
  ]);
  const aesKey = crypto.createHash('md5').update(ARGUS_SIGN_KEY.subarray(0, 16)).digest();
  const aesIv = crypto.createHash('md5').update(ARGUS_SIGN_KEY.subarray(16)).digest();
  const c = crypto.createCipheriv('aes-128-cbc', aesKey, aesIv);
  const ct = Buffer.concat([c.update(payload), c.final()]);
  return Buffer.concat([Buffer.from([0xf2, 0x81]), ct]).toString('base64');
}

function ladonEncrypt(ts, licenseId, aid, randBytes) {
  const rb = randBytes || crypto.randomBytes(4);
  const dataStr = `${ts}-${licenseId}-${aid}`;
  const keygen = Buffer.concat([Buffer.from(rb), Buffer.from(String(aid), 'utf8')]);
  const md5hexBytes = crypto.createHash('md5').update(keygen).digest();

  const table = Buffer.alloc(34 * 8);
  md5hexBytes.copy(table, 0);
  let k1 = table.readBigUInt64LE(8);
  let k2 = table.readBigUInt64LE(0);
  for (let j = 2; j < 34; j++) {
    const rorK1_8 = ((k1 & 0xFFFFFFFFFFFFFF00n) >> 8n) | ((k1 & 0xFFn) << 56n);
    let tmp = (rorK1_8 + k2) & U64M;
    tmp = tmp ^ BigInt(j - 2);
    const rorK2_61 = ((k2 & 0x1FFFFFFFFFFFFFFFn) << 3n) | ((k2 & 0xE000000000000000n) >> 61n);
    const nk = (tmp ^ rorK2_61) & U64M;
    table.writeBigUInt64LE(nk, j * 8);
    k2 = k1;
    k1 = nk;
  }

  const data = Buffer.from(dataStr, 'utf8');
  const size = data.length;
  const mod = size % 16;
  const newSize = mod > 0 ? size + (16 - mod) : size;
  const padded = Buffer.alloc(newSize);
  data.copy(padded, 0);
  if (mod > 0) {
    const padByte = 16 - mod;
    padded.fill(padByte, size, newSize);
  }
  const out = Buffer.alloc(newSize);
  for (let i = 0; i < newSize / 16; i++) {
    const blk = padded.subarray(i * 16, (i + 1) * 16);
    let d0 = blk.readBigUInt64LE(0);
    let d1 = blk.readBigUInt64LE(8);
    for (let r = 0; r < 0x22; r++) {
      const keyVal = table.readBigUInt64LE(r * 8);
      const rorD1_8 = ((d1 & 0xFFFFFFFFFFFFFF00n) >> 8n) | ((d1 & 0xFFn) << 56n);
      d1 = (keyVal ^ ((d0 + rorD1_8) & U64M)) & U64M;
      const rorD0_61 = ((d0 & 0x1FFFFFFFFFFFFFFFn) << 3n) | ((d0 & 0xE000000000000000n) >> 61n);
      d0 = (d1 ^ rorD0_61) & U64M;
    }
    out.writeBigUInt64LE(d0, i * 16);
    out.writeBigUInt64LE(d1, i * 16 + 8);
  }
  return Buffer.concat([Buffer.from(rb), out]).toString('base64');
}

const GORGON_HEX = [0x1e, 0x40, 0xe0, 0xd9, 0x93, 0x45, 0x00, 0xb4];
function rc4Xor(input, keyBytes) {
  const sbox = [];
  for (let i = 0; i < 256; i++) sbox[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + sbox[i] + keyBytes[i % keyBytes.length]) % 256;
    const t = sbox[i]; sbox[i] = sbox[j]; sbox[j] = t;
  }
  const out = Buffer.from(input);
  let iPtr = 0, jPtr = 0;
  for (let idx = 0; idx < out.length; idx++) {
    iPtr = (iPtr + 1) % 256;
    jPtr = (sbox[iPtr] + jPtr) % 256;
    const t = sbox[iPtr]; sbox[iPtr] = sbox[jPtr]; sbox[jPtr] = t;
    out[idx] ^= sbox[(sbox[iPtr] + sbox[jPtr]) % 256];
  }
  return out;
}
function customByteHandle(input) {
  const out = Buffer.from(input);
  for (let i = 0; i < 20; i++) {
    const A = out[i];
    const hx = A.toString(16).padStart(2, '0');
    const B = parseInt(hx[1] + hx[0], 16);
    const C = out[(i + 1) % 20];
    const D = B ^ C;
    let E = 0;
    for (let b = 0; b < 8; b++) if (D & (1 << b)) E |= 1 << (7 - b);
    out[i] = (~E ^ 20) & 0xFF;
  }
  return out;
}
function gorgonCalculate(pathQuery, stub, cookieStr, khronosStr) {
  const gi = Buffer.alloc(20);
  crypto.createHash('md5').update(Buffer.from(pathQuery, 'utf8')).digest().subarray(0, 4).copy(gi, 0);
  if (stub) crypto.createHash('md5').update(Buffer.from(stub, 'utf8')).digest().subarray(0, 4).copy(gi, 4);
  if (cookieStr) crypto.createHash('md5').update(Buffer.from(cookieStr, 'utf8')).digest().subarray(0, 4).copy(gi, 8);
  gi.writeUInt32BE(parseInt(khronosStr, 10) >>> 0, 16);
  const handled = customByteHandle(rc4Xor(gi, GORGON_HEX));
  const hex = [...handled].map((b) => b.toString(16).padStart(2, '0')).join('');
  const prefix = [GORGON_HEX[7], GORGON_HEX[3], GORGON_HEX[1], GORGON_HEX[6]]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
  return '0404' + prefix + hex;
}

function signHeaders(method, url, bodyBuf) {
  const body = bodyBuf && bodyBuf.length ? bodyBuf : null;
  const stub = (String(method).toUpperCase() === 'POST' && body)
    ? crypto.createHash('md5').update(body).digest('hex').toUpperCase() : null;
  const ts = Math.floor(Date.now() / 1000);
  const u = new URL(url);
  const pathQuery = u.pathname + (u.search || '');
  const headers = {
    'user-agent': PROF.user_agent,
    'accept-encoding': 'gzip, deflate',
    'sdk-version': '2',
    'age-range': '5',
    'accept': 'application/json; charset=utf-8,application/x-protobuf',
    'x-tt-dm-status': 'login=0;ct=1;rt=8',
    'passport-sdk-version': '1',
    'x-vc-bdturing-sdk-version': '2.4.4.i18n',
    'X-Khronos': String(ts),
    'X-Gorgon': gorgonCalculate(pathQuery, stub, '', String(ts)),
    'X-Ladon': ladonEncrypt(ts, PROF.license_id, PROF.aid),
    'X-Argus': argusGetSign({
      query: u.search ? u.search.slice(1) : '',
      stub, ts,
      device_id: PROF.device_id,
      install_id: PROF.install_id,
      app_version: PROF.app_version,
      sdk_version: PROF.sdk_version,
      sdk_version_int: PROF.sdk_version_int,
      aid: PROF.aid,
      license_id: PROF.license_id,
      device_type: PROF.device_type,
    }),
    'x-ss-req-ticket': String(Date.now()),
  };
  if (process.env.VLID) {
    headers['X-Ladon'] = ladonEncrypt(ts, process.env.VLID, PROF.aid);
    headers['X-Argus'] = argusGetSign({
      query: u.search ? u.search.slice(1) : '',
      stub, ts,
      device_id: PROF.device_id,
      install_id: PROF.install_id,
      app_version: PROF.app_version,
      sdk_version: PROF.sdk_version,
      sdk_version_int: PROF.sdk_version_int,
      aid: PROF.aid,
      license_id: process.env.VLID,
      device_type: PROF.device_type,
    });
  }

  if (stub) headers['x-ss-stub'] = stub;
  return headers;
}

function request(method, url, headers, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const mod = u.protocol === 'https:' ? https : http;
    const req = mod.request(u, { method, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        let buf = Buffer.concat(chunks);
        const enc = (res.headers['content-encoding'] || '').toLowerCase();
        try {
          if (enc === 'gzip') buf = zlib.gunzipSync(buf);
          else if (enc === 'deflate') buf = zlib.inflateSync(buf);
          else if (enc === 'br') buf = zlib.brotliDecompressSync(buf);
        } catch (e) { }
        resolve({ status: res.statusCode, body: buf, headers: res.headers });
      });
    });
    req.on('error', reject);
    req.setTimeout(30000, () => req.destroy(new Error('timeout')));
    if (body) req.write(body);
    req.end();
  });
}

function losslessJsonParse(text) {
  const fixed = text.replace(
    /("(?:[A-Za-z0-9_]*?(?:id|ids|Id|Ids))"\s*:\s*)(-?\d{16,})(\s*[,}\]])/g,
    (m, p1, p2, p3) => p1 + '"' + p2 + '"' + p3
  );
  return JSON.parse(fixed);
}

// ================= CLI =================
function parseOpts(args) {
  const q = [];
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const k = args[i].slice(2);
      if (i + 1 < args.length && !args[i + 1].startsWith('--')) { opts[k] = args[++i]; }
      else opts[k] = true;
    } else q.push(args[i]);
  }
  return { q: q.join(' '), opts };
}

async function rawGet(epKey, overrides) {
  const url = buildUrl(epKey, overrides);
  const headers = signHeaders('GET', url, null);
  const r = await request('GET', url, headers, null);
  return { status: r.status, url, text: r.body.toString('utf8') };
}

function cleanSearch(o) {
  if (process.env.RAW) return show('SEARCH', o);
  console.log('=== SEARCH ===');
  try {
    const j = losslessJsonParse(o.text);
    const data = j.data || {};
    const rows = [];
    const walk = (n) => {
      if (Array.isArray(n)) n.forEach(walk);
      else if (n && typeof n === 'object') {
        if (n.book_name) rows.push(n);
        Object.values(n).forEach(walk);
      }
    };
    walk(data.search_data || []);
    if (!rows.length) {
      console.log('Tidak ada hasil.');
      return;
    }
    const seen = new Set();
    let i = 0;
    for (const r of rows) {
      if (seen.has(r.book_id)) continue;
      seen.add(r.book_id);
      i++;
      console.log(String(i).padStart(2) + '. ' + r.book_name + (r.tag ? '  [' + r.tag + ']' : '') + '  id=' + r.book_id);
    }
    console.log('---');
    console.log('offset berikutnya: ' + (data.next_offset || 0) + ' | has_more: ' + (data.has_more || false));
  } catch (e) {
    console.log(o.text.slice(0, 3000));
  }
}

function cleanDrama(o) {
  if (process.env.RAW) return show('DRAMA', o);
  console.log('=== DRAMA ===');
  try {
    const t = o.text.split('\n... (dipotong)')[0];
    const j = losslessJsonParse(t.endsWith('}') ? t : t + '}');
    const data = j.data || {};
    const rows = [];
    let title = '';
    const walk = (n) => {
      if (Array.isArray(n)) n.forEach(walk);
      else if (n && typeof n === 'object') {
        if (n.vid && n.vid_index) rows.push(n);
        if (typeof n.title === 'string' && n.title.length > 3 && (!title || n.title.length < title.length)) title = n.title;
        Object.values(n).forEach(walk);
      }
    };
    walk(data);
    if (data.title) title = data.title;
    if (title && title.length > 90) title = title.slice(0, 87) + '...';
    console.log('Judul  : ' + (title || '(tidak ada)'));
    console.log('Series : ' + (data.series_id || '(?)'));
    console.log('Episode: ' + rows.length);
    const seen = new Set();
    rows.sort((a, b) => (a.vid_index || 0) - (b.vid_index || 0));
    for (const r of rows) {
      if (seen.has(r.vid)) continue;
      seen.add(r.vid);
      const dur = r.duration ? (r.duration > 1000 ? Math.round(r.duration / 1000) : r.duration) + 's' : '';
      console.log('  Ep.' + r.vid_index + '  vid=' + r.vid + '  ' + dur);
    }

    console.log('---');
    console.log('Detail 1 episode: node melolo.cjs dramamodel <vid>');
  } catch (e) {
    console.log(o.text.slice(0, 3000));
  }
}

function show(label, o) {
  console.log('=== ' + label + ' ===');
  if (process.env.FULLURL) console.log('FULLURL : ' + o.url); else console.log('URL : ' + o.url.slice(0, 120) + '...');
  console.log('HTTP: ' + o.status);
  try {
    const j = losslessJsonParse(o.text);
    console.log(JSON.stringify(j, null, 2).slice(0, 8000));
    if (JSON.stringify(j).length > 8000) console.log('... (dipotong)');
  } catch (e) {
    console.log(o.text.slice(0, 4000));
  }
}


// URL persis seperti request app (harvest VM) — wajib untuk endpoint video via oracle
const APP_QUERY = [
  ['iid', PROF.install_id], ['device_id', PROF.device_id], ['ac', 'mobile'], ['channel', PROF.channel],
  ['aid', String(PROF.aid)], ['app_name', 'Melolo'], ['version_code', PROF.version_code],
  ['version_name', PROF.version_name], ['device_platform', 'android'], ['os', 'android'], ['ssmix', 'a'],
  ['device_type', PROF.device_type], ['device_brand', PROF.device_brand], ['language', 'in'],
  ['os_api', String(PROF.os_api)], ['os_version', PROF.os_version], ['openudid', process.env.VOUID || PROF.openudid || '6581efa5872aab8a'],
  ['manifest_version_code', PROF.manifest_version_code], ['resolution', PROF.resolution], ['dpi', PROF.dpi],
  ['update_version_code', PROF.update_version_code], ['current_region', 'CN'], ['app_language', 'id'],
  ['sys_language', 'in'], ['app_region', 'CN'], ['sys_region', 'ID'], ['user_language', 'id'],
  ['time_zone', 'GMT'], ['ui_language', 'in'], ['cdid', PROF.cdid],
].map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');

function appExactUrl(epKey) {
  const ep = EP[epKey];
  if (!ep) throw new Error('endpoint nggak dikenal: ' + epKey);
  const _u = HOST + ep.path + '?' + APP_QUERY; if (process.env.DEBUG_URL) console.error('[URL]', _u); return _u;
}

async function oracleRequest(url, body) {
  if (process.env.ORACLE === '0') return null;
  const payload = JSON.stringify({ url, body: body || null });
  return new Promise((resolve) => {
    try {
      const mod = (http && http.request) ? http : require('http');
      const rq = mod.request({
        host: process.env.ORACLE_HOST || '100.97.153.107', port: process.env.ORACLE_PORT || 8765,
        path: '/req', method: 'POST',
        headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) },
        timeout: 45000,
      }, (res) => {
        let buf = '';
        res.on('data', (c) => { buf += c; });
        res.on('end', () => {
          try {
            const j = JSON.parse(buf);
            if (j.status && j.body != null) resolve({ status: j.status, body: Buffer.from(j.body) });
            else resolve(null);
          } catch (e) { resolve(null); }
        });
      });
      rq.on('timeout', () => { rq.destroy(); resolve(null); });
      rq.on('error', () => resolve(null));
      rq.write(payload);
      rq.end();
    } catch (e) { resolve(null); }
  });
}

async function postJson(epKey, id) {
  const useOracle = process.env.ORACLE !== '0';
  const url = (useOracle && (epKey === 'videomodel' || epKey === 'multimodel' || epKey === 'multivideo' || epKey === 'video'))
    ? appExactUrl(epKey) : buildUrl(epKey, {});
  let body;
  if (epKey === 'video') {
    body = JSON.stringify({
      biz_param: { detail_page_version: 0, disable_digg_stat: false, page_count: 300, disable_video_relate_book: false,
        from_video_id: "", need_all_video_definition: false, need_mp4_align: false, source: 4,
        use_os_player: false, use_server_dns: false, video_id_type: 1 },
      series_id: String(id),
    });
  } else if (epKey === 'multivideo') {
    body = JSON.stringify({
      biz_param: { detail_page_version: 0, device_level: 3, disable_digg_stat: false, disable_video_relate_book: false,
        need_all_video_definition: true, need_mp4_align: false, use_os_player: false, use_server_dns: false,
        video_id_type: 0, video_platform: 3 },
      content_type: 1004,
      video_id: String(id),
    });
  } else if (epKey === 'multimodel') {
    body = JSON.stringify({
      biz_param: { detail_page_version: 0, device_level: 3, disable_digg_stat: false, disable_video_relate_book: false,
        need_all_video_definition: true, need_mp4_align: false, use_os_player: false, use_server_dns: false,
        video_platform: 1024 },
      mixed_video_id_map: { "1004": [String(id)] },
      video_id: String(id),
    });
  } else {
    body = JSON.stringify({
      biz_param: { detail_page_version: 0, device_level: 3, disable_digg_stat: false, disable_video_relate_book: false,
        from_video_id: "", need_all_video_definition: true, need_mp4_align: false, source: 4,
        use_os_player: false, use_server_dns: false, video_id_type: 0, video_platform: 3 },
      content_type: 1004,
      video_id: String(id),
    });
  }
  if (process.env.VBODY) body = process.env.VBODY;
  const headers = signHeaders('POST', url, Buffer.from(body));
  if (process.env.VCOOKIE) headers.cookie = process.env.VCOOKIE;
  if (process.env.VHDR) Object.assign(headers, JSON.parse(process.env.VHDR));
  headers['content-type'] = 'application/json; charset=utf-8';
  if (process.env.DEBUG_URL) console.error("[REQ]", url, body.slice(0, 400));
  const orc = await oracleRequest(url, body);
  if (orc) return { status: orc.status, url: url + ' [oracle]', text: orc.body.toString('utf8') };
  const r = await request('POST', url, headers, body);
  return { status: r.status, url, text: r.body.toString('utf8') };
}


async function main() {
  await loadMods();
  const [, , cmd, ...args] = process.argv;
  const { q, opts } = parseOpts(args || []);
  if (!cmd || cmd === 'help') {
    console.log('Melolo CLI v1 (com.worldance.drama 5.5.1 / tmtreader API — hasil RE statis)');
    console.log('  node melolo.cjs home [n]              # bookmall tab (feed utama)');
    console.log('  node melolo.cjs search <query>        # pencarian buku/drama');
    console.log('  node melolo.cjs suggest <query>       # suggestion search');
    console.log('  node melolo.cjs book <book_id>        # directory/chapter list');
    console.log('  node melolo.cjs drama <series_id>     # detail drama (POST video_detail)');
    console.log('  node melolo.cjs dramamodel <video_id> # URL episode (POST video_model)');
    console.log('  node melolo.cjs url <video_id> [--def 360p] # decode URL MP4 siap download');
    console.log('  node melolo.cjs read <book_id> <item_id>   # isi chapter');
    console.log('  node melolo.cjs video <video_id>      # detail video (short drama)');
    console.log('  node melolo.cjs category              # daftar kategori');
    console.log('  node melolo.cjs shelf                 # bookshelf (butuh login token)');
    console.log('  node melolo.cjs ep <key> [--k v ...]  # panggil endpoint EP apa pun');
    console.log('  node melolo.cjs region [KODE]         # set region/bahasa');
    console.log('  node melolo.cjs sign                  # demo header signature');
    return;
  }
  if (cmd === 'region') { console.log(REGION_KEY, JSON.stringify(REG)); return; }
  if (cmd === 'sign') {
    const url = buildUrl('tab', {});
    const h = signHeaders('GET', url, null);
    for (const [k, v] of Object.entries(h)) console.log(k + ': ' + (k.toLowerCase().includes('argus') ? v.slice(0, 50) + '... (' + v.length + ' B)' : v));
    return;
  }
  if (cmd === 'home') {
    const o = await rawGet('tab', { count: opts.count || opts.n || '20' });
    show('BOOKMALL TAB', o);
  } else if (cmd === 'search') {
    if (!q) throw new Error('query kosong. Contoh: node melolo.cjs search "alpha king"');
    const o = await rawGet('search', { query: q, offset: opts.offset || '0', limit: opts.count || '10' });
    cleanSearch(o);
  } else if (cmd === 'suggest') {
    const o = await rawGet('suggest', { keyword: q || '' });
    show('SUGGEST', o);
  } else if (cmd === 'book') {
    const o = await rawGet('directory', { book_id: q || opts.book_id || '0' });
    show('BOOK DIRECTORY ' + q, o);
  } else if (cmd === 'drama') {
    const o = await postJson('video', q);
    cleanDrama(o);
  } else if (cmd === 'getvideo') {
    if (!q) throw new Error('pakai: node melolo.cjs getvideo "<judul drama>" [ep] [--def 360p]');
    const def = opts.def || process.env.DEF || null;
    const epFilter = (args[1] && !args[1].startsWith('--')) ? parseInt(args[1], 10) : null;
    const so0 = await rawGet('search', { query: q, offset: '0', limit: '30' });
    const sj0 = losslessJsonParse(so0.text);
    const rows = [];
    const walk = (n) => {
      if (Array.isArray(n)) n.forEach(walk);
      else if (n && typeof n === 'object') {
        if (n.book_name && n.book_id) rows.push(n);
        Object.values(n).forEach(walk);
      }
    };
    walk(sj0.data || {});
    const qw = q.toLowerCase().split(/\s+/).filter(Boolean);
    const score = (t) => qw.reduce((s, w) => s + (t.toLowerCase().includes(w) ? 1 : 0), 0) / qw.length;
    // pagination: cari di 4 halaman berikut kalau belum ada yang cocok semua kata
    for (let off = 30; off < 120 && !rows.some((r) => score(r.book_name || '') === 1); off += 30) {
      const so = await rawGet('search', { query: q, offset: String(off), limit: '30' });
      walk(losslessJsonParse(so.text).data || {});
    }
    if (!rows.length) throw new Error('drama "' + q + '" gak ketemu di search');
    const best = rows.reduce((a, b) => (score(b.book_name || '') > score(a.book_name || '') ? b : a));
    if (opts.id) {
      best.book_id = String(opts.id);
      console.log('Override id via --id: ' + opts.id);
    }
    console.log('Drama : ' + best.book_name + '  (id=' + best.book_id + ')');
    if (score(best.book_name || '') < 1 && !opts.id) {
      console.log('(judul persis gak ada di index search — pakai --id <series_id> kalau ini bukan drama yang dimaksud)');
    }
    const do_ = await postJson('video', String(best.book_id));
    const dj = losslessJsonParse(do_.text);
    if (!dj || dj.code !== 0) throw new Error('drama API code ' + (dj && dj.code) + ' ' + ((dj && dj.message) || ''));
    const eps = [];
    const walk2 = (n) => {
      if (Array.isArray(n)) n.forEach(walk2);
      else if (n && typeof n === 'object') {
        if (n.vid && n.vid_index) eps.push(n);
        Object.values(n).forEach(walk2);
      }
    };
    walk2(dj.data || {});
    const seen = new Set();
    const list = eps.filter((r) => !seen.has(r.vid) && seen.add(r.vid)).sort((a, b) => (a.vid_index || 0) - (b.vid_index || 0));
    const targets = epFilter ? list.filter((r) => r.vid_index === epFilter) : list;
    if (!targets.length) throw new Error('ep ' + epFilter + ' gak ada (total ' + list.length + ')');
    console.log('Episode total: ' + list.length + (epFilter ? ' | minta: Ep.' + epFilter : ''));
    for (const r of targets) {
      try {
        const vo = await postJson('multimodel', String(r.vid));
        const vj = losslessJsonParse(vo.text);
        const d = vj && vj.code === 0 && vj.data && vj.data[String(r.vid)];
        if (!d) throw new Error((vj && vj.message) || 'no data');
        const vm = losslessJsonParse(typeof d.video_model === 'string' ? d.video_model : JSON.stringify(d.video_model));
        const vl = (vm && vm.video_list) || {};
        const keys = Object.keys(vl);
        const pick = def ? keys.find((k) => vl[k].definition === def) : keys[keys.length - 1];
        if (!pick) throw new Error('def ' + def + ' tidak ada (' + keys.map((k) => vl[k].definition).join(',') + ')');
        const v = vl[pick];
        const url = Buffer.from(String(v.main_url || v.backup_url_1), 'base64').toString('utf8');
        console.log('Ep.' + r.vid_index + '\t[' + v.definition + (v.encrypt ? ' encrypt' : '') + ']');
        console.log('  ' + url);
        if (opts.download || process.env.DOWNLOAD) {
          const fs2 = require('fs');
          const dir = opts.outdir || 'mp4_getvideo';
          fs2.mkdirSync(dir, { recursive: true });
          const out = dir + '/Ep.' + String(r.vid_index).padStart(2, '0') + '.mp4';
          console.log('  -> download ke ' + out);
          require('child_process').execSync('curl -s -o "' + out + '" "' + url + '"', { stdio: 'inherit', timeout: 600000 });
        }
      } catch (e) {
        console.log('Ep.' + r.vid_index + '\tGAGAL: ' + String(e.message).slice(0, 80));
      }
    }
  } else if (cmd === 'allep') {
    if (!q) throw new Error('pakai: node melolo.cjs allep <series_id> [--def 360p]');
    const def = opts.def || process.env.DEF || null;
    const o = await postJson('video', q);
    const j = losslessJsonParse(o.text);
    if (!j || j.code !== 0) throw new Error('drama API code ' + (j && j.code) + ' ' + ((j && j.message) || o.text.slice(0, 120)));
    const rows = [];
    const walk = (n) => {
      if (Array.isArray(n)) n.forEach(walk);
      else if (n && typeof n === 'object') {
        if (n.vid && n.vid_index) rows.push(n);
        Object.values(n).forEach(walk);
      }
    };
    walk(j.data || {});
    const seen = new Set();
    const eps = rows.filter((r) => !seen.has(r.vid) && seen.add(r.vid)).sort((a, b) => (a.vid_index || 0) - (b.vid_index || 0));
    console.log('=== ALLEP series ' + q + ' — ' + eps.length + ' episode ===');
    for (const r of eps) {
      try {
        const vo = await postJson('multimodel', String(r.vid));
        const vj = losslessJsonParse(vo.text);
        const d = vj && vj.code === 0 && vj.data && vj.data[String(r.vid)];
        if (!d) throw new Error((vj && vj.message) || 'no data');
        const vm = losslessJsonParse(typeof d.video_model === 'string' ? d.video_model : JSON.stringify(d.video_model));
        const vl = (vm && vm.video_list) || {};
        const keys = Object.keys(vl);
        const pick = def ? keys.find((k) => vl[k].definition === def) : keys[keys.length - 1];
        if (!pick) throw new Error('def ' + def + ' tidak ada (' + keys.map((k) => vl[k].definition).join(',') + ')');
        const v = vl[pick];
        const url = Buffer.from(String(v.main_url || v.backup_url_1), 'base64').toString('utf8');
        console.log('Ep.' + r.vid_index + '\tvid=' + r.vid + '\t[' + v.definition + ' ' + (v.encrypt ? 'encrypt' : 'clear') + ']');
        console.log('  ' + url);
      } catch (e) {
        console.log('Ep.' + r.vid_index + '\tvid=' + r.vid + '\tGAGAL: ' + String(e.message).slice(0, 80));
      }
    }
  } else if (cmd === 'read') {
    const o = await rawGet('items', { book_id: q || '0', item_id: args[1] || '0' });
    show('READ ' + q + ' item ' + args[1], o);
  } else if (cmd === 'video') {
    const o = await postJson('video', q || '0');
    let j;
    try { j = JSON.parse(o.text); } catch (e) { j = null; }
    const data = j && j.data ? j.data : null;
    const info = data && (data.series || data.video || data);
    const title = info && (info.title || info.series_title || info.book_name || info.display_title);
    if (j && Number(j.code) === 0) {
      console.log('=== SERIES ' + q + (title ? ' : ' + String(title).slice(0, 70) : '') + ' ===');
      if (process.env.RAW) { console.log(o.text); return; }
      if (title) {
        console.log('=== SERIES ' + q + ' : ' + String(title).slice(0, 70) + ' ===');
        show('VIDEO DETAIL ' + q, o);
        return;
      }
      show('VIDEO DETAIL ' + q, o);
      return;
    }
    console.log('=== VIDEO ' + q + ' ===');
    console.log('app API code=' + (j && j.code) + ' (' + (j && j.message) + ')');
    console.log('id ini kemungkinan EPISODE id (bukan series). Pilihan:');
    console.log('  node melolo.cjs drama <series_id>   # episode list');
  } else if (cmd === 'multivideo') {
    const o = await postJson('multivideo', q || '0');
    show('MULTI VIDEO DETAIL ' + q, o);
  } else if (cmd === 'dramamodel') {
    const o = await postJson('multimodel', q || '0');
    show('VIDEO MODEL ' + q, o);
  } else if (cmd === 'url') {
    if (!q) throw new Error('pakai: node melolo.cjs url <video_id> [def]');
    const vid = String(q).trim().split(/\s+/)[0]; const o = await postJson('multimodel', vid);
    const j = losslessJsonParse(o.text);
    if (!j || j.code !== 0) throw new Error('API code ' + (j && j.code) + ' ' + ((j && j.message) || o.text.slice(0, 120)));
    const d = j.data && j.data[vid];
    if (!d) throw new Error('data kosong untuk vid ' + q);
    const vmStr = d.video_model || '';
    const vm = losslessJsonParse(typeof vmStr === 'string' ? vmStr : JSON.stringify(vmStr));
    const vl = (vm && vm.video_list) || {};
    const want = opts.def || process.env.DEF;
    for (const [k, v] of Object.entries(vl)) {
      const dec = (s) => Buffer.from(String(s), 'base64').toString('utf8');
      if (want && v.definition !== want) continue;
      console.log('[' + v.definition + ' ' + (v.codec_type || '') + ' ' + (v.vtype || '') + (v.encrypt ? ' encrypt' : '') + ']');
      if (v.main_url) console.log('  main  : ' + dec(v.main_url));
      if (v.backup_url_1) console.log('  backup: ' + dec(v.backup_url_1));
    }
  } else if (cmd === 'multimodel') {
    const o = await postJson('multimodel', q || '0');
    show('MULTI VIDEO MODEL ' + q, o);
  } else if (cmd === 'category') {
    const o = await rawGet('category', {});
    show('CATEGORY LIST', o);
  } else if (cmd === 'shelf') {
    const o = await rawGet('shelf', {});
    show('BOOKSHELF', o);
  } else if (cmd === 'ep') {
    if (!q || !EP[q]) throw new Error('endpoint nggak dikenal. Daftar: ' + Object.keys(EP).join(', '));
    const o = await rawGet(q, opts);
    show('EP ' + q.toUpperCase(), o);
  } else {
    console.log('perintah nggak dikenal: ' + cmd);
    process.exit(1);
  }
}

main().catch((e) => { console.error('ERROR:', e.message); console.error(e.stack); process.exit(1); });
