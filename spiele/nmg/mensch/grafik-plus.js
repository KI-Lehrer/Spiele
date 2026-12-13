/* Grafik-Plus: gemeinsame Grafik-Verbesserungen für die Tag-Spiele (Malmeer, Zahlental, Palmhafen).
   Gleiche Datei in jedem Spielordner. Direkt nach three.min.js laden.
   1. Farbmanagement: Farbangaben wie '#ff7a59' werden richtig (sRGB) umgerechnet. Vorher wirkten alle Farben blass.
   2. Qualitätsstufen (einfach, mittel, hoch) mit Bildraten-Wächter.
   3. Himmel mit Sonne und Wolkenschleiern, Wasser-Shader mit Wellen, Glitzern und Spiegelung.
   Braucht three.js r128 (global THREE). */
(function () {
'use strict';
const C = THREE.Color.prototype;
/* ---------- 1. Farbmanagement ----------
   three.js r128 rechnet Farben noch nicht um. Wir übernehmen das so, wie es neuere Versionen machen:
   Eingaben (Hex, CSS, HSL) gelten als sRGB und werden linear gespeichert, Ausgaben (getHex, getStyle) wieder sRGB. */
if (!C.__gpFarbe) {
  C.__gpFarbe = true;
  let tiefe = 0;
  const hin = name => { const f = C[name]; C[name] = function () { tiefe++; let r; try { r = f.apply(this, arguments); } finally { tiefe--; } if (tiefe === 0 && r === this) this.convertSRGBToLinear(); return r; }; };
  for (const n of ['setHex', 'setStyle', 'setHSL']) hin(n);
  const setOrig = C.set;
  C.set = function (v) { if (v && v.isColor) return this.copy(v); return setOrig.call(this, v); };
  const her = name => { const f = C[name]; C[name] = function () { const c = this.clone(); c.convertLinearToSRGB(); return f.apply(c, arguments); }; };
  for (const n of ['getHex', 'getHexString', 'getStyle', 'getHSL']) her(n);
  // Bilder aus Canvas und Dateien sind sRGB
  const CT = THREE.CanvasTexture;
  THREE.CanvasTexture = class extends CT { constructor() { super(...arguments); this.encoding = THREE.sRGBEncoding; } };
  const TL = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = function () { const t = TL.apply(this, arguments); t.encoding = THREE.sRGBEncoding; return t; };
}

/* ---------- 2. Qualitätsstufen ---------- */
const STUFEN = ['einfach', 'mittel', 'hoch'];
function waehle(pref, coarse, alteSpar) {
  if (STUFEN.includes(pref)) return pref;
  if (alteSpar === true) return 'einfach';
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (mem <= 2 || cores <= 2) return 'einfach';
  return coarse ? 'mittel' : 'hoch';
}
function einstellungen(stufe) {
  return {
    einfach: { stufe, pr: 1, aa: false, schatten: 0, wasser: false, himmel: true },
    mittel: { stufe, pr: 1.5, aa: true, schatten: 1024, wasser: true, himmel: true },
    hoch: { stufe, pr: 2, aa: true, schatten: 2048, wasser: true, himmel: true }
  }[stufe];
}
/* Renderer einrichten: richtige Ausgabe, Filmkurve (ACES), weiche Schatten */
function renderer(ren, q, belichtung) {
  ren.outputEncoding = THREE.sRGBEncoding;
  if (belichtung === false) ren.toneMapping = THREE.NoToneMapping; else { ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = belichtung || 1.15; }
  ren.shadowMap.enabled = !!q.schatten; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr));
}
/* Bildrate messen: unter 40 fps zuerst weniger Bildpunkte, dann kleinere Schatten. Gibt die Stufe der Absenkung zurück. */
function waechter(onLangsam) {
  let n = 0, t = 0, ruhe = 4;
  return dt => {
    if (document.hidden || dt > .25) return;
    if (ruhe > 0) { ruhe -= dt; return; }
    n++; t += dt;
    if (t >= 4) { const fps = n / t; n = 0; t = 0; if (fps < 40 && onLangsam(fps)) ruhe = 5; }
  };
}

