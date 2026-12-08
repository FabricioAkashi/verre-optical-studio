import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import { useOptical } from '../context/OpticalContext';

export type ElasticReturnPreset = 'snappy' | 'liquid' | 'gel';

interface FluidImageCanvasProps {
  src: string;
  alt: string;
  returnPreset: ElasticReturnPreset;
  rippleTrigger: number;
  onActivityChange?: (active: boolean) => void;
}

const GRID_W = 48;
const GRID_H = 48;

const PRESET_PHYSICS: Record<
  ElasticReturnPreset,
  { stiffness: number; damping: number; coupling: number }
> = {
  snappy: { stiffness: 125, damping: 16.5, coupling: 44 },
  liquid: { stiffness: 74, damping: 11.5, coupling: 40 },
  gel: { stiffness: 44, damping: 8.2, coupling: 36 },
};

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;

uniform sampler2D uImage;
uniform sampler2D uDispMap;
uniform vec2 uCanvasSize;
uniform vec2 uImageSize;
uniform vec3 uAccentColor;

vec2 getContainUv(vec2 uv) {
  float canvasAspect = uCanvasSize.x / max(uCanvasSize.y, 1.0);
  float imageAspect = uImageSize.x / max(uImageSize.y, 1.0);
  // Extra transparent headroom so stretched lava-lamp lobes never clip at container edges
  vec2 scale = vec2(1.12);
  if (canvasAspect > imageAspect) {
    scale.x *= canvasAspect / imageAspect;
  } else {
    scale.y *= imageAspect / canvasAspect;
  }
  return (uv - 0.5) * scale + 0.5;
}

vec4 sampleCutout(vec2 uv) {
  if (uv.x <= 0.002 || uv.x >= 0.998 || uv.y <= 0.002 || uv.y >= 0.998) {
    return vec4(0.0);
  }
  return texture2D(uImage, uv);
}

