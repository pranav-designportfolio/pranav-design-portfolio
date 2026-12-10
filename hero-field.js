// Light field: a slow, flowing purple haze with a soft glow that follows the
// pointer. Drawn with WebGL; colours come from the site's palette.
// window.lightField(host, { className, theme }) adds the canvas to `host`;
// theme "auto" follows the light / dark switch, "dark" stays dark.
// Used behind the home hero (here) and behind the intro loader (intro.js).
// Returns a stop() function, or null when WebGL is missing (the CSS glow stays).
(() => {
window.lightField = (host, opts = {}) => {
  const theme = opts.theme || "auto";
  const cv = document.createElement("canvas");
  cv.className = opts.className || "hero-field";
  cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl", { premultipliedAlpha: false, antialias: false });
  if (!gl) return null;
  host.prepend(cv);

  // Palette per theme: base, deep haze, bright haze, pointer glow, glow strength
  const PALETTES = {
    dark:  { bg: "#0d0c11", deep: "#1c1634", mid: "#3b2b7a", glow: "#9d85ff", k: 0.20, vig: 0.55 },
    light: { bg: "#ffffff", deep: "#f1ecff", mid: "#d9cdff", glow: "#7c5cff", k: 0.10, vig: 1.0 },
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fs = `precision mediump float;
    uniform vec2 r; uniform float t; uniform vec2 m;
    uniform vec3 cBg, cDeep, cMid, cGlow; uniform float k, vig;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*17853.21);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
    void main(){
      vec2 uv=gl_FragCoord.xy/r; vec2 q=uv; q.x*=r.x/r.y;
      float s=t*.045;
      vec2 w=vec2(fbm(q*1.5+s), fbm(q*1.5-s+4.3));
      float f=fbm(q*1.15+w*1.7+vec2(s*.7,-s*.5));
      vec3 col=mix(cBg,cDeep,smoothstep(.25,.75,f));
      col=mix(col,cMid,smoothstep(.55,.95,f)*.85);
      vec2 mm=m; mm.x*=r.x/r.y; float d=distance(q,mm);
      col=mix(col,cGlow,clamp(k*exp(-d*d*6.)*(.6+.4*f),0.,1.));
      col=mix(col,cGlow,k*.3*smoothstep(.72,.98,f));
      float v=smoothstep(1.3,.2,distance(uv,vec2(.5,.62)));
      col=mix(cBg,col,mix(vig,1.,v));
      gl_FragColor=vec4(col,1.);
    }`;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return null; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  const u = { r: U("r"), t: U("t"), m: U("m"), bg: U("cBg"), deep: U("cDeep"), mid: U("cMid"), glow: U("cGlow"), k: U("k"), vig: U("vig") };

  const setPalette = () => {
    const p = PALETTES[theme === "dark" || (theme === "auto" && document.documentElement.dataset.theme === "dark") ? "dark" : "light"];
    gl.uniform3fv(u.bg, rgb(p.bg)); gl.uniform3fv(u.deep, rgb(p.deep));
    gl.uniform3fv(u.mid, rgb(p.mid)); gl.uniform3fv(u.glow, rgb(p.glow));
    gl.uniform1f(u.k, p.k); gl.uniform1f(u.vig, p.vig);
  };
  setPalette();
  if (theme === "auto") new MutationObserver(setPalette).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mx = 0.65, my = 0.6, smx = mx, smy = my, visible = true;
  addEventListener("pointermove", (e) => {
    const b = cv.getBoundingClientRect();
    mx = (e.clientX - b.left) / b.width; my = 1 - (e.clientY - b.top) / b.height;
  }, { passive: true });
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(cv);

  const size = () => {
    const d = Math.min(1.5, devicePixelRatio || 1) * 0.6; // soft haze: low res is plenty
    cv.width = Math.max(1, cv.clientWidth * d); cv.height = Math.max(1, cv.clientHeight * d);
    gl.viewport(0, 0, cv.width, cv.height);
  };
  size();
  addEventListener("resize", size);

  const t0 = performance.now();
  let stopped = false;
  const draw = (now) => {
    if (stopped || !cv.isConnected) return;
    if (visible) {
      smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
      gl.uniform2f(u.r, cv.width, cv.height);
      gl.uniform1f(u.t, reduce ? 8 : (now - t0) / 1000);
      gl.uniform2f(u.m, smx, smy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!reduce) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  return () => { stopped = true; };
};

const hero = document.querySelector(".hero");
if (hero && window.lightField(hero, { className: "hero-field", theme: "auto" })) hero.classList.add("has-field");
})();
