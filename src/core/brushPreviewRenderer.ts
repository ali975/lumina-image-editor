import { drawBrushStrokeToContext } from './brushRenderer2d';
import {
  CPU_GPU_NUMERIC_TOLERANCE,
  ShaderProgramCache,
  detectHybridRenderSupport,
  isWithinNumericTolerance,
} from './hybridRenderer';
import type { BrushStroke } from './types';

type BrushPreviewStroke = Omit<BrushStroke, 'id'> & { id?: string };

const BRUSH_PREVIEW_SHADER_KEY = 'lumina-brush-preview-v1';

const VERTEX_SHADER_SOURCE = `#version 300 es
precision mediump float;
in vec2 a_center;
in float a_size;
in float a_hardness;
in float a_alpha;
uniform vec2 u_resolution;
out float v_hardness;
out float v_alpha;
void main() {
  vec2 clip = (a_center / u_resolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = a_size;
  v_hardness = clamp(a_hardness / 100.0, 0.0, 1.0);
  v_alpha = a_alpha;
}`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision mediump float;
uniform vec3 u_color;
in float v_hardness;
in float v_alpha;
out vec4 outColor;
void main() {
  vec2 centered = gl_PointCoord * 2.0 - 1.0;
  float distanceToCenter = length(centered);
  if (distanceToCenter > 1.0) {
    discard;
  }

  float alpha = v_hardness >= 0.999
    ? 1.0
    : 1.0 - smoothstep(v_hardness, 1.0, distanceToCenter);
  float finalAlpha = alpha * v_alpha;
  outColor = vec4(u_color * finalAlpha, finalAlpha);
}`;

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const hexToRgb = (value: string) => {
  const normalized = value.replace('#', '');
  const sixChar = normalized.length === 3
    ? normalized.split('').map((part) => `${part}${part}`).join('')
    : normalized.padEnd(6, '0').slice(0, 6);
  return {
    r: Number.parseInt(sixChar.slice(0, 2), 16) / 255,
    g: Number.parseInt(sixChar.slice(2, 4), 16) / 255,
    b: Number.parseInt(sixChar.slice(4, 6), 16) / 255,
  };
};

const readAlphaSamplesFromContext = (context: CanvasRenderingContext2D, points: Array<{ x: number; y: number }>) =>
  points.map((point) => context.getImageData(point.x, point.y, 1, 1).data[3] / 255);

const readAlphaSamplesFromGpu = (context: WebGL2RenderingContext, width: number, height: number, points: Array<{ x: number; y: number }>) => {
  const pixels = new Uint8Array(width * height * 4);
  context.readPixels(0, 0, width, height, context.RGBA, context.UNSIGNED_BYTE, pixels);

  return points.map((point) => {
    const clampedX = Math.max(0, Math.min(width - 1, point.x));
    const clampedY = Math.max(0, Math.min(height - 1, point.y));
    const flippedY = height - clampedY - 1;
    const index = (flippedY * width + clampedX) * 4 + 3;
    return pixels[index] / 255;
  });
};

interface GpuPreviewRuntime {
  canvas: HTMLCanvasElement;
  context: WebGL2RenderingContext;
  program: WebGLProgram;
  cache: ShaderProgramCache;
  compileMs: number;
  centerBuffer: WebGLBuffer;
  sizeBuffer: WebGLBuffer;
  hardnessBuffer: WebGLBuffer;
  alphaBuffer: WebGLBuffer;
  centerLocation: number;
  sizeLocation: number;
  hardnessLocation: number;
  alphaLocation: number;
  resolutionLocation: WebGLUniformLocation;
  colorLocation: WebGLUniformLocation;
}

const initializeGpuPreviewRuntime = (): GpuPreviewRuntime | null => {
  const probe = detectHybridRenderSupport();
  if (probe.path !== 'gpu') {
    return null;
  }

  const canvas = createCanvas(1, 1);
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  });
  if (!context) {
    return null;
  }

  const cache = new ShaderProgramCache(context);
  const programEntry = cache.getProgram(BRUSH_PREVIEW_SHADER_KEY, VERTEX_SHADER_SOURCE, FRAGMENT_SHADER_SOURCE);
  const centerBuffer = context.createBuffer();
  const sizeBuffer = context.createBuffer();
  const hardnessBuffer = context.createBuffer();
  const alphaBuffer = context.createBuffer();
  const resolutionLocation = context.getUniformLocation(programEntry.program, 'u_resolution');
  const colorLocation = context.getUniformLocation(programEntry.program, 'u_color');
  const centerLocation = context.getAttribLocation(programEntry.program, 'a_center');
  const sizeLocation = context.getAttribLocation(programEntry.program, 'a_size');
  const hardnessLocation = context.getAttribLocation(programEntry.program, 'a_hardness');
  const alphaLocation = context.getAttribLocation(programEntry.program, 'a_alpha');

  if (
    !centerBuffer ||
    !sizeBuffer ||
    !hardnessBuffer ||
    !alphaBuffer ||
    !resolutionLocation ||
    !colorLocation ||
    centerLocation < 0 ||
    sizeLocation < 0 ||
    hardnessLocation < 0 ||
    alphaLocation < 0
  ) {
    return null;
  }

  return {
    canvas,
    context,
    program: programEntry.program,
    cache,
    compileMs: programEntry.compileMs,
    centerBuffer,
    sizeBuffer,
    hardnessBuffer,
    alphaBuffer,
    centerLocation,
    sizeLocation,
    hardnessLocation,
    alphaLocation,
    resolutionLocation,
    colorLocation,
  };
};

const validateGpuPreviewParity = (runtime: GpuPreviewRuntime) => {
  const testStroke: BrushPreviewStroke = {
    id: 'gpu-self-test',
    mode: 'paint',
    color: '#ffffff',
    size: 18,
    hardness: 36,
    opacity: 100,
    spacing: 12,
    smoothing: 0,
    points: [{ x: 16, y: 16, pressure: 1 }],
    dabs: [{ x: 16, y: 16, radius: 9, opacity: 1, hardness: 36, pressure: 1 }],
  };
  const samplePoints = [
    { x: 16, y: 16 },
    { x: 16, y: 9 },
    { x: 16, y: 4 },
  ];

  const cpuCanvas = createCanvas(32, 32);
  const cpuContext = cpuCanvas.getContext('2d');
  if (!cpuContext) {
    return false;
  }
  cpuContext.clearRect(0, 0, cpuCanvas.width, cpuCanvas.height);
  drawBrushStrokeToContext(cpuContext, testStroke, 'preview');
  const cpuSamples = readAlphaSamplesFromContext(cpuContext, samplePoints);

  runtime.canvas.width = 32;
  runtime.canvas.height = 32;
  renderStrokeToGpuCanvas(runtime, testStroke, 32, 32);
  const gpuSamples = readAlphaSamplesFromGpu(runtime.context, 32, 32, samplePoints);
  return isWithinNumericTolerance(cpuSamples, gpuSamples, CPU_GPU_NUMERIC_TOLERANCE);
};

const uploadFloatAttribute = (
  context: WebGL2RenderingContext,
  buffer: WebGLBuffer,
  location: number,
  data: Float32Array,
  size: number,
) => {
  context.bindBuffer(context.ARRAY_BUFFER, buffer);
  context.bufferData(context.ARRAY_BUFFER, data, context.STREAM_DRAW);
  context.enableVertexAttribArray(location);
  context.vertexAttribPointer(location, size, context.FLOAT, false, 0, 0);
};

const renderStrokeToGpuCanvas = (
  runtime: GpuPreviewRuntime,
  stroke: BrushPreviewStroke,
  width: number,
  height: number,
) => {
  const dabs = stroke.dabs ?? [];
  const { context } = runtime;

  if (runtime.canvas.width !== width || runtime.canvas.height !== height) {
    runtime.canvas.width = width;
    runtime.canvas.height = height;
  }

  context.viewport(0, 0, width, height);
  context.clearColor(0, 0, 0, 0);
  context.clear(context.COLOR_BUFFER_BIT);
  if (dabs.length === 0) {
    return;
  }

  const centers = new Float32Array(dabs.length * 2);
  const sizes = new Float32Array(dabs.length);
  const hardness = new Float32Array(dabs.length);
  const alpha = new Float32Array(dabs.length);

  dabs.forEach((dab, index) => {
    centers[index * 2] = dab.x;
    centers[index * 2 + 1] = dab.y;
    sizes[index] = Math.max(1, dab.radius * 2);
    hardness[index] = dab.hardness;
    alpha[index] = Math.max(0.01, Math.min(1, dab.opacity));
  });

  const rgb = hexToRgb(stroke.color);
  context.useProgram(runtime.program);
  context.uniform2f(runtime.resolutionLocation, width, height);
  context.uniform3f(runtime.colorLocation, rgb.r, rgb.g, rgb.b);
  context.enable(context.BLEND);
  context.blendFunc(context.ONE, context.ONE_MINUS_SRC_ALPHA);

  uploadFloatAttribute(context, runtime.centerBuffer, runtime.centerLocation, centers, 2);
  uploadFloatAttribute(context, runtime.sizeBuffer, runtime.sizeLocation, sizes, 1);
  uploadFloatAttribute(context, runtime.hardnessBuffer, runtime.hardnessLocation, hardness, 1);
  uploadFloatAttribute(context, runtime.alphaBuffer, runtime.alphaLocation, alpha, 1);

  context.drawArrays(context.POINTS, 0, dabs.length);
};

export interface BrushPreviewRenderer {
  path: 'cpu' | 'gpu';
  shaderCompileMs: number;
  render: (stroke: BrushPreviewStroke | null, width: number, height: number) => number;
}

export const createBrushPreviewRenderer = (outputCanvas: HTMLCanvasElement): BrushPreviewRenderer => {
  const outputContext = outputCanvas.getContext('2d');
  const gpuRuntime = initializeGpuPreviewRuntime();
  const hasValidGpuPath = Boolean(gpuRuntime && validateGpuPreviewParity(gpuRuntime));

  const clearOutput = (width: number, height: number) => {
    if (outputCanvas.width !== width || outputCanvas.height !== height) {
      outputCanvas.width = width;
      outputCanvas.height = height;
    }

    outputContext?.clearRect(0, 0, outputCanvas.width, outputCanvas.height);
  };

  if (!outputContext || !gpuRuntime || !hasValidGpuPath) {
    return {
      path: 'cpu',
      shaderCompileMs: 0,
      render: (stroke, width, height) => {
        const startedAt = performance.now();
        clearOutput(width, height);
        if (stroke && outputContext) {
          drawBrushStrokeToContext(outputContext, stroke, 'preview');
        }
        return performance.now() - startedAt;
      },
    };
  }

  return {
    path: 'gpu',
    shaderCompileMs: gpuRuntime.compileMs,
    render: (stroke, width, height) => {
      const startedAt = performance.now();
      clearOutput(width, height);
      if (!stroke || !outputContext) {
        return performance.now() - startedAt;
      }

      renderStrokeToGpuCanvas(gpuRuntime, stroke, width, height);
      outputContext.drawImage(gpuRuntime.canvas, 0, 0);
      return performance.now() - startedAt;
    },
  };
};
