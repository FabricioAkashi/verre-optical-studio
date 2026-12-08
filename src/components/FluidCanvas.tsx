import { useEffect, useRef, useState } from 'react';
import { useOptical } from '../context/OpticalContext';
import { scrollStore } from '../lib/scrollStore';

const SIM_RES = 128;
const DYE_RES = 512;
const PRESSURE_ITERATIONS = 14;

const BASE_VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
uniform vec2 uTexelSize;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(uTexelSize.x, 0.0);
  vR = vUv + vec2(uTexelSize.x, 0.0);
  vT = vUv + vec2(0.0, uTexelSize.y);
  vB = vUv - vec2(0.0, uTexelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const SPLAT_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTarget;
uniform float uAspectRatio;
uniform vec2 uPoint;
uniform vec3 uValue;
uniform float uRadius;

void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspectRatio;
  float d2 = dot(p, p);
  float splat = exp(-d2 / max(uRadius, 0.0001));
  vec3 base = texture(uTarget, vUv).xyz;
  fragColor = vec4(base + splat * uValue, 1.0);
}
`;

const ADVECTION_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexelSize;
uniform float uDt;
uniform float uDissipation;

void main() {
  vec2 vel = texture(uVelocity, vUv).xy;
  vec2 coord = clamp(vUv - uDt * vel * uTexelSize, vec2(0.001), vec2(0.999));
  vec4 result = texture(uSource, coord);
  fragColor = result * uDissipation;
}
`;

const DYE_ADVECTION_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexelSize;
uniform float uDt;
uniform float uTime;
uniform float uScrollProgress;
uniform float uViscosity;
uniform float uRefraction;
uniform float uAspectRatio;
uniform float uRelax;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * valueNoise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

vec2 sampleAmbientCaustic(vec2 uv) {
  vec2 flowUv = (uv - 0.5) * vec2(uAspectRatio, 1.0) + vec2(0.0, -uScrollProgress * 0.65);
  float flowSpeed = mix(0.22, 0.08, uViscosity);
  float t = uTime * flowSpeed;

  vec2 q = vec2(
    fbm(flowUv * (1.4 + uRefraction * 0.4) + vec2(0.0, t * 0.42)),
    fbm(flowUv * (1.4 + uRefraction * 0.4) + vec2(5.2, -t * 0.35))
  );

  vec2 r = vec2(
    fbm(flowUv * 1.7 + 1.85 * q + vec2(1.7, 9.2) + 0.24 * t),
    fbm(flowUv * 1.7 + 1.85 * q + vec2(8.3, 2.8) - 0.21 * t)
  );

  float f = fbm(flowUv * 1.35 + (1.2 + uRefraction * 0.6) * r);
  float caustic = smoothstep(0.34, 0.88, f);
  float ribbon = pow(clamp(1.0 - abs(f - 0.52) * 3.2, 0.0, 1.0), 2.1);

  return vec2(caustic, ribbon);
}

void main() {
  vec2 vel = texture(uVelocity, vUv).xy;
  vec2 coord = clamp(vUv - uDt * vel * uTexelSize, vec2(0.001), vec2(0.999));
  vec2 advected = texture(uSource, coord).rg;
  vec2 ambientTarget = sampleAmbientCaustic(vUv);
  vec2 nextField = mix(advected, ambientTarget, uRelax);
  fragColor = vec4(nextField, 0.0, 1.0);
}
`;

const DIVERGENCE_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;

uniform sampler2D uVelocity;

void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;

  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;

  float div = 0.5 * (R - L + T - B);
  fragColor = vec4(div, 0.0, 0.0, 1.0);
}
`;

const CURL_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;

uniform sampler2D uVelocity;

void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  float vorticity = R - L - T + B;
  fragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
}
`;

const VORTICITY_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;

uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlStrength;
uniform float uDt;

void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;

  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= uCurlStrength * C;
  force.y *= -1.0;

  vec2 vel = texture(uVelocity, vUv).xy;
  vel += force * uDt;
  vel = clamp(vel, vec2(-900.0), vec2(900.0));
  fragColor = vec4(vel, 0.0, 1.0);
}
`;

