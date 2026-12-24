// 光線與材質。廚房的光事先算好（tools/bake.mjs → assets/light.bin），分成三種：燈、太陽、天光，
// 遊戲裡再各自乘上現在的顏色，所以白天、傍晚、晚上共用同一份檔案，手機也不用即時算影子。
import { THREE } from './core.js';
export const RANGE = [2.2, 5, 2.2, 3];     // 檔案裡的 1.0 代表多亮（燈、太陽、天光、冰箱底下的小燈泡），要和 tools/bake.mjs 一致
export const FLOOR = [-2.1, -2.6, 4.2, 5.2];   // 地板光線貼圖蓋住的範圍
const one = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
export const G = { uLamp: { value: new THREE.Color(1, 0.86, 0.66) }, uSun: { value: new THREE.Color(1, 0.86, 0.62) }, uAmb: { value: new THREE.Color(0.9, 0.93, 1) }, uHome: { value: new THREE.Color(2.5, 1.72, 1.02) }, uWin: { value: new THREE.Color(1, 1, 1) }, uBulb: { value: 1 }, uEx: { value: 1 }, uLm: { value: one(120, 0, 150, 0) }, uDetail: { value: null }, uEnv: { value: null }, uHole: { value: new THREE.Vector4(0, 0, 0, 1) }, uFog: { value: new THREE.Vector4(0.8, 0.8, 0.8, 0) } };   // uFog：霧的顏色、一公尺有多濃

// 紋路：木紋、布紋、斑點、編織各一個通道
function makeDetail() {
  const S = 256, d = new Uint8Array(S * S * 4), R = new Float32Array(65536); for (let i = 0, s = 7; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; R[i] = s / 4294967296; }
  const noise = (x, y, px, py) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), at = (a, b) => R[(((a % px) + px) % px * 311 + ((b % py) + py) % py * 1723) & 65535], a = at(X, Y), b = at(X + 1, Y), c = at(X, Y + 1), e = at(X + 1, Y + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, k = (y * S + x) * 4, warp = noise(u * 3, v * 3, 3, 3) * 2.2, wood = 0.5 * noise(u * 2, v * 22 + warp, 2, 22) + 0.32 * noise(u * 5, v * 58 + warp, 5, 58) + 0.18 * noise(u * 14, v * 110, 14, 110);
    const weft = 0.5 + 0.5 * Math.sin(u * Math.PI * 64), warpT = 0.5 + 0.5 * Math.sin(v * Math.PI * 64), cloth = 0.62 + 0.26 * ((Math.floor(u * 32) + Math.floor(v * 32)) % 2 ? weft : warpT) + 0.2 * noise(u * 9, v * 9, 9, 9);
    const speck = 0.72 + 0.4 * (noise(u * 12, v * 12, 12, 12) - 0.5) + 0.42 * (noise(u * 70, v * 70, 70, 70) - 0.5), strand = Math.abs(Math.sin((Math.floor(v * 16) % 2 ? u + 0.03125 : u) * Math.PI * 16)) * 0.5 + Math.abs(Math.sin(v * Math.PI * 16)) * 0.35 + 0.2 * noise(u * 40, v * 40, 40, 40);
    d[k] = 255 * Math.min(1, 0.42 + wood * 0.72); d[k + 1] = 255 * Math.min(1, cloth); d[k + 2] = 255 * Math.min(1, Math.max(0, speck)); d[k + 3] = 255 * Math.min(1, 0.35 + strand * 0.65);
  }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
G.uDetail.value = makeDetail();
// 反光用的小房間：有窗有燈，讓瓷磚、冰箱、蟑螂背上有亮點
export function makeEnv(renderer) {
  const s = new THREE.Scene(), wall = (w, h, x, y, z, rx, ry, c, k = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); }, H = Math.PI / 2;
  wall(20, 20, 0, -4, 0, -H, 0, 0xcfc2ae, 0.6); wall(20, 20, 0, 5, 0, H, 0, 0xf3ead8, 0.85); for (const [x, z, ry] of [[0, -9, 0], [0, 9, 0], [-9, 0, H], [9, 0, H]]) wall(20, 10, x, 1, z, 0, ry, 0xe6ddc8, 0.65);
  for (const [x, z, ry] of [[8.8, 0.6, H], [-2.4, -8.8, 0]]) wall(4.2, 3.8, x, 1.9, z, 0, ry, 0xf4f8ff, 3.4); wall(2.2, 2.2, 0, 4.8, 0, H, 0, 0xffe8bd, 7);
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); new THREE.CubeCamera(0.1, 50, rt).update(renderer, s); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); G.uEnv.value = rt.texture;
}

