// The glass of an old monitor: takes the flat picture from screen.js and bends it, adds glow, scan lines and a faint
// flicker. Runs on the graphics chip. If that is not available, the flat picture is shown instead.
const VERTEX = `attribute vec2 p; varying vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAGMENT = `
precision mediump float;
varying vec2 uv; uniform sampler2D picture; uniform vec2 size; uniform float time;
uniform vec4 glitch;                                             // ripple, tear, slip: how strong (0 to 1). Last: where
uniform vec4 hole;                                               // the webcam: x, y, width, height. Width 0 = none
float rand(float n) { return fract(sin(n * 91.7) * 4375.5); }
float dust(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 at(vec2 p) { return texture2D(picture, p).rgb; }
void main() {
  vec2 c = uv * 2. - 1.;
  c *= 1. + .035 * c.yx * c.yx;                                  // the bulge: edges bow outwards
  vec2 p = c * .5 + .5;
  vec2 edge = smoothstep(vec2(0.), vec2(.006), p) * smoothstep(vec2(0.), vec2(.006), 1. - p);
  // An old tube never holds the picture quite still...
  p.x += .0007 * sin(p.y * 9. + time * 1.7);
  // ...and now and then it loses it: the picture ripples, a strip tears sideways, or it slips and is caught again.
  p.x += glitch.x * (.012 * sin(p.y * 13. + time * 11.) + .005 * sin(p.y * 47. - time * 23.));
  float strip = smoothstep(.09, .0, abs(p.y - glitch.w));
  p.x += glitch.y * strip * (.05 + .05 * rand(floor(p.y * 90.) + floor(time * 24.)));
  p.y = fract(p.y + glitch.z * .16);
  vec2 d = 1. / size;
  float split = d.x * (.5 + 4. * max(glitch.x, glitch.y * strip));
  vec3 sharp = vec3(at(p + vec2(split, 0.)).r, at(p).g, at(p - vec2(split, 0.)).b);   // colours never line up perfectly
  vec3 glow = at(p + d * vec2(3., 1.)) + at(p + d * vec2(-3., -1.)) + at(p + d * vec2(1., -4.)) + at(p + d * vec2(-1., 4.))
            + at(p + d * vec2(7., 0.)) + at(p + d * vec2(-7., 0.)) + at(p + d * vec2(0., 8.)) + at(p + d * vec2(0., -8.));
  vec3 colour = sharp + glow * .045;
  // Inside the webcam's hole the glass is see-through (alpha 0) and only a cheap camera's faults are drawn:
  // a green cast, coarse grain, blocky patches, a slow dark bar and short bursts of static.
  float solid = 1.;
  vec2 q = (p - hole.xy) / max(hole.zw, vec2(.0001));
  if (hole.z > 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
    float tick = floor(time * 12.), slot = floor(time / 9.), when = fract(time / 9.) - rand(slot) * .9;
    vec2 cell = floor(q * vec2(119., 85.));
    float grain = dust(cell + tick * 1.7), patchy = step(.86, dust(floor(cell / 7.) + floor(time * 1.5) * 3.1));
    float veil = .14 + .15 * dust(cell - tick * 2.3) + .13 * patchy;
    if (when > 0. && when < .04 && abs(q.y - rand(slot + .5)) < .09) veil = .3 + .4 * grain;
    float stamp = smoothstep(.25, .6, sharp.r);                                          // the date
    colour = mix(vec3(.66, .84, .60) * grain * veil, sharp, stamp) + glow * .03 + vec3(.012, .02, .07);
    solid = max(veil, stamp);
    vec2 rim = smoothstep(vec2(0.), vec2(.05, .07), q) * smoothstep(vec2(0.), vec2(.05, .07), 1. - q);
    float bar = 1. - .16 * smoothstep(.13, 0., abs(fract(-time / 7.) * 1.4 - .2 - q.y)), shade = bar * mix(.5, 1., rim.x * rim.y);
    colour *= shade; solid = 1. - (1. - solid) * shade;
  }
  float light = .90 + .10 * sin(p.y * size.y * 2.0944);              // one scan line every 3 pixels
  light *= 1. - .30 * dot(c * c, c * c);                        // darker corners
  light *= .985 + .015 * sin(time * 9.);                        // the hum of the tube, barely there
  colour *= light * edge.x * edge.y;                             // what dims the picture dims the camera behind it too
  solid = 1. - (1. - solid) * light * edge.x * edge.y;
  colour += vec3(.02, .025, .04) * smoothstep(1.3, .2, length(c - vec2(-.55, .75)));   // room light on the glass
  colour += .10 * glitch.y * strip * rand(p.x * 300. + floor(p.y * 250.) * 7. + floor(time * 24.));   // snow in the torn strip
  gl_FragColor = vec4(colour, solid);
}`;

export class CRT {
  // holder: the element on the page. picture: the flat canvas. every: seconds between glitches, about (0 = none)
  // hole: the see-through part, in pixels of the picture, or null
  constructor(holder, picture, every, hole) {
    Object.assign(this, { picture, every, hole, next: 0 });
    this.canvas = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height });
    this.canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    this.canvas.addEventListener('webglcontextrestored', () => this.start());
    this.gl = this.canvas.getContext('webgl', { antialias: false });
    holder.append(this.gl && this.start() ? this.canvas : picture);
  }

  start() {
    const { gl, picture } = this, program = gl.createProgram();
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(program)); this.gl = null; return false; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);       // one big triangle
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]])
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform2f(gl.getUniformLocation(program, 'size'), picture.width, picture.height);
    if (this.hole) {
      const { x, y, w, h } = this.hole, W = picture.width, H = picture.height;
      gl.uniform4f(gl.getUniformLocation(program, 'hole'), x / W, 1 - (y + h) / H, w / W, h / H);
    }
    this.time = gl.getUniformLocation(program, 'time');
    this.glitch = gl.getUniformLocation(program, 'glitch');
    return true;
  }

  // Picks a random glitch at a random moment and returns how strong each kind is right now.
  trouble(now) {
    if (!this.every) return [0, 0, 0, 0];
    if (!this.next) this.next = now + 3000;
    if (now > this.next + (this.length ?? 0)) {
      this.next = now + this.every * 1000 * (0.5 + Math.random() * 1.1);
      this.kind = [0, 0, 1, 1, 2][Math.floor(Math.random() * 5)];                         // slips are rarer
      this.length = [900, 420, 320][this.kind] * (0.7 + Math.random() * 0.8);
      this.power = 0.5 + Math.random() * 0.5; this.place = 0.15 + Math.random() * 0.6;
    }
    const t = (now - this.next) / this.length, strong = t < 0 ? 0 : Math.sin(Math.PI * Math.min(1, t)) * this.power;
    return [0, 1, 2].map(kind => (kind === this.kind ? strong : 0)).concat(this.place + 0.12 * Math.max(0, t) || 0);
  }

  draw(now) {
    const { gl } = this;
    if (!gl || gl.isContextLost()) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.picture);
    gl.uniform1f(this.time, (now / 1000) % 1000);
    gl.uniform4fv(this.glitch, this.trouble(now));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