const CLEAR_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTexture;
uniform float uValue;

void main() {
  fragColor = uValue * texture(uTexture, vUv);
}
`;

const PRESSURE_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;

uniform sampler2D uPressure;
uniform sampler2D uDivergence;

void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float div = texture(uDivergence, vUv).x;
  float pressure = (L + R + B + T - div) * 0.25;
  fragColor = vec4(pressure, 0.0, 0.0, 1.0);
}
`;

const GRADIENT_SUBTRACT_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;

uniform sampler2D uPressure;
uniform sampler2D uVelocity;

void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 vel = texture(uVelocity, vUv).xy;
  vel -= vec2(R - L, T - B);
  fragColor = vec4(vel, 0.0, 1.0);
}
`;

const DISPLAY_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;

uniform sampler2D uDye;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uRefraction;
uniform float uScrollProgress;

void main() {
  vec2 dC = texture(uDye, vUv).rg;
  vec2 dL = texture(uDye, vL).rg;
  vec2 dR = texture(uDye, vR).rg;
  vec2 dT = texture(uDye, vT).rg;
  vec2 dB = texture(uDye, vB).rg;

  float lumaL = dL.r + dL.g * 0.65;
  float lumaR = dR.r + dR.g * 0.65;
  float lumaT = dT.r + dT.g * 0.65;
  float lumaB = dB.r + dB.g * 0.65;

  // Subtle surface normal specular sheen as waves swirl past
  vec3 normal = normalize(vec3((lumaR - lumaL) * 2.2, (lumaT - lumaB) * 2.2, 0.42));
  vec3 lightDir = normalize(vec3(0.45, 0.65 - uScrollProgress * 0.3, 0.68));
  float spec = pow(max(dot(normal, lightDir), 0.0), 12.0) * (0.14 + uRefraction * 0.28);

  float caustic = clamp(dC.r, 0.0, 1.0);
  float ribbon = clamp(dC.g, 0.0, 1.0);

  vec3 baseObsidian = vec3(0.025, 0.033, 0.048);
  vec3 tintMix = mix(uColorA, uColorB, clamp(caustic * 0.72 + ribbon * 0.45, 0.0, 1.0));

  vec3 color = baseObsidian;
  color += tintMix * caustic * (0.48 + uRefraction * 0.26);
  color += mix(uColorA, uColorB, 0.65) * ribbon * 0.34;
  color += uColorB * spec * clamp(caustic + ribbon, 0.0, 1.0);

  // Vignette settles outer perimeter softly into deep mineral obsidian
  float vignette = smoothstep(1.32, 0.2, length((vUv - 0.5) * vec2(1.08, 1.0)));
  color = mix(baseObsidian, color, 0.48 + 0.52 * vignette);

  // Calm luminance ceiling preserves refined depth and AA legibility
  color = min(color, vec3(0.32));

  fragColor = vec4(color, 1.0);
}
`;

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (unit: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

interface ProgramWrapper {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  bind: () => void;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
) {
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

function createProgram(
  gl: WebGL2RenderingContext,
  vertexShader: WebGLShader,
  fragmentSource: string
): ProgramWrapper | null {
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (!frag) return null;

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(frag);
    return null;
  }
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(frag);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info) {
      uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
  }

  return {
    program,
    uniforms,
    bind: () => gl.useProgram(program),
  };
}

function createFBO(
  gl: WebGL2RenderingContext,
  w: number,
  h: number,
  internalFormat: number,
  format: number,
  type: number,
  filter: number
): FBO | null {
  const texture = gl.createTexture();
  const fbo = gl.createFramebuffer();
  if (!texture || !fbo) return null;

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    texture,
    0
  );
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(texture);
    return null;
  }

  return {
    texture,
    fbo,
    width: w,
    height: h,
    texelSizeX: 1.0 / w,
    texelSizeY: 1.0 / h,
    attach: (unit: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      return unit;
    },
  };
}