const VERT = `
attribute vec4 aCol; attribute vec4 aMat; attribute vec2 aUv;
#ifdef BAKED
attribute vec4 aL;
#endif
#ifdef USE_INSTANCING
attribute vec4 iL; attribute vec3 iT;
#endif
uniform vec4 uL;
varying vec4 vCol; varying vec4 vMat; varying vec2 vUv2; varying vec3 vN; varying vec3 vW; varying vec4 vE;
void main() {
  mat4 mm = modelMatrix;
  #ifdef USE_INSTANCING
  mm = modelMatrix * instanceMatrix;
  #endif
  vec4 wp = mm * vec4(position, 1.0); vec3 c = aCol.rgb; vCol = vec4(c * c * (c * 0.305306011 + 0.682171111) + c * 0.012522878, aCol.a); vUv2 = aUv; vW = wp.xyz;
  mat3 m3 = mat3(mm); vN = m3 * (normal.xyz / vec3(dot(m3[0], m3[0]), dot(m3[1], m3[1]), dot(m3[2], m3[2])));
  #ifdef BAKED
  vE = aL * aL * LIGHT_RANGE;
  #elif defined(USE_INSTANCING)
  vE = iL; vCol.rgb *= iT;
  #else
  vE = uL;
  #endif
  float z = aMat.z * 255.0, lampy = step(126.0, z); vMat = vec4(aMat.x, aMat.y, floor((z - lampy * 127.5) / 7.96875 + 0.5), aMat.w * 2.0 * (1.0 - 2.0 * lampy));
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = `
uniform vec3 uLamp, uSun, uAmb, uHome, uWin, uTint, uGlow; uniform vec4 uFog; uniform float uEx, uAlpha, uBulb; uniform sampler2D uDetail; uniform samplerCube uEnv;
varying vec4 vCol; varying vec4 vMat; varying vec2 vUv2; varying vec3 vN; varying vec3 vW; varying vec4 vE;
#ifdef LMAP
uniform sampler2D uLm;
#endif
#ifdef MAP
uniform sampler2D map;
#endif
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float seams(vec2 q, vec2 g, out float near) { vec2 w = fwidth(q) + 1e-4, d = 0.5 - abs(fract(q) - 0.5), l = 1.0 - smoothstep(g, g + w, d); near = clamp(1.5 - max(w.x, w.y) * 2.5, 0.0, 1.0); return mix(g.x * 2.0 + g.y * 2.0, max(l.x, l.y), near); }
vec3 neutral(vec3 c) { float s = 0.76, d = 0.15, x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float dd = 1.0 - s, np = 1.0 - dd * dd / (p + dd - s); c *= np / p; float g = 1.0 - 1.0 / (d * (p - np) + 1.0); return mix(c, vec3(np), g); }
#ifdef HOLE
uniform vec4 uHole;   // 蟑螂在畫面上的位置、多遠、洞多大：擋在前面的就挖掉
#endif
void main() {
  #ifdef HOLE
  float hd = distance(cameraPosition, vW), hk = max((1.0 - smoothstep(0.55, 1.0, distance(gl_FragCoord.xy, uHole.xy) / uHole.w)) * step(hd, uHole.z - 0.025), 1.0 - smoothstep(0.07, 0.17, hd)) * 0.97 * step(0.0, uHole.w);
  if (hk > 0.0) { vec2 b = mod(floor(gl_FragCoord.xy), 4.0); float t = mod(b.x, 2.0) * 0.5 + mod(b.x + b.y, 2.0) * 0.25 + mod(floor(b.x * 0.5), 2.0) * 0.125 + mod(floor(b.x * 0.5) + floor(b.y * 0.5), 2.0) * 0.0625; if (hk > fract(t + mod(b.y, 2.0) * 0.5) * 0.94 + 0.03) discard; }
  #endif
  vec3 N = normalize(vN);
  #ifdef DOUBLE
  if (!gl_FrontFacing) N = -N;
  #endif
  vec3 V = normalize(cameraPosition - vW); float nv = clamp(dot(N, V), 0.0, 1.0), type = vMat.z, rough = clamp(vMat.x, 0.06, 1.0), metal = vMat.y < 0.02 ? 0.0 : vMat.y, near, sm; vec3 alb = vCol.rgb * uTint; float alpha = uAlpha;
  if (type > 11.5) {
    #ifdef MAP
    vec4 tx = texture2D(map, vUv2); alb *= tx.rgb;
    #ifdef CUTOUT
    if (tx.a < 0.5) discard;
    #endif
    #ifdef LMAP
    alb *= 0.93 + 0.14 * texture2D(uDetail, vUv2 * 23.0).b;
    #endif
    #endif
  } else if (type < 0.5) {}
  else if (type < 1.5) { float w = texture2D(uDetail, vUv2 * vec2(0.9, 2.6)).r; alb *= 0.62 + w * 0.56; rough += 0.12 * (1.0 - w); }
  else if (type < 2.5) alb *= 0.6 + 0.55 * texture2D(uDetail, vUv2 * 5.0).g;
  else if (type < 3.5) alb *= 0.55 + 0.62 * texture2D(uDetail, vUv2 * 3.0).b;
  else if (type < 4.5) alb *= 0.45 + 0.72 * texture2D(uDetail, vUv2 * 4.0).a;
  else { vec2 q = vUv2 / 0.15; float h = hash(floor(q)); sm = seams(q, vec2(0.014), near); alb *= 1.0 + (h - 0.5) * 0.05 * near; alb = mix(alb, alb * 0.62 + vec3(0.05), sm); rough = mix(rough, 0.9, sm); }
  vec4 l = vE;
  #ifdef LMAP
  l = texture2D(uLm, vec2((vW.x - FLOOR_X) / FLOOR_W, (vW.z - FLOOR_Z) / FLOOR_D)); l *= l * LIGHT_RANGE;
  #elif !defined(BAKED)
  l *= vec4(0.74 + 0.34 * N.y + 0.06 * N.z, 0.8 + 0.16 * N.y + 0.24 * N.x, 0.88 + 0.16 * N.y, 0.9 + 0.12 * N.y);   // 會動的東西：燈從上面、太陽從右邊
  #endif
  vec3 E = (uLamp * l.x + uSun * l.y + uAmb * l.z + uHome * l.w) * vCol.a, col = alb * (1.0 - metal) * E * (vMat.w < 0.0 ? 0.1 : 1.0);
  #ifdef SKIN
  col += alb * E * 0.22 * pow(1.0 - nv, 2.0);
  #endif
  vec3 nx = dFdx(N), ny = dFdy(N); float a2 = rough * rough; a2 = a2 * a2 + min(0.5 * (dot(nx, nx) + dot(ny, ny)), 0.25); rough = min(1.0, sqrt(sqrt(a2)));
  vec3 F0 = mix(vec3(0.04), alb, metal); vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a4 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; vec2 ab = vec2(-1.04, 1.04) * a4 + r.zw;
  vec3 env = textureLod(uEnv, reflect(-V, N), rough * 6.0).rgb; float lum = dot(E, vec3(0.3, 0.5, 0.2));
  col += env * (F0 * ab.x + ab.y) * mix(E, vec3(lum), 0.4) * (1.0 - 0.35 * rough);
  col += vMat.w < 0.0 ? alb * -vMat.w * uWin : alb * vMat.w * uBulb;   // 窗外的天色跟著白天晚上變
  col += uGlow * (0.25 + 0.75 * pow(1.0 - nv, 2.0));
  if (uFog.w > 0.0) col = mix(uFog.rgb, col, exp(-distance(cameraPosition, vW) * uFog.w));
  col = neutral(col * uEx); col = mix(col * 12.92, 1.055 * pow(max(col, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  gl_FragColor = vec4(col + (hash(gl_FragCoord.xy * 0.37) - 0.5) / 255.0, alpha);
}`;
const f1 = v => v.toFixed(4);
// mode：'floor' 地板（讀光線貼圖）、'bake' 不會動的東西、'live' 會動的東西
export function material(mode = 'live', o = {}) {
  const defines = { LIGHT_RANGE: `vec4(${RANGE.map(f1).join(',')})`, FLOOR_X: `(${f1(FLOOR[0])})`, FLOOR_Z: `(${f1(FLOOR[1])})`, FLOOR_W: f1(FLOOR[2]), FLOOR_D: f1(FLOOR[3]) };
  if (mode === 'floor') defines.LMAP = 1; if (mode === 'bake') defines.BAKED = 1; if (o.map) defines.MAP = 1; if (o.cutout) defines.CUTOUT = 1; if (o.double) defines.DOUBLE = 1; if (o.skin) defines.SKIN = 1; if (o.hole) defines.HOLE = 1;
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? !o.transparent });
  m.uniforms = { ...G, uAlpha: { value: o.alpha ?? 1 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uGlow: { value: new THREE.Color(0, 0, 0) }, uL: { value: new THREE.Vector4(0.6, 0, 0.6, 0) } }; if (o.map) m.uniforms.map = { value: o.map }; m.userData = { mode, o }; return m;
}
export const depthOnly = { };
