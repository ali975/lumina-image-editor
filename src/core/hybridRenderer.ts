export type HybridRenderPath = 'cpu' | 'gpu';

export interface GpuAdapterInfo {
  vendor: string | null;
  renderer: string | null;
}

export interface HybridRenderCapabilities {
  path: HybridRenderPath;
  gpuAvailable: boolean;
  reason: string;
  adapter: GpuAdapterInfo;
}

export interface NumericTolerancePolicy {
  maxMeanAlphaDelta: number;
  maxMaxAlphaDelta: number;
}

export const HYBRID_RENDER_SURFACE_POLICY = {
  documentComposite: {
    preferredPath: 'cpu',
    fallbackPath: 'cpu',
    rationale: 'Canvas2D compositing remains the truth surface for document commits.',
  },
  brushPreview: {
    preferredPath: 'gpu',
    fallbackPath: 'cpu',
    rationale: 'Live brush preview can use GPU point sprites with CPU stamp fallback.',
  },
  brushCommit: {
    preferredPath: 'cpu',
    fallbackPath: 'cpu',
    rationale: 'Committed stroke history stays deterministic on the CPU raster path.',
  },
} as const;

export const GPU_RENDERER_BLACKLIST = [
  { match: 'swiftshader', reason: 'software rasterizer' },
  { match: 'llvmpipe', reason: 'software rasterizer' },
  { match: 'softpipe', reason: 'software rasterizer' },
  { match: 'microsoft basic render', reason: 'known low-tier adapter fallback' },
  { match: 'gdi generic', reason: 'legacy software path' },
  { match: 'basic render driver', reason: 'known low-tier adapter fallback' },
] as const;

export const CPU_GPU_NUMERIC_TOLERANCE: NumericTolerancePolicy = {
  maxMeanAlphaDelta: 0.055,
  maxMaxAlphaDelta: 0.12,
};

const normalizeInfoValue = (value: string | null | undefined) => (value ?? '').trim().toLowerCase();

export const shouldBlacklistGpuAdapter = (adapter: GpuAdapterInfo) => {
  const vendor = normalizeInfoValue(adapter.vendor);
  const renderer = normalizeInfoValue(adapter.renderer);
  const combined = `${vendor} ${renderer}`.trim();
  const match = GPU_RENDERER_BLACKLIST.find((entry) => combined.includes(entry.match));

  return match
    ? {
        blocked: true,
        reason: match.reason,
      }
    : {
        blocked: false,
        reason: null,
      };
};

export const isWithinNumericTolerance = (
  reference: number[],
  candidate: number[],
  tolerance: NumericTolerancePolicy = CPU_GPU_NUMERIC_TOLERANCE,
) => {
  if (reference.length !== candidate.length || reference.length === 0) {
    return false;
  }

  let totalDelta = 0;
  let maxDelta = 0;
  for (let index = 0; index < reference.length; index += 1) {
    const delta = Math.abs(reference[index] - candidate[index]);
    totalDelta += delta;
    if (delta > maxDelta) {
      maxDelta = delta;
    }
  }

  return totalDelta / reference.length <= tolerance.maxMeanAlphaDelta && maxDelta <= tolerance.maxMaxAlphaDelta;
};

export const detectHybridRenderSupportFromAdapter = (
  adapter: GpuAdapterInfo,
  options: { webgl2Available?: boolean } = {},
): HybridRenderCapabilities => {
  if (!options.webgl2Available) {
    return {
      path: 'cpu',
      gpuAvailable: false,
      reason: 'webgl2 unavailable',
      adapter,
    };
  }

  const blacklistResult = shouldBlacklistGpuAdapter(adapter);
  if (blacklistResult.blocked) {
    return {
      path: 'cpu',
      gpuAvailable: false,
      reason: blacklistResult.reason ?? 'adapter blacklisted',
      adapter,
    };
  }

  return {
    path: 'gpu',
    gpuAvailable: true,
    reason: 'webgl2 available',
    adapter,
  };
};

export const readWebGlAdapterInfo = (context: WebGL2RenderingContext): GpuAdapterInfo => {
  const debugInfo = context.getExtension('WEBGL_debug_renderer_info');
  if (debugInfo) {
    return {
      vendor: context.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) as string | null,
      renderer: context.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) as string | null,
    };
  }

  return {
    vendor: context.getParameter(context.VENDOR) as string | null,
    renderer: context.getParameter(context.RENDERER) as string | null,
  };
};

export const detectHybridRenderSupport = (): HybridRenderCapabilities => {
  if (typeof window === 'undefined' || !window.document) {
    return {
      path: 'cpu',
      gpuAvailable: false,
      reason: 'window unavailable',
      adapter: {
        vendor: null,
        renderer: null,
      },
    };
  }

  const probeCanvas = window.document.createElement('canvas');
  const context = probeCanvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  });

  if (!context) {
    return detectHybridRenderSupportFromAdapter(
      {
        vendor: null,
        renderer: null,
      },
      { webgl2Available: false },
    );
  }

  const adapter = readWebGlAdapterInfo(context);
  return detectHybridRenderSupportFromAdapter(adapter, { webgl2Available: true });
};

const compileShader = (
  context: WebGL2RenderingContext,
  type: number,
  source: string,
) => {
  const shader = context.createShader(type);
  if (!shader) {
    throw new Error('Shader allocation failed');
  }

  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    const info = context.getShaderInfoLog(shader) ?? 'unknown shader error';
    context.deleteShader(shader);
    throw new Error(info);
  }

  return shader;
};

export class ShaderProgramCache {
  private readonly cache = new Map<string, { program: WebGLProgram; compileMs: number }>();
  private readonly context: WebGL2RenderingContext;

  constructor(context: WebGL2RenderingContext) {
    this.context = context;
  }

  getProgram(key: string, vertexSource: string, fragmentSource: string) {
    const cached = this.cache.get(key);
    if (cached) {
      return cached;
    }

    const startedAt = performance.now();
    const vertexShader = compileShader(this.context, this.context.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(this.context, this.context.FRAGMENT_SHADER, fragmentSource);
    const program = this.context.createProgram();
    if (!program) {
      this.context.deleteShader(vertexShader);
      this.context.deleteShader(fragmentShader);
      throw new Error('Program allocation failed');
    }

    this.context.attachShader(program, vertexShader);
    this.context.attachShader(program, fragmentShader);
    this.context.linkProgram(program);
    this.context.deleteShader(vertexShader);
    this.context.deleteShader(fragmentShader);

    if (!this.context.getProgramParameter(program, this.context.LINK_STATUS)) {
      const info = this.context.getProgramInfoLog(program) ?? 'unknown link error';
      this.context.deleteProgram(program);
      throw new Error(info);
    }

    const entry = {
      program,
      compileMs: performance.now() - startedAt,
    };
    this.cache.set(key, entry);
    return entry;
  }
}