function createDoubleFBO(
  gl: WebGL2RenderingContext,
  w: number,
  h: number,
  internalFormat: number,
  format: number,
  type: number,
  filter: number
): DoubleFBO | null {
  const fbo1 = createFBO(gl, w, h, internalFormat, format, type, filter);
  const fbo2 = createFBO(gl, w, h, internalFormat, format, type, filter);
  if (!fbo1 || !fbo2) {
    if (fbo1) {
      gl.deleteFramebuffer(fbo1.fbo);
      gl.deleteTexture(fbo1.texture);
    }
    if (fbo2) {
      gl.deleteFramebuffer(fbo2.fbo);
      gl.deleteTexture(fbo2.texture);
    }
    return null;
  }

  return {
    width: w,
    height: h,
    texelSizeX: fbo1.texelSizeX,
    texelSizeY: fbo1.texelSizeY,
    read: fbo1,
    write: fbo2,
    swap() {
      const temp = this.read;
      this.read = this.write;
      this.write = temp;
    },
  };
}

function getResolution(baseRes: number, canvasWidth: number, canvasHeight: number) {
  let aspect = canvasWidth / Math.max(canvasHeight, 1);
  if (aspect < 1) aspect = 1.0 / aspect;
  const min = Math.round(baseRes);
  const max = Math.round(baseRes * aspect);
  return canvasWidth > canvasHeight
    ? { width: max, height: min }
    : { width: min, height: max };
}

