// Shared GLSL: the procedural sunset sky. Used by the sky dome AND the water
// (so the water reflects the very same sky, sun and clouds).
export const AURORA_GLSL = /* glsl */ `
  uniform float uTime;
  uniform float uAurora;
  uniform float uTint;

  float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float vnoise(vec2 p){
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), u.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), u.x), u.y);
  }
  float fbm3(vec2 p){
    float s = 0.0, a = 0.5;
    for(int i=0;i<3;i++){ s += a*vnoise(p); p *= 2.07; a *= 0.5; }
    return s;
  }

  // Sun direction for a given sunset progress (0 golden hour → 1 dusk).
  // Mirrored in JS by sunDirection() in sunset.ts.
  vec3 sunDir(){
    float e = mix(0.085, 0.012, uTint);
    return normalize(vec3(0.22, e, -1.0));
  }

  // Sunset sky. uAurora = overall sky brightness, uTint = sunset progress.
  vec3 skyColor(vec3 dir){
    float el = dir.y;
    vec3 sun = sunDir();
    float sd = max(dot(dir, sun), 0.0);
    float h = clamp(el, 0.0, 1.0);

    vec3 zen = mix(vec3(0.05, 0.09, 0.13), vec3(0.03, 0.05, 0.09), uTint);
    vec3 mid = mix(vec3(0.42, 0.24, 0.26), vec3(0.36, 0.15, 0.24), uTint);
    vec3 hor = mix(vec3(1.0, 0.56, 0.24), vec3(0.98, 0.38, 0.2), uTint);
    vec3 toward = mix(hor, mid, smoothstep(0.0, 0.16, h));
    toward = mix(toward, zen, smoothstep(0.1, 0.55, h));
    // the side away from the sun is cooler and dimmer
    vec3 awayHor = mix(vec3(0.46, 0.3, 0.32), vec3(0.3, 0.18, 0.24), uTint);
    vec3 away = mix(awayHor, mix(mid, zen, 0.5) * 0.8, smoothstep(0.0, 0.2, h));
    away = mix(away, zen, smoothstep(0.15, 0.55, h));
    float az = dot(normalize(dir.xz + 1e-4), normalize(sun.xz)) * 0.5 + 0.5;
    vec3 col = mix(away, toward, smoothstep(0.05, 1.0, az));

    // sun: wide glow, corona, disc
    col += vec3(1.0, 0.5, 0.22) * pow(sd, 10.0) * 0.55;
    col += vec3(1.0, 0.72, 0.42) * pow(sd, 90.0) * 1.1;
    col = mix(col, vec3(1.25, 1.05, 0.82), smoothstep(0.99955, 0.99975, sd));

    // clouds: long stratus bands lit from beneath near the sun
    vec2 cp = dir.xz / max(el + 0.06, 0.03);
    float c = fbm3(cp * vec2(0.22, 0.9) + vec2(uTime * 0.004, 3.0));
    float cloud = smoothstep(0.52, 0.8, c) * smoothstep(0.012, 0.07, el) * (1.0 - smoothstep(0.3, 0.6, el));
    vec3 cloudCol = mix(vec3(0.2, 0.11, 0.15), vec3(1.0, 0.55, 0.3), clamp(pow(sd, 5.0) * 1.2 + 0.08, 0.0, 1.0));
    cloudCol += vec3(0.9, 0.45, 0.25) * pow(sd, 30.0) * 0.6; // silver lining
    col = mix(col, cloudCol, cloud * 0.8);

    // faint first stars high up as dusk deepens
    float st = step(0.9965, h21(floor(dir.xz / max(el, 0.2) * 260.0)));
    col += vec3(0.8, 0.85, 0.95) * st * smoothstep(0.35, 0.8, el) * (0.15 + 0.35 * uTint);

    col *= uAurora;
    // below the horizon: warm sea haze (the fog colour)
    col = mix(col, vec3(0.36, 0.22, 0.24), smoothstep(0.0, -0.05, el));
    return col;
  }

  // Reflection-only sky: same gradient and sun, without clouds and stars
  // (the water samples this once per pixel, so it has to be cheap).
  vec3 skyColorLite(vec3 dir){
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 sun = sunDir();
    float sd = max(dot(dir, sun), 0.0);
    vec3 zen = mix(vec3(0.05, 0.09, 0.13), vec3(0.03, 0.05, 0.09), uTint);
    vec3 mid = mix(vec3(0.42, 0.24, 0.26), vec3(0.36, 0.15, 0.24), uTint);
    vec3 hor = mix(vec3(1.0, 0.56, 0.24), vec3(0.98, 0.38, 0.2), uTint);
    vec3 toward = mix(mix(hor, mid, smoothstep(0.0, 0.16, h)), zen, smoothstep(0.1, 0.55, h));
    vec3 awayHor = mix(vec3(0.46, 0.3, 0.32), vec3(0.3, 0.18, 0.24), uTint);
    vec3 away = mix(mix(awayHor, mix(mid, zen, 0.5) * 0.8, smoothstep(0.0, 0.2, h)), zen, smoothstep(0.15, 0.55, h));
    float az = dot(normalize(dir.xz + 1e-4), normalize(sun.xz)) * 0.5 + 0.5;
    vec3 col = mix(away, toward, smoothstep(0.05, 1.0, az));
    col += vec3(1.0, 0.5, 0.22) * pow(sd, 10.0) * 0.55 + vec3(1.0, 0.72, 0.42) * pow(sd, 90.0) * 1.1;
    return col * uAurora;
  }
`;

export const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main(){
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const skyFragment = /* glsl */ `
  ${AURORA_GLSL}
  varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir);
    vec3 c = skyColor(d);
    // tiny dither to avoid banding in dark gradients
    c += (h21(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
    gl_FragColor = vec4(c, 1.0);
  }
`;
