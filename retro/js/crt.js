// The glass of an old monitor: takes the flat picture from screen.js and bends it, adds glow, scan lines and a faint
// flicker. Runs on the graphics chip. If that is not available, the flat picture is shown instead.
import { WIDTH, HEIGHT } from './screen.js';
const VERTEX = `attribute vec2 p; varying vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAGMENT = `
precision mediump float;
varying vec2 uv; uniform sampler2D picture; uniform vec2 size; uniform float time;
uniform vec4 glitch;                                             // ripple, tear, slip: how strong (0 to 1). Last: where
uniform vec4 hole;                                               // the webcam: x, y, width, height. Width 0 = none
uniform sampler2D camera; uniform float filming;                   // the camera's picture, and 1 if there is one
float rand(float n) { return fract(sin(n * 91.7) * 4375.5); }
float dust(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 at(vec2 p) { return texture2D(picture, p).rgb; }
void main() {
  vec2 c = uv * 2. - 1.;
  c *= 1. + .05 * c.yx * c.yx;                                   // the bulge: edges bow outwards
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
  float split = d.x * (.3 + 4. * max(glitch.x, glitch.y * strip));
  vec3 sharp = vec3(at(p + vec2(split, 0.)).r, at(p).g, at(p - vec2(split, 0.)).b);   // colours never line up perfectly
  vec3 glow = at(p + d * vec2(3., 1.)) + at(p + d * vec2(-3., -1.)) + at(p + d * vec2(1., -4.)) + at(p + d * vec2(-1., 4.))
            + at(p + d * vec2(7., 0.)) + at(p + d * vec2(-7., 0.)) + at(p + d * vec2(0., 8.)) + at(p + d * vec2(0., -8.));
  // Light spreads inside the thick glass: a wide, soft halo around everything bright.
  // Twelve looks around, on a spiral that is turned differently at every dot, so no edge is ever seen twice.
  vec3 halo = vec3(0.); float turn = 6.2832 * dust(gl_FragCoord.xy);
  for (int i = 0; i < 12; i++) { float n = float(i) + .5; vec3 s = at(p + d * (5. + 3.6 * n) * vec2(cos(turn + n * 2.4), sin(turn + n * 2.4))); halo += s * s * (1. - n / 14.); }     // squared: bright letters shine, the plain blue does not
  vec3 colour = sharp + (glow * .034 + halo * .062) * (1. - .85 * sharp);                 // what is bright already stays as it is
  // Old phosphor is worn: colours are less pure than on a new screen, and strongest in the middle.
  colour = mix(vec3(dot(colour, vec3(.3, .59, .11))), colour, .90) * (1.04 - .13 * dot(c, c) + .035 * sin(p.x * 5. + 1.) * sin(p.y * 4.));
  // A tube that is on is never black: the phosphor shimmers faintly blue, strongest in the middle.
  colour += vec3(.034, .052, .088) * (1.12 - .5 * dot(c, c)) * (.88 + .24 * dust(floor(p * size / 2.) + floor(time * 15.)));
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
    vec3 fault = vec3(.66, .84, .60) * grain * veil;
    solid = max(veil, stamp);
    if (filming > .5) {
      // The picture swims: a slow, faint wave that never bends a face out of shape.
      float line = floor(q.y * 85.);
      vec2 r = q;
      r.x += .0045 * sin(q.y * 7. + time * 1.8) + .0015 * sin(q.y * 23. - time * 3.) + .003 * (rand(line + tick) - .5);
      if (when > 0. && when < .05) r.x += .05 * (rand(floor(q.y * 14.) + tick) - .5);         // it loses its grip
      vec3 near = texture2D(camera, r).rgb;
      vec3 far = (texture2D(camera, r + vec2(.022, 0.)).rgb + texture2D(camera, r - vec2(.03, 0.)).rgb) * .5;
      const vec3 grey = vec3(.3, .59, .11);
      vec3 film = dot(near, grey) + (far - dot(far, grey)) * .75;      // sharp in brightness, smeared in colour
      film = (film - .5) * 1.25 + .53;                                 // burnt whites, blocked shadows
      film = floor(film * 14. + .5 * dust(cell)) / 14.;                // few shades
      fault += clamp(film, 0., 1.) * vec3(.93, 1.04, .90) * (1. - veil * .8);
      solid = 1.;
    }
    colour = mix(fault, sharp, stamp) + glow * .03 + vec3(.012, .02, .07);
    vec2 rim = smoothstep(vec2(0.), vec2(.05, .07), q) * smoothstep(vec2(0.), vec2(.05, .07), 1. - q);
    float bar = 1. - .16 * smoothstep(.13, 0., abs(fract(-time / 7.) * 1.4 - .2 - q.y)), shade = bar * mix(.5, 1., rim.x * rim.y);
    colour *= shade; solid = 1. - (1. - solid) * shade;
  }
  // The beam draws one line every 4 pixels. Bright lines swell and close the gaps, dark ones leave them open.
  float bright = clamp(dot(colour, vec3(.3, .59, .11)), 0., 1.), gap = mix(.30, .12, bright);
  float light = 1. - gap * (.5 - .5 * sin(p.y * size.y * 1.5708));
  colour *= .97 + .06 * vec3(cos(p.x * size.x * 2.0944), cos(p.x * size.x * 2.0944 - 2.0944), cos(p.x * size.x * 2.0944 + 2.0944));   // stripes of red, green and blue phosphor
  light *= 1. + .09 * smoothstep(.16, 0., abs(fract(p.y + time * .11) - .5));      // the beam's fresh band rolls slowly down
  light *= 1. - .30 * dot(c * c, c * c);                        // darker corners
  light *= .985 + .015 * sin(time * 9.);                        // the hum of the tube, barely there
  colour *= light * edge.x * edge.y;                             // what dims the picture dims the camera behind it too
  solid = 1. - (1. - solid) * light * edge.x * edge.y;
  // The glass in front does not move with the picture. It mirrors the room: a soft window on the left, a lamp's warm
  // edge on the right, and a thin shine where the glass curves away under the frame.
  vec2 g = uv * 2. - 1.; float lean = g.x + g.y * .22;
  float pane = smoothstep(-.93, -.84, lean) * smoothstep(-.18, -.30, lean) * smoothstep(.02, .30, g.y) * smoothstep(.95, .86, g.y);
  pane *= 1. - .75 * smoothstep(.022, .008, abs(lean + .56));
  colour += vec3(.085, .105, .145) * pane * (.45 + .55 * smoothstep(0., .9, g.y));
  colour += vec3(.02, .025, .04) * smoothstep(1.3, .2, length(g - vec2(-.55, .75)));
  float rim = max(abs(g.x), abs(g.y)), shine = smoothstep(.945, .972, rim) * smoothstep(1., .978, rim);
  colour += shine * (vec3(.12, .17, .32) * smoothstep(.6, -1., g.x) + vec3(.28, .18, .09) * smoothstep(-.4, 1., g.x)) * (.55 + .45 * g.y);
  colour += .10 * glitch.y * strip * rand(p.x * 300. + floor(p.y * 250.) * 7. + floor(time * 24.));   // snow in the torn strip
  gl_FragColor = vec4(colour, solid);
}`;

export class CRT {
  // holder: the element on the page. picture: the flat canvas. every: seconds between glitches, about (0 = none)
  // hole: where the webcam's picture goes, in pixels of the picture, or null. camera: see webcam.js
  constructor(holder, picture, every, hole, camera) {
    Object.assign(this, { picture, every, hole, camera, next: 0 });
    this.canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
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
    this.textures = [gl.createTexture(), gl.createTexture()];          // 0: the picture, 1: the camera
    for (const texture of this.textures) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]])
        gl.texParameteri(gl.TEXTURE_2D, name, value);
    }
    gl.uniform1i(gl.getUniformLocation(program, 'camera'), 1);
    this.filming = gl.getUniformLocation(program, 'filming');
    this.filmed = false;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform2f(gl.getUniformLocation(program, 'size'), WIDTH, HEIGHT);
    if (this.hole) {
      const { x, y, w, h } = this.hole, W = WIDTH, H = HEIGHT;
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

  // trouble: glitches that someone else decides (stage.js), or nothing
  draw(now, trouble) {
    const { gl } = this;
    if (!gl || gl.isContextLost()) return;
    const show = (unit, image) => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.textures[unit]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    };
    show(0, this.picture);
    if (this.camera?.shoot(now)) { show(1, this.camera.canvas); this.filmed = true; }
    gl.uniform1f(this.filming, this.filmed && this.camera.on ? 1 : 0);
    gl.uniform1f(this.time, (now / 1000) % 1000);
    gl.uniform4fv(this.glitch, trouble ?? this.trouble(now));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
