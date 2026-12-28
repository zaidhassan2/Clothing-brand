// 360° turn from two photos (front and back). While the model is still you see the
// untouched photo. While it turns, each horizontal slice of the cut-out is wrapped
// round an ellipse, so the figure has thickness instead of flipping flat.
import React, { useEffect, useRef } from 'react';

const ROWS = 220;
const COLS = 32;
const DEPTH = 0.3; // body thickness compared with its width

const VERTEX = `
attribute vec4 a_shape; // front centre, front half width, back centre, back half width
attribute vec2 a_place; // angle round the ellipse, height
attribute vec2 a_uv;
uniform mediump float u_turn;
uniform vec4 u_fit; // x scale, y scale, x offset, y offset
varying vec2 v_uv;
varying float v_facing;
void main() {
  float c = cos(u_turn), s = sin(u_turn);
  float k = 0.5 - 0.5 * c; // outline moves from the front photo's to the back photo's
  float centre = mix(a_shape.x, a_shape.z, k);
  float half_width = mix(a_shape.y, a_shape.w, k);
  float x = centre + half_width * sin(a_place.x);
  float z = half_width * ${DEPTH.toFixed(2)} * cos(a_place.x);
  float rx = x * c + z * s;
  float rz = z * c - x * s;
  v_facing = cos(a_place.x + u_turn);
  v_uv = a_uv;
  float depth = rz * u_fit.x; // pixels to screen units
  float w = 1.0 - depth * 0.25 * abs(s); // slight perspective, only while turned
  gl_Position = vec4(rx * u_fit.x + u_fit.z * w, a_place.y * u_fit.y + u_fit.w * w, -depth * 0.5 * w, w);
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D u_image;
uniform mediump float u_turn;
varying vec2 v_uv;
varying float v_facing;
void main() {
  if (v_facing < -0.1) discard;
  vec4 colour = texture2D(u_image, v_uv);
  if (colour.a < 0.1) discard;
  float shade = mix(1.0, 0.7 + 0.3 * clamp(v_facing, 0.0, 1.0), abs(sin(u_turn)));
  gl_FragColor = vec4(colour.rgb * shade, colour.a);
}`;

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

// Left and right edge of the visible pixels in every slice (0..1 of image width)
function measure(image) {
  const width = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = ROWS + 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, ROWS + 1);
  const { data } = context.getImageData(0, 0, width, ROWS + 1);
  const raw = [];
  for (let y = 0; y <= ROWS; y += 1) {
    let left = width;
    let right = 0;
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 180) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
      }
    }
    raw.push(right > left ? [left / width, right / width] : null);
  }
  // step just inside each edge, so the two halves meet on solid pixels
  return raw.map((row) => {
    if (!row) return [0.5, 0.5];
    const inset = Math.min(1.5 / width, (row[1] - row[0]) / 4);
    return [row[0] + inset, row[1] - inset];
  });
}

function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const shapeAt = gl.getAttribLocation(program, 'a_shape');
  const placeAt = gl.getAttribLocation(program, 'a_place');
  const uvAt = gl.getAttribLocation(program, 'a_uv');
  const turnAt = gl.getUniformLocation(program, 'u_turn');
  const fitAt = gl.getUniformLocation(program, 'u_fit');

  const indices = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const a = y * (COLS + 1) + x;
      const b = a + COLS + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // soft edges
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const texture = (image) => {
    // power-of-two copy, so mipmaps can be used and fine detail does not shimmer
    const copy = document.createElement('canvas');
    copy.width = 1024;
    copy.height = 1024;
    copy.getContext('2d').drawImage(image, 0, 0, 1024, 1024);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  let faces = [];
  let size = [2, 3];

  return {
    setImages(front, back) {
      faces.forEach((face) => {
        gl.deleteTexture(face.texture);
        gl.deleteBuffer(face.buffer);
      });
      size = [front.naturalWidth, front.naturalHeight];
      const [W, H] = size;
      const frontRows = measure(front);
      const backRows = measure(back);
      faces = [front, back].map((image, side) => {
        const data = [];
        for (let y = 0; y <= ROWS; y += 1) {
          const [l, r] = frontRows[y];
          const [bl, br] = backRows[y];
          for (let x = 0; x <= COLS; x += 1) {
            // front covers -90..90 degrees, back covers the other half
            const angle = -Math.PI / 2 + (Math.PI * x) / COLS + side * Math.PI;
            const across = (Math.sin(angle) + 1) / 2;
            const u = side === 0 ? l + across * (r - l) : bl + (1 - across) * (br - bl);
            data.push(
              ((l + r) / 2 - 0.5) * W, ((r - l) / 2) * W,
              (0.5 - (bl + br) / 2) * W, ((br - bl) / 2) * W, // back outline, mirrored
              angle, (0.5 - y / ROWS) * H,
              u, y / ROWS
            );
          }
        }
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        return { buffer, texture: texture(image) };
      });
    },
    draw(degrees) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height || !faces.length) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // same as object-fit: contain, standing on the bottom edge
      const scale = Math.min(width / size[0], height / size[1]);
      const sx = (2 * scale) / width;
      const sy = (2 * scale) / height;
      gl.uniform4f(fitAt, sx, sy, 0, -1 + (size[1] * sy) / 2);
      gl.uniform1f(turnAt, (degrees * Math.PI) / 180);

      faces.forEach((face) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, face.buffer);
        gl.enableVertexAttribArray(shapeAt);
        gl.vertexAttribPointer(shapeAt, 4, gl.FLOAT, false, 32, 0);
        gl.enableVertexAttribArray(placeAt);
        gl.vertexAttribPointer(placeAt, 2, gl.FLOAT, false, 32, 16);
        gl.enableVertexAttribArray(uvAt);
        gl.vertexAttribPointer(uvAt, 2, gl.FLOAT, false, 32, 24);
        gl.bindTexture(gl.TEXTURE_2D, face.texture);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      });
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