void main() {
  vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
  vec4 dispTex = texture2D(uDispMap, screenUv);
  vec2 disp = (dispTex.rg - 0.5) * 2.0 * 0.115;
  float bulge = (dispTex.b - 0.5) * 2.0;

  vec2 baseUv = getContainUv(screenUv);
  vec2 sampleUv = baseUv - disp;

  // Subtle RGB chromatic dispersion proportional to displacement
  vec4 cR = sampleCutout(baseUv - disp * 1.12);
  vec4 cG = sampleCutout(sampleUv);
  vec4 cB = sampleCutout(baseUv - disp * 0.88);

  float rawAlpha = cG.a;

  // Smooth metaball/surface-tension neighborhood alpha during liquid motion
  float off = 0.014;
  float a1 = sampleCutout(sampleUv + vec2(off, 0.0)).a;
  float a2 = sampleCutout(sampleUv - vec2(off, 0.0)).a;
  float a3 = sampleCutout(sampleUv + vec2(0.0, off)).a;
  float a4 = sampleCutout(sampleUv - vec2(0.0, off)).a;
  float avgAlpha = (rawAlpha * 2.0 + a1 + a2 + a3 + a4) / 6.0;
  float gooAlpha = smoothstep(0.24, 0.58, avgAlpha + bulge * 0.34);

  float energy = clamp(length(disp) * 14.0 + abs(bulge) * 1.4, 0.0, 1.5);
  float gooMix = clamp(energy * 2.2, 0.0, 1.0);
  float finalAlpha = mix(rawAlpha, gooAlpha, gooMix);

  if (finalAlpha < 0.004) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Un-premultiply color cleanly if needed, preserving exact original shading at rest
  vec3 baseRgb = vec3(
    cR.a > 0.01 ? cR.r : cG.r,
    cG.r == 0.0 && cG.g == 0.0 && cG.b == 0.0 ? 0.0 : cG.g,
    cB.a > 0.01 ? cB.b : cG.b
  );
  baseRgb = vec3(cR.r, cG.g, cB.b);

  // Subtle luminous rim contour separating silhouette from dark obsidian canvas
  float rimGradient = clamp(abs(a1 - a2) + abs(a3 - a4), 0.0, 1.0);
  float edgeBand = smoothstep(0.05, 0.65, finalAlpha) * (1.0 - smoothstep(0.65, 0.98, finalAlpha));
  float rimFactor = clamp(rimGradient * 0.65 + edgeBand * 0.85, 0.0, 1.0);

  vec3 rimTint = mix(vec3(0.95, 0.97, 1.0), uAccentColor, 0.68);
  vec3 finalColor = baseRgb + rimTint * rimFactor * (0.28 + energy * 0.42);

  gl_FragColor = vec4(finalColor * finalAlpha, finalAlpha);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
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

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [0.49, 0.77, 0.91];
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

export function FluidImageCanvas({
  src,
  alt,
  returnPreset,
  rippleTrigger,
  onActivityChange,
}: FluidImageCanvasProps) {
  const { isPaused, palette } = useOptical();
  const prefersReduced = useReducedMotion();
  const useStaticFallback = isPaused || Boolean(prefersReduced);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const physicsRef = useRef(PRESET_PHYSICS[returnPreset]);
  physicsRef.current = PRESET_PHYSICS[returnPreset];

  const accentColorRef = useRef<[number, number, number]>(
    hexToRgbNorm(palette.accentHex)
  );
  accentColorRef.current = hexToRgbNorm(palette.accentHex);

  const onActivityRef = useRef(onActivityChange);
  onActivityRef.current = onActivityChange;

  const injectImpulseRef = useRef<
    ((nx: number, ny: number, ix: number, iy: number, radial?: boolean) => void) | null
  >(null);
  const redrawStaticRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    redrawStaticRef.current?.();
  }, [palette.accentHex]);

  useEffect(() => {
    if (rippleTrigger <= 0 || useStaticFallback) return;
    injectImpulseRef.current?.(0.5, 0.5, 0, 0, true);
  }, [rippleTrigger, useStaticFallback]);

  useEffect(() => {
    if (useStaticFallback) {
      onActivityRef.current?.(false);
      return;
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: false,
      stencil: false,
    });
    if (!gl) {
      setWebglUnavailable(true);
      return;
    }

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vert || !frag) {
      setWebglUnavailable(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglUnavailable(true);
      return;
    }
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglUnavailable(true);
      return;
    }

    gl.useProgram(program);
    gl.disable(gl.BLEND);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      image: gl.getUniformLocation(program, 'uImage'),
      dispMap: gl.getUniformLocation(program, 'uDispMap'),
      canvasSize: gl.getUniformLocation(program, 'uCanvasSize'),
      imageSize: gl.getUniformLocation(program, 'uImageSize'),
      accentColor: gl.getUniformLocation(program, 'uAccentColor'),
    };

    const imageTex = gl.createTexture();
    const dispTex = gl.createTexture();
    if (!imageTex || !dispTex) {
      setWebglUnavailable(true);
      return;
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, imageTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // Transparent 1x1 placeholder until artwork finishes loading
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 0])
    );

    const cellCount = GRID_W * GRID_H;
    const dispX = new Float32Array(cellCount);
    const dispY = new Float32Array(cellCount);
    const bulge = new Float32Array(cellCount);
    const velX = new Float32Array(cellCount);
    const velY = new Float32Array(cellCount);
    const bulgeVel = new Float32Array(cellCount);
    const dispBytes = new Uint8Array(cellCount * 4);

    const writeNeutralDispBytes = () => {
      for (let i = 0; i < cellCount; i++) {
        dispBytes[i * 4] = 128;
        dispBytes[i * 4 + 1] = 128;
        dispBytes[i * 4 + 2] = 128;
        dispBytes[i * 4 + 3] = 255;
      }
    };
    writeNeutralDispBytes();

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, dispTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      GRID_W,
      GRID_H,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      dispBytes
    );

    let imageW = 1024;
    let imageH = 1024;
    let imageReady = false;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    updateSize();

    const drawFrame = () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1i(loc.image, 0);
      gl.uniform1i(loc.dispMap, 1);
      gl.uniform2f(loc.canvasSize, canvas.width, canvas.height);
      gl.uniform2f(loc.imageSize, imageW, imageH);
      gl.uniform3fv(loc.accentColor, accentColorRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const uploadDispTexture = () => {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, dispTex);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        GRID_W,
        GRID_H,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        dispBytes
      );
    };

    let rafId = 0;
    let lastNow = performance.now();
    let isSimActive = false;

    const setActiveState = (active: boolean) => {
      if (isSimActive !== active) {
        isSimActive = active;
        onActivityRef.current?.(active);
      }
    };

    const stepLoop = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;

      const { stiffness, damping, coupling } = physicsRef.current;
      const subDt = dt * 0.5;
      let totalEnergy = 0;

      for (let step = 0; step < 2; step++) {
        for (let y = 0; y < GRID_H; y++) {
          const row = y * GRID_W;
          const up = Math.max(0, y - 1) * GRID_W;
          const down = Math.min(GRID_H - 1, y + 1) * GRID_W;

          for (let x = 0; x < GRID_W; x++) {
            const idx = row + x;
            const left = row + Math.max(0, x - 1);
            const right = row + Math.min(GRID_W - 1, x + 1);

            const cx = dispX[idx];
            const cy = dispY[idx];
            const cb = bulge[idx];

            const avgX =
              (dispX[left] + dispX[right] + dispX[up + x] + dispX[down + x]) *
              0.25;
            const avgY =
              (dispY[left] + dispY[right] + dispY[up + x] + dispY[down + x]) *
              0.25;
            const avgB =
              (bulge[left] + bulge[right] + bulge[up + x] + bulge[down + x]) *
              0.25;

            const ax =
              -stiffness * cx + coupling * (avgX - cx) - damping * velX[idx];
            const ay =
              -stiffness * cy + coupling * (avgY - cy) - damping * velY[idx];
            const ab =
              -stiffness * cb + coupling * (avgB - cb) - damping * bulgeVel[idx];

            velX[idx] += ax * subDt;
            velY[idx] += ay * subDt;
            bulgeVel[idx] += ab * subDt;
          }
        }

        for (let i = 0; i < cellCount; i++) {
          dispX[i] = Math.max(-1.0, Math.min(1.0, dispX[i] + velX[i] * subDt));
          dispY[i] = Math.max(-1.0, Math.min(1.0, dispY[i] + velY[i] * subDt));
          bulge[i] = Math.max(-1.0, Math.min(1.0, bulge[i] + bulgeVel[i] * subDt));

          const gx = i % GRID_W;
          const gy = Math.floor(i / GRID_W);
          if (gx === 0 || gx === GRID_W - 1 || gy === 0 || gy === GRID_H - 1) {
            dispX[i] = 0;
            dispY[i] = 0;
            bulge[i] = 0;
            velX[i] = 0;
            velY[i] = 0;
            bulgeVel[i] = 0;
          }

          if (step === 1) {
            totalEnergy +=
              dispX[i] * dispX[i] +
              dispY[i] * dispY[i] +
              bulge[i] * bulge[i] +
              (velX[i] * velX[i] + velY[i] * velY[i] + bulgeVel[i] * bulgeVel[i]) *
                0.02;
          }
        }
      }

      if (totalEnergy < 0.00045) {
        dispX.fill(0);
        dispY.fill(0);
        bulge.fill(0);
        velX.fill(0);
        velY.fill(0);
        bulgeVel.fill(0);
        writeNeutralDispBytes();
        uploadDispTexture();
        drawFrame();
        setActiveState(false);
        rafId = 0;
        return;
      }

      for (let i = 0; i < cellCount; i++) {
        const bx = Math.round((dispX[i] * 0.5 + 0.5) * 255);
        const by = Math.round((dispY[i] * 0.5 + 0.5) * 255);
        const bb = Math.round((bulge[i] * 0.5 + 0.5) * 255);
        dispBytes[i * 4] = Math.max(0, Math.min(255, bx));
        dispBytes[i * 4 + 1] = Math.max(0, Math.min(255, by));
        dispBytes[i * 4 + 2] = Math.max(0, Math.min(255, bb));
      }

      uploadDispTexture();
      drawFrame();
      rafId = window.requestAnimationFrame(stepLoop);
    };

    const wakeLoop = () => {
      setActiveState(true);
      if (rafId === 0) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(stepLoop);
      }
    };

    injectImpulseRef.current = (
      nx: number,
      ny: number,
      ix: number,
      iy: number,
      radial = false
    ) => {
      const cx = nx * (GRID_W - 1);
      const cy = ny * (GRID_H - 1);
      const radiusSq = radial ? 46.0 : 28.0;

      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const d2 = dx * dx + dy * dy;
          if (d2 > radiusSq * 2.8) continue;

          const falloff = Math.exp(-d2 / radiusSq);
          const idx = y * GRID_W + x;

          if (radial) {
            const dist = Math.sqrt(d2) + 0.001;
            const lobe = Math.exp(-Math.pow((dist - 5.2) * 0.36, 2.0));
            velX[idx] += (dx / dist) * lobe * 9.5;
            velY[idx] += (dy / dist) * lobe * 9.5;
            bulgeVel[idx] += falloff * 5.2;
          } else {
            // Viscous lava-lamp pull stretches silhouette lobes smoothly along cursor stroke
            velX[idx] = Math.max(-13, Math.min(13, velX[idx] + ix * falloff));
            velY[idx] = Math.max(-13, Math.min(13, velY[idx] + iy * falloff));
            bulgeVel[idx] = Math.min(
              8.0,
              bulgeVel[idx] + Math.min(3.4, Math.hypot(ix, iy) * 0.42) * falloff
            );
          }
        }
      }

      if (imageReady) {
        wakeLoop();
      }
    };

    redrawStaticRef.current = () => {
      if (imageReady && rafId === 0) {
        drawFrame();
      }
    };

    let disposed = false;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (disposed) return;
      imageW = img.naturalWidth || 1024;
      imageH = img.naturalHeight || 1024;
      imageReady = true;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imageTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      drawFrame();
    };
    img.src = src;

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
      if (imageReady) drawFrame();
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      injectImpulseRef.current = null;
      redrawStaticRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      gl.deleteTexture(imageTex);
      gl.deleteTexture(dispTex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      setActiveState(false);
    };
  }, [src, useStaticFallback]);

  const lastPointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (useStaticFallback || webglUnavailable) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(rect.height, 1)));

    const prev = lastPointerRef.current;
    if (!prev.active) {
      prev.x = nx;
      prev.y = ny;
      prev.active = true;
      return;
    }

    const dx = nx - prev.x;
    const dy = ny - prev.y;
    prev.x = nx;
    prev.y = ny;

    if (Math.hypot(dx, dy) < 0.001) return;

    const impulseX = Math.max(-11, Math.min(11, dx * 220));
    const impulseY = Math.max(-11, Math.min(11, dy * 220));
    injectImpulseRef.current?.(nx, ny, impulseX, impulseY, false);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (useStaticFallback || webglUnavailable) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(rect.height, 1)));
    injectImpulseRef.current?.(nx, ny, 0, 0, true);
  };

  const handlePointerLeave = () => {
    lastPointerRef.current.active = false;
  };

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={alt}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerLeave}
      className="relative h-full w-full touch-pan-y select-none"
    >
      {useStaticFallback || webglUnavailable ? (
        <img
          src={src}
          alt={alt}
          width={1024}
          height={1024}
          className="h-full w-full object-contain drop-shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
        />
      ) : (
        <canvas ref={canvasRef} className="block h-full w-full" />
      )}
    </div>
  );
}
