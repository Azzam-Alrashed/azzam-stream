// A small fire on the graphics chip: noise that rises and cools from white to yellow, orange and red.
const VERTEX = 'attribute vec2 p; varying vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const FRAGMENT = `
precision highp float; varying vec2 uv; uniform float time, heat;
float dot2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(dot2(i), dot2(i + vec2(1., 0.)), f.x), mix(dot2(i + vec2(0., 1.)), dot2(i + 1.), f.x), f.y); }
float cloud(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return v; }
void main() {
  float x = uv.x * 2. - 1., y = uv.y;
  vec2 bend = vec2(cloud(vec2(x * 1.6, y * 2. - time * 1.1)) - .5, 0.) * y * 1.1;
  float n = cloud(vec2((x + bend.x) * 3.4, y * 2.6 - time * 2.3));
  float tongue = .35 + .65 * noise(vec2(x * 3.1 + 5., time * .9)), wide = .32 + .5 * heat;
  float body = 1. - y / max(.04, heat * tongue * 1.05), side = 1. - pow(abs(x + bend.x * .6) / wide, 3.);
  float f = clamp(body, -1., 1.) * .75 + clamp(side, -1.5, 1.) * .55 + (n - .56) * 2.1 - .42;
  f *= smoothstep(0., .07, y);
  float c = clamp(f * 1.35, 0., 1.);
  vec3 colour = vec3(1.7 * c, 1.15 * pow(c, 1.9), .75 * pow(c, 4.5));
  float a = smoothstep(0., .28, c) * smoothstep(0., .1, heat);
  gl_FragColor = vec4(min(colour, 1.) * a, a * .92);
}`;

export class Flame {
  constructor(width, height) {
    this.canvas = Object.assign(document.createElement('canvas'), { width, height });
    this.canvas.addEventListener('webglcontextlost', event => event.preventDefault());
    this.canvas.addEventListener('webglcontextrestored', () => this.start());
    this.gl = this.canvas.getContext('webgl', { preserveDrawingBuffer: true });
    if (this.gl) this.start();
  }
  start() {
    const { gl } = this, program = gl.createProgram();
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const shader = gl.createShader(kind); gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(program, shader); }
    gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error('flame', gl.getProgramInfoLog(program)); this.gl = null; return; }
    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.time = gl.getUniformLocation(program, 'time'); this.heat = gl.getUniformLocation(program, 'heat');
  }
  draw(seconds, heat) {
    const { gl } = this;
    if (!gl || gl.isContextLost()) return null;
    gl.uniform1f(this.time, seconds % 500); gl.uniform1f(this.heat, heat); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.canvas;
  }
}