export function FluidCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { palette, viscosity, refraction, isPaused } = useOptical();
  const [webglFailed, setWebglFailed] = useState(false);

  const uniformsRef = useRef({
    colorA: palette.shaderColorA,
    colorB: palette.shaderColorB,
    viscosity,
    refraction,
    isPaused,
  });

  const drawTriggerRef = useRef<(() => void) | null>(null);

  uniformsRef.current = {
    colorA: palette.shaderColorA,
    colorB: palette.shaderColorB,
    viscosity,
    refraction,
    isPaused,
  };

  useEffect(() => {
    drawTriggerRef.current?.();
  }, [isPaused, palette.id, viscosity, refraction]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const floatExt =
      gl.getExtension('EXT_color_buffer_float') ||
      gl.getExtension('EXT_color_buffer_half_float');
    if (!floatExt) {
      setWebglFailed(true);
      return;
    }

    gl.getExtension('OES_texture_float_linear');

    const baseVert = compileShader(gl, gl.VERTEX_SHADER, BASE_VERTEX_SHADER);
    if (!baseVert) {
      setWebglFailed(true);
      return;
    }

    const splatProgram = createProgram(gl, baseVert, SPLAT_FRAGMENT_SHADER);
    const advectionProgram = createProgram(gl, baseVert, ADVECTION_FRAGMENT_SHADER);
    const dyeAdvectionProgram = createProgram(
      gl,
      baseVert,
      DYE_ADVECTION_FRAGMENT_SHADER
    );
    const divergenceProgram = createProgram(gl, baseVert, DIVERGENCE_FRAGMENT_SHADER);
    const curlProgram = createProgram(gl, baseVert, CURL_FRAGMENT_SHADER);
    const vorticityProgram = createProgram(gl, baseVert, VORTICITY_FRAGMENT_SHADER);
    const clearProgram = createProgram(gl, baseVert, CLEAR_FRAGMENT_SHADER);
    const pressureProgram = createProgram(gl, baseVert, PRESSURE_FRAGMENT_SHADER);
    const gradSubtractProgram = createProgram(
      gl,
      baseVert,
      GRADIENT_SUBTRACT_FRAGMENT_SHADER
    );
    const displayProgram = createProgram(gl, baseVert, DISPLAY_FRAGMENT_SHADER);

    gl.deleteShader(baseVert);

    if (
      !splatProgram ||
      !advectionProgram ||
      !dyeAdvectionProgram ||
      !divergenceProgram ||
      !curlProgram ||
      !vorticityProgram ||
      !clearProgram ||
      !pressureProgram ||
      !gradSubtractProgram ||
      !displayProgram
    ) {
      setWebglFailed(true);
      return;
    }

    const vbo = gl.createBuffer();
    const ebo = gl.createBuffer();
    if (!vbo || !ebo) {
      setWebglFailed(true);
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
      gl.STATIC_DRAW
    );
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array([0, 1, 2, 0, 2, 3]),
      gl.STATIC_DRAW
    );
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    const blit = (target: FBO | null) => {
      if (target === null) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } else {
        gl.viewport(0, 0, target.width, target.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    };

    const updateCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    };
    updateCanvasSize();

    const simRes = getResolution(SIM_RES, canvas.width, canvas.height);
    const dyeRes = getResolution(DYE_RES, canvas.width, canvas.height);

    const velocity = createDoubleFBO(
      gl,
      simRes.width,
      simRes.height,
      gl.RGBA16F,
      gl.RGBA,
      gl.HALF_FLOAT,
      gl.LINEAR
    );
    const dye = createDoubleFBO(
      gl,
      dyeRes.width,
      dyeRes.height,
      gl.RGBA16F,
      gl.RGBA,
      gl.HALF_FLOAT,
      gl.LINEAR
    );
    const curl = createFBO(
      gl,
      simRes.width,
      simRes.height,
      gl.R16F,
      gl.RED,
      gl.HALF_FLOAT,
      gl.NEAREST
    );
    const divergence = createFBO(
      gl,
      simRes.width,
      simRes.height,
      gl.R16F,
      gl.RED,
      gl.HALF_FLOAT,
      gl.NEAREST
    );
    const pressure = createDoubleFBO(
      gl,
      simRes.width,
      simRes.height,
      gl.R16F,
      gl.RED,
      gl.HALF_FLOAT,
      gl.NEAREST
    );

    if (!velocity || !dye || !curl || !divergence || !pressure) {
      setWebglFailed(true);
      return;
    }

    // Velocity-only injection: mouse pushes and swirls existing ambient fluid with zero dye/light-ball artifacts
    const splatVelocity = (
      x: number,
      y: number,
      dx: number,
      dy: number,
      velRadius: number
    ) => {
      const aspectRatio = canvas.width / Math.max(canvas.height, 1);
      splatProgram.bind();
      gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
      gl.uniform1f(splatProgram.uniforms.uAspectRatio, aspectRatio);
      gl.uniform2f(splatProgram.uniforms.uPoint, x, y);
      gl.uniform3f(splatProgram.uniforms.uValue, dx, dy, 0.0);
      gl.uniform1f(splatProgram.uniforms.uRadius, velRadius);
      blit(velocity.write);
      velocity.swap();
    };

    const advectOpticalField = (
      dt: number,
      simTime: number,
      scrollProgress: number,
      viscosityValue: number,
      refractionValue: number,
      relax: number
    ) => {
      const aspectRatio = canvas.width / Math.max(canvas.height, 1);
      dyeAdvectionProgram.bind();
      gl.uniform2f(
        dyeAdvectionProgram.uniforms.uTexelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(dyeAdvectionProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(dyeAdvectionProgram.uniforms.uSource, dye.read.attach(1));
      gl.uniform1f(dyeAdvectionProgram.uniforms.uDt, dt);
      gl.uniform1f(dyeAdvectionProgram.uniforms.uTime, simTime);
      gl.uniform1f(dyeAdvectionProgram.uniforms.uScrollProgress, scrollProgress);
      gl.uniform1f(dyeAdvectionProgram.uniforms.uViscosity, viscosityValue);
      gl.uniform1f(dyeAdvectionProgram.uniforms.uRefraction, refractionValue);
      gl.uniform1f(dyeAdvectionProgram.uniforms.uAspectRatio, aspectRatio);
      gl.uniform1f(dyeAdvectionProgram.uniforms.uRelax, relax);
      blit(dye.write);
      dye.swap();
    };

    const stepSimulation = (
      dt: number,
      simTime: number,
      scrollProgress: number,
      viscosityValue: number,
      refractionValue: number
    ) => {
      gl.disable(gl.BLEND);

      const curlStrength = 18.0 - viscosityValue * 10.0;
      const velDissipation = Math.exp(-(0.55 + viscosityValue * 0.95) * dt);
      const relax = 1.0 - Math.exp(-(0.32 + viscosityValue * 0.35) * dt);

      curlProgram.bind();
      gl.uniform2f(
        curlProgram.uniforms.uTexelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(curl);

      vorticityProgram.bind();
      gl.uniform2f(
        vorticityProgram.uniforms.uTexelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
      gl.uniform1f(vorticityProgram.uniforms.uCurlStrength, curlStrength);
      gl.uniform1f(vorticityProgram.uniforms.uDt, dt);
      blit(velocity.write);
      velocity.swap();

      divergenceProgram.bind();
      gl.uniform2f(
        divergenceProgram.uniforms.uTexelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(divergence);

      clearProgram.bind();
      gl.uniform1i(clearProgram.uniforms.uTexture, pressure.read.attach(0));
      gl.uniform1f(clearProgram.uniforms.uValue, 0.78);
      blit(pressure.write);
      pressure.swap();

      pressureProgram.bind();
      gl.uniform2f(
        pressureProgram.uniforms.uTexelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
      for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
        gl.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
        blit(pressure.write);
        pressure.swap();
      }

      gradSubtractProgram.bind();
      gl.uniform2f(
        gradSubtractProgram.uniforms.uTexelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(gradSubtractProgram.uniforms.uPressure, pressure.read.attach(0));
      gl.uniform1i(gradSubtractProgram.uniforms.uVelocity, velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();

      advectionProgram.bind();
      gl.uniform2f(
        advectionProgram.uniforms.uTexelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(advectionProgram.uniforms.uSource, velocity.read.attach(0));
      gl.uniform1f(advectionProgram.uniforms.uDt, dt);
      gl.uniform1f(advectionProgram.uniforms.uDissipation, velDissipation);
      blit(velocity.write);
      velocity.swap();

      advectOpticalField(
        dt,
        simTime,
        scrollProgress,
        viscosityValue,
        refractionValue,
        relax
      );
    };

    let simTime = 2.4;
    let smoothedProgress = scrollStore.progress;

    // Populate the initial optical FBO cleanly with the continuous ambient caustic field
    gl.disable(gl.BLEND);
    advectOpticalField(
      0.016,
      simTime,
      smoothedProgress,
      uniformsRef.current.viscosity,
      uniformsRef.current.refraction,
      1.0
    );

    let lastPointerX = 0.5;
    let lastPointerY = 0.5;
    let hasPointer = false;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || uniformsRef.current.isPaused) return;

      const nx = e.clientX / Math.max(window.innerWidth, 1);
      const ny = 1.0 - e.clientY / Math.max(window.innerHeight, 1);

      if (!hasPointer) {
        hasPointer = true;
        lastPointerX = nx;
        lastPointerY = ny;
        return;
      }

      const dx = nx - lastPointerX;
      const dy = ny - lastPointerY;
      const dist = Math.hypot(dx, dy);

      lastPointerX = nx;
      lastPointerY = ny;

      if (dist < 0.0005) return;

      // Sub-step cursor travel with velocity-only impulses so ambient waves swirl smoothly
      const steps = Math.min(10, Math.max(1, Math.ceil(dist / 0.014)));
      const stepDx = dx / steps;
      const stepDy = dy / steps;

      const vx = Math.max(-420, Math.min(420, stepDx * 2600));
      const vy = Math.max(-420, Math.min(420, stepDy * 2600));

      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const sx = nx - dx * (1 - t);
        const sy = ny - dy * (1 - t);
        splatVelocity(sx, sy, vx, vy, 0.0065);
      }
    };

    window.addEventListener('resize', updateCanvasSize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let lastNow = performance.now();
    let rafId = 0;
    let currentColorA: [number, number, number] = [...uniformsRef.current.colorA];
    let currentColorB: [number, number, number] = [...uniformsRef.current.colorB];

    const renderFrame = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;

      const u = uniformsRef.current;

      const scrollAlpha = 1 - Math.exp(-4.2 * dt);
      const prevProgress = smoothedProgress;
      smoothedProgress += (scrollStore.progress - smoothedProgress) * scrollAlpha;
      const scrollDelta = smoothedProgress - prevProgress;

      if (!u.isPaused) {
        simTime += dt;

        // Gentle vertical scroll buoyancy without twitching
        if (Math.abs(scrollDelta) > 0.0002) {
          const pushY = Math.max(-90, Math.min(90, -scrollDelta * 900));
          splatVelocity(0.5, 0.5, 0, pushY, 0.08);
        }

        stepSimulation(dt, simTime, smoothedProgress, u.viscosity, u.refraction);
      }

      const colorAlpha = 1 - Math.exp(-5.5 * dt);
      for (let i = 0; i < 3; i++) {
        currentColorA[i] += (u.colorA[i] - currentColorA[i]) * colorAlpha;
        currentColorB[i] += (u.colorB[i] - currentColorB[i]) * colorAlpha;
      }

      displayProgram.bind();
      gl.uniform2f(
        displayProgram.uniforms.uTexelSize,
        dye.texelSizeX,
        dye.texelSizeY
      );
      gl.uniform1i(displayProgram.uniforms.uDye, dye.read.attach(0));
      gl.uniform3fv(displayProgram.uniforms.uColorA, currentColorA);
      gl.uniform3fv(displayProgram.uniforms.uColorB, currentColorB);
      gl.uniform1f(displayProgram.uniforms.uRefraction, u.refraction);
      gl.uniform1f(displayProgram.uniforms.uScrollProgress, smoothedProgress);
      blit(null);

      if (!u.isPaused) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    drawTriggerRef.current = () => {
      if (rafId === 0) {
        lastNow = performance.now();
        renderFrame(lastNow);
      }
    };

    renderFrame(lastNow);

    return () => {
      drawTriggerRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateCanvasSize);
      window.removeEventListener('pointermove', handlePointerMove);

      const deleteSingle = (item: FBO) => {
        gl.deleteFramebuffer(item.fbo);
        gl.deleteTexture(item.texture);
      };
      deleteSingle(velocity.read);
      deleteSingle(velocity.write);
      deleteSingle(dye.read);
      deleteSingle(dye.write);
      deleteSingle(curl);
      deleteSingle(divergence);
      deleteSingle(pressure.read);
      deleteSingle(pressure.write);

      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ebo);
      gl.deleteProgram(splatProgram.program);
      gl.deleteProgram(advectionProgram.program);
      gl.deleteProgram(dyeAdvectionProgram.program);
      gl.deleteProgram(divergenceProgram.program);
      gl.deleteProgram(curlProgram.program);
      gl.deleteProgram(vorticityProgram.program);
      gl.deleteProgram(clearProgram.program);
      gl.deleteProgram(pressureProgram.program);
      gl.deleteProgram(gradSubtractProgram.program);
      gl.deleteProgram(displayProgram.program);
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: `radial-gradient(65% 55% at 72% 28%, rgba(${palette.accentRgb}, 0.16), transparent 70%), radial-gradient(50% 45% at 22% 78%, rgba(${palette.accentRgb}, 0.11), transparent 72%), #07090D`,
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
