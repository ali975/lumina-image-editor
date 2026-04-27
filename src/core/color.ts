export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const clampChannel = (value: number) => Math.max(0, Math.min(255, Math.round(value)));

export const normalizeHexColor = (value: string, fallback = '#000000') => {
  const trimmed = value.trim();
  const raw = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;

  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    const expanded = raw
      .split('')
      .map((char) => `${char}${char}`)
      .join('')
      .toLowerCase();
    return `#${expanded}`;
  }

  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw.toLowerCase()}`;
  }

  return fallback;
};

export const hexToRgb = (value: string): RgbColor => {
  const normalized = normalizeHexColor(value);
  return {
    r: Number.parseInt(normalized.slice(1, 3), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    b: Number.parseInt(normalized.slice(5, 7), 16),
  };
};

export const rgbToHex = ({ r, g, b }: RgbColor) =>
  `#${[clampChannel(r), clampChannel(g), clampChannel(b)]
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;

export const rgbToInputs = (value: string) => hexToRgb(normalizeHexColor(value));

export const updateHexChannel = (value: string, key: keyof RgbColor, channelValue: number) => {
  const rgb = hexToRgb(value);
  rgb[key] = clampChannel(channelValue);
  return rgbToHex(rgb);
};
