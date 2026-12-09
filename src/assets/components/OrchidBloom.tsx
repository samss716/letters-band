import { useEffect, useRef } from "react";

interface OrchidBloomProps {
  /** Whether the parent member card or orchid is currently hovered/active */
  bloomed: boolean;
  /** Unique seed per member so each bud sways and curves organically */
  seed: number;
}

const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform float uTime;
uniform float uBloom;
uniform float uSeed;

// Smooth distance from point p to line segment ab
float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

// Lightweight 2D hash & value noise
float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + vec2(1.3, 4.7);
    a *= 0.5;
  }
  return v;
}

// Directional bristle/etching texture following local flow direction
float brushStroke(vec2 uv, vec2 flowDir, float scale) {
  vec2 nDir = normalize(flowDir + vec2(1e-5));
  vec2 perp = vec2(-nDir.y, nDir.x);
  vec2 strokeUV = vec2(dot(uv, perp) * scale * 3.0, dot(uv, nDir) * scale * 0.55);
  float bristles = fbm(strokeUV);
  float dab = noise(strokeUV * vec2(0.35, 1.4) + 3.1);
  return mix(bristles, dab, 0.42);
}

vec3 painterlyPosterize(vec3 col, float steps) {
  return mix(col, floor(col * steps + 0.5) / steps, 0.22);
}

// Signed distance to a sculpted orchid petal with ruffled margins & pointed tendril tip
float sdOrchidPetal(
  vec2 p,
  float angle,
  float len,
  float wid,
  float curve,
  float ruffleAmp,
  float seed,
  out float tOut,
  out float vOut
) {
  vec2 dir = vec2(cos(angle), sin(angle));
  vec2 perp = vec2(-dir.y, dir.x);
  float u = dot(p, dir);
  float v = dot(p, perp);

  float t = clamp(u / max(len, 0.001), 0.0, 1.0);
  // Subtle organic bend along the petal axis
  float bentV = v - curve * sin(t * 3.14159) * len * 0.25;

  // Classic orchid petal profile: narrow base, lush mid-belly, tapering tendril tip
  float profile = sin(pow(t, 0.68) * 3.14159);
  float tipPoint = smoothstep(1.0, 0.72, t);
  float ruffle = (fbm(vec2(t * 7.5 + seed * 5.0, bentV * 18.0)) - 0.5) * ruffleAmp * smoothstep(0.15, 0.85, t);
  float halfWidth = max(0.002, (profile * 0.85 + tipPoint * 0.15) * wid + ruffle);

  // Taper to a delicate curling tip near t=1
  float dAxis = sdSegment(vec2(u, bentV), vec2(0.0), vec2(len, 0.0));
  tOut = t;
  vOut = bentV / max(halfWidth, 0.002);
  return dAxis - halfWidth;
}

// Shades a single etched/painterly orchid petal matching the site's ink/paper/orchid palette
vec4 shadePetal(
  float sdf,
  float t,
  float vNorm,
  vec2 p,
  float angle,
  vec3 baseLight,
  vec3 midTint,
  vec3 deepShade,
  float inkStrength,
  float seed
) {
  float fillMask = 1.0 - smoothstep(-0.004, 0.004, sdf);
  if (fillMask <= 0.001) return vec4(0.0);

  vec2 dir = vec2(cos(angle), sin(angle));
  float stroke = brushStroke(p + seed * 0.2, dir, 36.0);
  float stipple = fbm(p * 48.0 + seed * 13.0);

  // Botanical veins radiating along petal length
  float veinPattern = abs(sin(vNorm * 8.5 + (stipple - 0.5) * 1.4));
  float veins = smoothstep(0.18, 0.0, veinPattern) * smoothstep(0.12, 0.55, t) * (1.0 - smoothstep(0.85, 1.0, t));

  // Shading: darker orchid/charcoal near base & edges, crisp paper highlights in petal center
  float edgeGlow = smoothstep(0.35, 1.0, abs(vNorm));
  float baseShadow = 1.0 - smoothstep(0.0, 0.45, t);
  float tipDarken = smoothstep(0.75, 1.0, t);

  vec3 col = mix(baseLight, midTint, clamp(edgeGlow * 0.55 + baseShadow * 0.45 + (stroke - 0.5) * 0.28, 0.0, 1.0));
  col = mix(col, deepShade, clamp(baseShadow * 0.6 + tipDarken * 0.42 + veins * 0.48, 0.0, 1.0));

  // Fine xerox stippling like orchids_03_grp.png
  float grainDots = smoothstep(0.56, 0.82, stipple) * (0.28 + 0.35 * edgeGlow);
  col = mix(col, vec3(0.08, 0.07, 0.07), grainDots * inkStrength);

  // Crisp charcoal-ink outline along outer petal rim
  float outline = smoothstep(-0.011, -0.003, sdf) * (1.0 - smoothstep(-0.001, 0.004, sdf));
  col = mix(col, vec3(0.067, 0.063, 0.063), clamp(outline * (0.85 + 0.25 * stroke) * inkStrength, 0.0, 1.0));

  col = painterlyPosterize(col, 16.0);
  return vec4(col, fillMask);
}