const isBackAngle = (degrees) => Math.abs(Math.round(degrees / 180)) % 2 === 1;
const LEAN = 24; // furthest the figure can be held while dragging
const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

// Glide from the current angle to a new one; longer turns take a little longer
function glide(m, to) {
  m.from = m.angle;
  m.to = to;
  m.start = performance.now();
  m.length = 320 + Math.min(Math.abs(to - m.from), 180) * 2.6;
}

export default function Turntable({ front, back, isBack = false, onFace, onError, alt }) {
  const hostRef = useRef(null);
  const rendererRef = useRef(null);
  const frontRef = useRef(null);
  const backRef = useRef(null);
  const loaded = useRef(false);
  const first = isBack ? 180 : 0;
  const motion = useRef({ angle: first, target: first, from: first, to: first, start: 0, length: 1, dragging: false, x: 0 });
  const callbacks = useRef({});
  callbacks.current = { onFace, onError };

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'turntable-canvas';
    hostRef.current.appendChild(canvas);
    const renderer = createRenderer(canvas);
    rendererRef.current = renderer;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;

    const tick = (now) => {
      const m = motion.current;
      if (!m.dragging) {
        const t = calm ? 1 : Math.min(1, Math.max(0, (now - m.start) / m.length));
        m.angle = m.from + (m.to - m.from) * ease(t);
      }
      // still: show the untouched photo. Turning: show the 3D drawing.
      const resting = !m.dragging && (calm || now - m.start > m.length);
      const photo = resting || !loaded.current || !renderer;
      const showBack = isBackAngle(m.angle);
      if (frontRef.current) frontRef.current.style.opacity = photo && !showBack ? '1' : '0';
      if (backRef.current) backRef.current.style.opacity = photo && showBack ? '1' : '0';
      canvas.style.visibility = photo ? 'hidden' : 'visible';
      if (!photo) renderer.draw(m.angle);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      renderer?.dispose();
      canvas.remove();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loaded.current = false;
    Promise.all([loadImage(`/images/${front}`), loadImage(`/images/${back}`)])
      .then(([a, b]) => {
        if (cancelled || !rendererRef.current) return;
        rendererRef.current.setImages(a, b);
        loaded.current = true;
      })
      .catch((error) => {
        console.error(String(error));
        if (!cancelled) callbacks.current.onError?.();
      });
    return () => {
      cancelled = true;
    };
  }, [front, back]);

  // "See the back / front" buttons
  useEffect(() => {
    const m = motion.current;
    if (isBackAngle(m.target) !== isBack) {
      m.target += 180;
      glide(m, m.target);
    }
  }, [isBack]);

  const settle = (degrees) => {
    const m = motion.current;
    m.target = degrees;
    glide(m, degrees);
    callbacks.current.onFace?.(isBackAngle(degrees));
  };

  const down = (event) => {
    event.stopPropagation();
    const m = motion.current;
    m.dragging = true;
    m.x = event.clientX;
    m.held = m.angle - m.target;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const move = (event) => {
    const m = motion.current;
    if (!m.dragging) return;
    event.stopPropagation();
    // follows the hand, but eases off before the side view
    const lean = m.held + (event.clientX - m.x) * 0.25;
    m.angle = m.target + LEAN * Math.tanh(lean / LEAN);
  };

  const up = (event) => {
    const m = motion.current;
    if (!m.dragging) return;
    event.stopPropagation();
    m.dragging = false;
    const dragged = event.clientX - m.x;
    settle(m.target + (Math.abs(dragged) > 60 ? Math.sign(dragged) * 180 : 0));
  };

  const key = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    settle(motion.current.target + (event.key === 'ArrowRight' ? 180 : -180));
  };

  return (
    <div
      ref={hostRef}
      className="turntable"
      role="img"
      aria-label={`${alt}. Drag sideways to turn.`}
      tabIndex={0}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <img ref={frontRef} src={`/images/${front}`} alt="" draggable="false" />
      <img ref={backRef} src={`/images/${back}`} alt="" draggable="false" style={{ opacity: 0 }} />
    </div>
  );
}
