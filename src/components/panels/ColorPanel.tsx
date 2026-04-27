import React, { useMemo, useRef, useState } from 'react';
import { normalizeHexColor, rgbToInputs, updateHexChannel } from '../../core/color';
import { useEditorStore } from '../../store/editorStore';
import { PanelContainer } from './PanelContainer';

const SWATCHES = ['#000000', '#ffffff', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899'];

type HsvColor = { h: number; s: number; v: number };

const rgbToHsv = (hex: string): HsvColor => {
  const { r, g, b } = rgbToInputs(hex);
  const nr = r / 255;
  const ng = g / 255;
  const nb = b / 255;
  const max = Math.max(nr, ng, nb);
  const min = Math.min(nr, ng, nb);
  const delta = max - min;

  let hue = 0;
  if (delta !== 0) {
    if (max === nr) {
      hue = ((ng - nb) / delta) % 6;
    } else if (max === ng) {
      hue = (nb - nr) / delta + 2;
    } else {
      hue = (nr - ng) / delta + 4;
    }
  }

  return {
    h: ((hue * 60) + 360) % 360,
    s: max === 0 ? 0 : delta / max,
    v: max,
  };
};

const hsvToHex = ({ h, s, v }: HsvColor) => {
  const chroma = v * s;
  const sector = h / 60;
  const x = chroma * (1 - Math.abs((sector % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;

  if (sector >= 0 && sector < 1) {
    r = chroma;
    g = x;
  } else if (sector < 2) {
    r = x;
    g = chroma;
  } else if (sector < 3) {
    g = chroma;
    b = x;
  } else if (sector < 4) {
    g = x;
    b = chroma;
  } else if (sector < 5) {
    r = x;
    b = chroma;
  } else {
    r = chroma;
    b = x;
  }

  const match = v - chroma;
  const toChannel = (value: number) => Math.round((value + match) * 255);
  return normalizeHexColor(
    `#${[toChannel(r), toChannel(g), toChannel(b)].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`,
  );
};

export const ColorPanel: React.FC = () => {
  const { primaryColor, secondaryColor, setPrimaryColor, setSecondaryColor } = useEditorStore();
  const [target, setTarget] = useState<'primary' | 'secondary'>('primary');
  const activeColor = target === 'primary' ? primaryColor : secondaryColor;
  const rgb = useMemo(() => rgbToInputs(activeColor), [activeColor]);
  const hsv = useMemo(() => rgbToHsv(activeColor), [activeColor]);
  const hueTrackRef = useRef<HTMLDivElement>(null);
  const svAreaRef = useRef<HTMLDivElement>(null);

  const setActiveColor = (value: string) => {
    const normalized = normalizeHexColor(value, activeColor);
    if (target === 'primary') {
      setPrimaryColor(normalized);
      return;
    }

    setSecondaryColor(normalized);
  };

  const updateFromHue = (clientX: number) => {
    const rect = hueTrackRef.current?.getBoundingClientRect();
    if (!rect) {
      return;
    }

    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setActiveColor(hsvToHex({ ...hsv, h: ratio * 360 }));
  };

  const updateFromSaturationValue = (clientX: number, clientY: number) => {
    const rect = svAreaRef.current?.getBoundingClientRect();
    if (!rect) {
      return;
    }

    const saturation = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const value = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    setActiveColor(hsvToHex({ ...hsv, s: saturation, v: value }));
  };

  return (
    <PanelContainer panelId="color" height="h-auto">
      <div className="p-3 flex flex-col space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="relative h-12 w-14 shrink-0">
            <button
              type="button"
              onClick={() => setTarget('secondary')}
              className={`absolute bottom-0 right-0 h-8 w-8 rounded border-2 shadow-sm ${target === 'secondary' ? 'border-ui-200' : 'border-ui-700'}`}
              style={{ backgroundColor: secondaryColor }}
              title="Background Color"
            />
            <button
              type="button"
              onClick={() => setTarget('primary')}
              className={`absolute left-0 top-0 h-9 w-9 rounded border-2 shadow ${target === 'primary' ? 'border-ui-200' : 'border-ui-700'}`}
              style={{ backgroundColor: primaryColor }}
              title="Foreground Color"
            />
          </div>

          <div className="flex-1">
            <div className="text-[10px] tracking-[0.18em] text-gray-400">
              {target === 'primary' ? 'FOREGROUND' : 'BACKGROUND'}
            </div>
            <div className="mt-1 text-xs text-gray-300">{activeColor.toUpperCase()}</div>
          </div>

          <button
            type="button"
            onClick={() => {
              setPrimaryColor(secondaryColor);
              setSecondaryColor(primaryColor);
            }}
            className="rounded border border-ui-700 px-2 py-1 text-[10px] tracking-[0.16em] text-gray-300 hover:bg-ui-800"
          >
            SWAP
          </button>
        </div>

        <div
          ref={svAreaRef}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            updateFromSaturationValue(event.clientX, event.clientY);
          }}
          onPointerMove={(event) => {
            if ((event.buttons & 1) !== 1) {
              return;
            }
            updateFromSaturationValue(event.clientX, event.clientY);
          }}
          className="relative h-32 rounded border border-ui-700 cursor-crosshair overflow-hidden"
          style={{
            backgroundColor: hsvToHex({ h: hsv.h, s: 1, v: 1 }),
            backgroundImage:
              'linear-gradient(to top, black, transparent), linear-gradient(to right, white, transparent)',
          }}
        >
          <div
            className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white shadow-[0_0_0_1px_rgba(15,23,42,0.75)]"
            style={{
              left: `${hsv.s * 100}%`,
              top: `${(1 - hsv.v) * 100}%`,
            }}
          />
        </div>

        <div
          ref={hueTrackRef}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            updateFromHue(event.clientX);
          }}
          onPointerMove={(event) => {
            if ((event.buttons & 1) !== 1) {
              return;
            }
            updateFromHue(event.clientX);
          }}
          className="relative h-4 rounded border border-ui-700 cursor-ew-resize"
          style={{
            background:
              'linear-gradient(90deg, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
          }}
        >
          <div
            className="absolute top-0 h-full w-1 -translate-x-1/2 rounded bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.85)]"
            style={{ left: `${(hsv.h / 360) * 100}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 w-3">R</span>
            <input
              type="number"
              min="0"
              max="255"
              value={rgb.r}
              onChange={(event) => setActiveColor(updateHexChannel(activeColor, 'r', Number(event.target.value)))}
              className="bg-ui-800 border border-ui-700 rounded px-2 py-1 text-xs w-full outline-none text-right"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 w-3">G</span>
            <input
              type="number"
              min="0"
              max="255"
              value={rgb.g}
              onChange={(event) => setActiveColor(updateHexChannel(activeColor, 'g', Number(event.target.value)))}
              className="bg-ui-800 border border-ui-700 rounded px-2 py-1 text-xs w-full outline-none text-right"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 w-3">B</span>
            <input
              type="number"
              min="0"
              max="255"
              value={rgb.b}
              onChange={(event) => setActiveColor(updateHexChannel(activeColor, 'b', Number(event.target.value)))}
              className="bg-ui-800 border border-ui-700 rounded px-2 py-1 text-xs w-full outline-none text-right"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 w-3">#</span>
            <input
              type="text"
              value={activeColor}
              onChange={(event) => setActiveColor(event.target.value)}
              className="bg-ui-800 border border-ui-700 rounded px-2 py-1 text-xs w-full outline-none uppercase"
            />
          </label>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setActiveColor(swatch)}
              className="h-7 rounded border border-ui-700 shadow-sm"
              style={{ backgroundColor: swatch }}
              title={swatch}
            />
          ))}
        </div>
      </div>
    </PanelContainer>
  );
};
