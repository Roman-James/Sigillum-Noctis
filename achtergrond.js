// Het bos beweegt: dezelfde textuur, traag en vloeiend vervormd. Kan een apparaat het niet bijhouden, dan wordt het canvas kleiner.
// Lukt dat niet op een apparaat, dan blijft de stilstaande foto uit de stylesheet staan.
const Achtergrond = (() => {
  let fps = 30; const stil = matchMedia('(prefers-reduced-motion: reduce)'); let gl, c, ut, ur, klok = null, aan = true, vorig = 0, tik = 0, traag = 0, top = 1600;
  const FRAG = `precision highp float;uniform sampler2D x;uniform float t;uniform vec2 r;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 k(vec2 p){p=abs(mod(p,2.)-1.);return texture2D(x,p).rgb;}
vec3 z(vec2 p){return k(p)*.36+k(p+vec2(.0007,.006))*.2+k(p-vec2(.0007,.006))*.2+k(p+vec2(-.0009,.014))*.12+k(p-vec2(-.0009,.014))*.12;}
void main(){vec2 u=gl_FragCoord.xy/r,s=vec2(min(1.,r.x/r.y*.5625),min(1.,r.y/r.x*1.7778));vec2 v=(u-.5)*s+.5;
vec2 w=vec2(n(v*vec2(2.2,1.4)+vec2(t*.05,t*.03)),n(v*vec2(2.7,1.8)+vec2(9.-t*.04,t*.055)))-.5;
vec3 a=z(v*vec2(.94,.9)+w*vec2(.035,.11)+vec2(t*.0025,t*.006)),b=z(vec2(1.-v.x,v.y)*vec2(.92,.86)+w.yx*vec2(.04,.13)+vec2(.3-t*.003,-t*.005));
vec3 q=mix(a,b,smoothstep(.2,.8,n(v*1.6+vec2(t*.035,-t*.045))));
q*=1.15+1.1*n(v*vec2(1.9,1.2)+vec2(-t*.05,t*.07));
q+=(h(gl_FragCoord.xy+fract(floor(t*12.)*.713)*311.)-.5)*.022;gl_FragColor=vec4(q,1);}`;
  function deel(soort, tekst) { const s = gl.createShader(soort); gl.shaderSource(s, tekst); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function maat() { const k = Math.min(devicePixelRatio || 1, top / Math.max(innerWidth, innerHeight)); c.width = Math.max(1, Math.round(innerWidth * k)); c.height = Math.max(1, Math.round(innerHeight * k)); gl.viewport(0, 0, c.width, c.height); teken(); }
  function teken() { gl.uniform1f(ut, performance.now() / 1000 % 7200 + 40); gl.uniform2f(ur, c.width, c.height); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function beeldje(nu) {
    klok = requestAnimationFrame(beeldje); const d = nu - tik; tik = nu;
    if (d < 500) traag = traag * 0.97 + d * 0.03; if (traag > 42 && top > 960) { top = Math.max(960, Math.round(top * 0.75)); traag = 0; maat(); } else if (traag > 60) fps = 15;
    if (nu - vorig >= 1000 / fps - 4) { vorig = nu; teken(); }
  }
  function loop() { cancelAnimationFrame(klok); klok = null; if (c) { c.hidden = !aan; if (aan && !stil.matches && !document.hidden) klok = requestAnimationFrame(beeldje); } }
  const im = new Image(); im.onload = () => { try {
    c = document.createElement('canvas'); c.id = 'bos'; c.setAttribute('aria-hidden', 'true'); gl = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) { c = null; return; }
    const p = gl.createProgram(); gl.attachShader(p, deel(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}')); gl.attachShader(p, deel(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    ut = gl.getUniformLocation(p, 't'); ur = gl.getUniformLocation(p, 'r'); maat(); document.body.prepend(c); loop();
    c.addEventListener('webglcontextlost', () => { cancelAnimationFrame(klok); c.remove(); c = null; });
    let w = 0; addEventListener('resize', () => { clearTimeout(w); w = setTimeout(() => c && maat(), 150); }); document.addEventListener('visibilitychange', loop); stil.addEventListener?.('change', loop);
  } catch (e) { console.warn('achtergrond', e); c = null; } }; im.src = 'img/textuur.jpg';
  return { get aan() { return aan; }, set aan(v) { aan = v; loop(); } };
})();