void main() {
  vec2 p = vUv - vec2(0.5, 0.48);

  // Gentle organic breeze sway
  float sway = sin(uTime * 1.45 + uSeed * 6.2831) * 0.011;
  p.x -= sway * smoothstep(-0.48, 0.22, p.y);

  // Subtle hand-drawn edge jitter
  vec2 warp = vec2(
    fbm(p * 30.0 + uSeed * 7.0) - 0.5,
    fbm(p * 30.0 + uSeed * 7.0 + vec2(4.1, 2.7)) - 0.5
  ) * 0.0055;
  vec2 wp = p + warp;

  float bloom = clamp(uBloom, 0.0, 1.0);
  float openStage = smoothstep(0.04, 0.92, bloom);
  float innerStage = smoothstep(0.28, 1.0, bloom);

  // Palette matching LETTERS design system & orchids_03_grp.png
  vec3 inkCol    = vec3(0.067, 0.063, 0.063); // #111010
  vec3 paperCol  = vec3(0.953, 0.937, 0.898); // #F3EFE5
  vec3 orchidCol = vec3(0.655, 0.541, 0.588); // #A78A96
  vec3 plumCol   = vec3(0.424, 0.302, 0.412); // #6C4D69
  vec3 stemDark  = vec3(0.11, 0.10, 0.10);
  vec3 stemMid   = vec3(0.35, 0.31, 0.30);

  vec4 acc = vec4(0.0);

  // ---------------------------------------------------------
  // 1. SLENDER BOTANICAL STEM & TINY SIDE BUD CURL (orchid_01 feel)
  // ---------------------------------------------------------
  float sideSign = (fract(uSeed * 3.7) > 0.5) ? 1.0 : -1.0;
  vec2 sTop = vec2(0.0, -0.02);
  vec2 sMid = vec2(sideSign * 0.028, -0.22);
  vec2 sBot = vec2(-sideSign * 0.018, -0.50);
  float dStem = min(sdSegment(wp, sTop, sMid), sdSegment(wp, sMid, sBot)) - 0.0065;

  // Delicate secondary tendril + tiny closed side bud on lower stem
  vec2 subOrigin = mix(sTop, sMid, 0.65);
  vec2 subTip = subOrigin + vec2(sideSign * 0.075, -0.045);
  float dSub = sdSegment(wp, subOrigin, subTip) - 0.004;
  float dMiniBud = length((wp - subTip) * vec2(1.3, 0.9)) - 0.018;

  float stemSDF = min(min(dStem, dSub), dMiniBud);
  float stemMask = 1.0 - smoothstep(-0.0035, 0.0035, stemSDF);
  if (stemMask > 0.001) {
    float sStroke = brushStroke(wp, vec2(0.15, 1.0), 40.0);
    vec3 sCol = mix(stemDark, stemMid, clamp(0.35 + sStroke * 0.45, 0.0, 1.0));
    if (dMiniBud < 0.004) {
      sCol = mix(plumCol, orchidCol, 0.45);
      float budRim = smoothstep(-0.008, 0.0, dMiniBud);
      sCol = mix(sCol, inkCol, budRim * 0.75);
    }
    acc.rgb = mix(acc.rgb, sCol, stemMask);
    acc.a = max(acc.a, stemMask);
  }

  // Head coordinates gently lift as bud blooms
  vec2 hp = wp - vec2(0.0, mix(-0.01, 0.02, openStage));

  // ---------------------------------------------------------
  // 2. LOWER LATERAL SEPALS (drawn behind petals)
  // ---------------------------------------------------------
  float tVal, vVal;
  for (int i = 0; i < 2; i++) {
    float s = (i == 0) ? -1.0 : 1.0;
    float aClosed = -1.57 + s * 0.25;
    float aOpen = -1.57 + s * 0.72;
    float ang = mix(aClosed, aOpen, openStage);
    float len = mix(0.09, 0.27, openStage);
    float wid = mix(0.024, 0.068, openStage);
    float d = sdOrchidPetal(hp, ang, len, wid, s * 0.35, 0.012, uSeed + float(i) * 1.7, tVal, vVal);
    vec4 layer = shadePetal(d, tVal, vVal, hp, ang, paperCol, orchidCol, plumCol, 0.9, uSeed + float(i));
    acc.rgb = mix(acc.rgb, layer.rgb, layer.a);
    acc.a = max(acc.a, layer.a);
  }

  // ---------------------------------------------------------
  // 3. TOP DORSAL SEPAL (arching upward with ruffled tip)
  // ---------------------------------------------------------
  {
    float ang = 1.5708 + sin(uSeed * 6.28) * 0.06;
    float len = mix(0.135, 0.32, openStage);
    float wid = mix(0.036, 0.088, openStage);
    float d = sdOrchidPetal(hp, ang, len, wid, 0.14, 0.015, uSeed + 3.1, tVal, vVal);
    vec4 layer = shadePetal(d, tVal, vVal, hp, ang, paperCol, orchidCol, plumCol, 0.95, uSeed + 3.1);
    acc.rgb = mix(acc.rgb, layer.rgb, layer.a);
    acc.a = max(acc.a, layer.a);
  }

  // ---------------------------------------------------------
  // 4. WIDE LATERAL ORCHID PETALS (unfurling wings left & right)
  // ---------------------------------------------------------
  for (int i = 0; i < 2; i++) {
    float s = (i == 0) ? -1.0 : 1.0;
    float aClosed = 1.5708 - s * 0.28;
    float aOpen = 1.5708 - s * 1.36;
    float ang = mix(aClosed, aOpen, openStage);
    float len = mix(0.115, 0.33, openStage);
    float wid = mix(0.032, 0.115, openStage);
    float d = sdOrchidPetal(hp, ang, len, wid, -s * 0.28, 0.018, uSeed + 5.3 + float(i), tVal, vVal);
    vec4 layer = shadePetal(d, tVal, vVal, hp, ang, paperCol, orchidCol, plumCol, 1.0, uSeed + 5.3 + float(i));
    acc.rgb = mix(acc.rgb, layer.rgb, layer.a);
    acc.a = max(acc.a, layer.a);
  }

  // ---------------------------------------------------------
  // 5. CENTRAL RUFFLED LABELLUM (ORCHID LIP) + CHARCOAL CENTER
  // ---------------------------------------------------------
  {
    float ang = -1.5708;
    float len = mix(0.085, 0.20, innerStage);
    float wid = mix(0.030, 0.088, innerStage);
    float d = sdOrchidPetal(hp - vec2(0.0, 0.02), ang, len, wid, 0.0, 0.022, uSeed + 8.4, tVal, vVal);
    vec4 lip = shadePetal(d, tVal, vVal, hp, ang, orchidCol, plumCol, inkCol, 1.0, uSeed + 8.4);
    float lipAlpha = lip.a * mix(0.45, 1.0, innerStage);
    acc.rgb = mix(acc.rgb, lip.rgb, lipAlpha);
    acc.a = max(acc.a, lipAlpha);
  }

  // Tight closed bud sheath highlights when resting (bloom ~ 0)
  float budSheath = (1.0 - smoothstep(0.0, 0.55, bloom));
  if (budSheath > 0.01) {
    float dBud = length((hp - vec2(0.0, 0.045)) * vec2(1.9, 1.0)) - 0.072;
    float budMask = 1.0 - smoothstep(-0.004, 0.004, dBud);
    if (budMask > 0.001) {
      float fold = fbm(hp * 40.0 + uSeed * 4.0);
      vec3 budCol = mix(plumCol, paperCol, smoothstep(0.25, 0.85, fold) * 0.62);
      float rim = smoothstep(-0.010, -0.002, dBud);
      budCol = mix(budCol, inkCol, rim * 0.85);
      acc.rgb = mix(acc.rgb, budCol, budMask * budSheath);
      acc.a = max(acc.a, budMask * budSheath);
    }
  }

  // Tiny center column spot when bloomed
  if (innerStage > 0.01) {
    float rCore = length(hp - vec2(0.0, 0.005));
    float coreMask = 1.0 - smoothstep(0.016 * innerStage, 0.024 * innerStage, rCore);
    vec3 coreCol = mix(inkCol, paperCol * 0.92, 0.35);
    acc.rgb = mix(acc.rgb, coreCol, coreMask * innerStage);
    acc.a = max(acc.a, coreMask * innerStage);
  }

  fragColor = vec4(clamp(acc.rgb, 0.0, 1.0), clamp(acc.a, 0.0, 1.0));
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function OrchidBloom({ bloomed, seed }: OrchidBloomProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetBloomRef = useRef(0);

  useEffect(() => {
    targetBloomRef.current = bloomed ? 1 : 0;
  }, [bloomed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPosLoc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPosLoc);
    gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

    const uTimeLoc = gl.getUniformLocation(program, "uTime");
    const uBloomLoc = gl.getUniformLocation(program, "uBloom");
    const uSeedLoc = gl.getUniformLocation(program, "uSeed");

    gl.useProgram(program);
    gl.uniform1f(uSeedLoc, seed);

    let currentBloom = targetBloomRef.current;
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const target = targetBloomRef.current;
      const speed = target > currentBloom ? 5.2 : 3.8;
      currentBloom += (target - currentBloom) * Math.min(1, dt * speed);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.uniform1f(uTimeLoc, (now - startTime) / 1000);
      gl.uniform1f(uBloomLoc, currentBloom);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      gl.deleteBuffer(buffer);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
    };
  }, [seed]);

  return (
    <canvas
      ref={canvasRef}
      className="orchid-bloom-canvas"
      aria-hidden="true"
    />
  );
}

export default OrchidBloom;