/* ---------- 3a. Himmel ---------- */
function himmel(o) {
  o = o || {};
  const m = new THREE.ShaderMaterial({
    uniforms: {
      oben: { value: new THREE.Color(o.oben || '#3d9be0') }, horiz: { value: new THREE.Color(o.horizont || '#bfe9ff') }, unten: { value: new THREE.Color(o.unten || '#dff5ff') },
      sonne: { value: new THREE.Color(o.sonnenfarbe || '#fff3d6') }, dir: { value: (o.sonne || new THREE.Vector3(.5, .6, .35)).clone().normalize() },
      wolken: { value: o.wolken == null ? .55 : o.wolken }, t: { value: 0 }
    },
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 oben, horiz, unten, sonne, dir; uniform float wolken, t; varying vec3 vD;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * n2(p); p *= 2.1; a *= .5; } return s; }
void main(){
  vec3 d = normalize(vD); float y = d.y;
  vec3 col = y > 0.0 ? mix(horiz, oben, pow(clamp(y, 0.0, 1.0), .55)) : mix(horiz, unten, clamp(-y * 4.0, 0.0, 1.0));
  float s = max(dot(d, dir), 0.0);
  col += sonne * (pow(s, 900.0) * 6.0 + pow(s, 40.0) * .35 + pow(s, 6.0) * .12);
  if (y > 0.0 && wolken > 0.0) {
    vec2 uv = d.xz / (y + .12) * 1.4 + vec2(t * .006, t * .002);
    float c = smoothstep(.5, .78, fbm(uv)) * smoothstep(0.0, .18, y) * wolken;
    vec3 wc = mix(vec3(1.0), sonne, .25) * (1.0 + pow(s, 8.0) * .6);
    col = mix(col, wc, c * .85);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m);
  mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.scale.setScalar(o.radius || 300);
  mesh.userData.update = (cam, t) => { mesh.position.copy(cam.position); m.uniforms.t.value = t; };
  return mesh;
}

/* ---------- 3b. Wasser ---------- */
function wasser(o) {
  o = o || {};
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    t: { value: 0 }, tief: { value: new THREE.Color(o.tief || '#0e6f8f') }, flach: { value: new THREE.Color(o.flach || '#36c6d8') },
    himmel: { value: new THREE.Color(o.himmel || '#bfe9ff') }, sonne: { value: new THREE.Color(o.sonnenfarbe || '#fff6dd') },
    dir: { value: (o.sonne || new THREE.Vector3(.5, .6, .35)).clone().normalize() }, wellen: { value: o.wellen == null ? 1 : o.wellen },
    alpha: { value: o.alpha == null ? .92 : o.alpha }, vwellen: { value: o.vertexWellen == null ? (o.wellen == null ? 1 : o.wellen) : o.vertexWellen },
    hell: { value: 1 }, licht: { value: 1 }, spiegel: { value: o.spiegel == null ? .65 : o.spiegel }
  }]);
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: u.alpha.value < 1, fog: true, depthWrite: true, defines: o.vertexFarben ? { VFARBE: 1 } : {},
    vertexShader: `uniform float t, vwellen; varying vec3 vW; varying float vH;
#ifdef VFARBE
attribute vec3 color; varying vec3 vC;
#endif
#include <fog_pars_vertex>
void main(){
  #ifdef VFARBE
  vC = color;
  #endif
  vec4 w = modelMatrix * vec4(position, 1.0);
  float h = (sin(w.x * .15 + t * 1.2) * .12 + cos(w.z * .12 + t) * .1 + sin((w.x + w.z) * .4 + t * 2.0) * .03) * vwellen;
  w.y += h; vH = h; vW = w.xyz;
  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: `uniform float t, wellen, alpha, hell, licht, spiegel; uniform vec3 tief, flach, himmel, sonne, dir; varying vec3 vW; varying float vH;
#ifdef VFARBE
varying vec3 vC;
#endif
#include <fog_pars_fragment>
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec2 p = vW.xz;
  float e = .35;
  float a = n2(p * .55 + vec2(t * .35, t * .2)) + n2(p * 1.3 - vec2(t * .3, -t * .45)) * .5 + n2(p * 3.1 + vec2(t * .8, t * .5)) * .25;
  float bx = n2((p + vec2(e, 0.0)) * .55 + vec2(t * .35, t * .2)) + n2((p + vec2(e, 0.0)) * 1.3 - vec2(t * .3, -t * .45)) * .5 + n2((p + vec2(e, 0.0)) * 3.1 + vec2(t * .8, t * .5)) * .25;
  float bz = n2((p + vec2(0.0, e)) * .55 + vec2(t * .35, t * .2)) + n2((p + vec2(0.0, e)) * 1.3 - vec2(t * .3, -t * .45)) * .5 + n2((p + vec2(0.0, e)) * 3.1 + vec2(t * .8, t * .5)) * .25;
  vec3 n = normalize(vec3((a - bx) * .9 * wellen, 1.0, (a - bz) * .9 * wellen));
  vec3 v = normalize(cameraPosition - vW);
  float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  #ifdef VFARBE
  vec3 col = vC * (.9 + (a - .9) * .25);
  #else
  vec3 col = mix(tief, flach, clamp(.55 + vH * 2.5 + (a - .9) * .35, 0.0, 1.0));
  #endif
  col *= hell;
  col = mix(col, himmel, fr * spiegel);
  vec3 r = reflect(-v, n);
  float sp = pow(max(dot(r, dir), 0.0), 220.0) * 3.5 + pow(max(dot(r, dir), 0.0), 30.0) * .25;
  col += sonne * sp * licht;
  float glitzer = step(.985, n2(p * 9.0 + vec2(t * 1.7, -t))) * pow(max(dot(r, dir), 0.0), 8.0);
  col += sonne * glitzer * 1.5 * licht;
  gl_FragColor = vec4(col, mix(alpha, 1.0, fr));
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  #include <fog_fragment>
}`
  });
  m.userData.update = tt => { m.uniforms.t.value = tt; };
  return m;
}

window.GRAFIK_PLUS = { STUFEN, waehle, einstellungen, renderer, waechter, himmel, wasser };
})();
