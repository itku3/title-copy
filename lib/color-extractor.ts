export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface ExtractedColors {
  hsl: HSL;
  rgb: RGB;
}

function rgbToHsl(r: number, g: number, b: number): HSL {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function getColorBucket(r: number, g: number, b: number): string {
  const rBucket = Math.floor(r / 32);
  const gBucket = Math.floor(g / 32);
  const bBucket = Math.floor(b / 32);
  return `${rBucket}-${gBucket}-${bBucket}`;
}

function isSaturatedEnough(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2 / 255;
  const s = max === min ? 0 : (max - min) / (l > 0.5 ? 510 - max - min : max + min);

  return s > 0.15 && l > 0.1 && l < 0.9;
}

function hslToRgb({ h, s, l }: HSL): RGB {
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return 255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return { r: channel(0), g: channel(8), b: channel(4) };
}

// WCAG 상대 휘도
function luminance({ r, g, b }: RGB): number {
  const linear = (value: number) => {
    const v = value / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrastRatio(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// 테마마다 강조색과 명암 차이가 가장 작은 바탕: 다크 --card, 라이트 --background.
// globals.css의 값을 바꾸면 함께 바꾼다 (tests/accent-contrast.test.mjs가 실제 토큰으로 확인)
const HARDEST_SURFACE: Record<"dark" | "light", HSL> = {
  dark: { h: 20, s: 6, l: 9 },
  light: { h: 48, s: 40, l: 96 },
};
const ACCENT_TINT = 0.1; // bg-accent/10
const MIN_CONTRAST = 4.5;

// 강조색을 옅게 깐 바탕 위에서도 강조색 글자가 읽히는지 확인한다.
// 이 조건을 만족하면 강조색 버튼 위의 글자(--accent-foreground)도 함께 읽힌다.
function isReadable(accent: HSL, surface: RGB): boolean {
  const color = hslToRgb(accent);
  const mix = (from: number, to: number) => from + (to - from) * ACCENT_TINT;
  return (
    contrastRatio(color, {
      r: mix(surface.r, color.r),
      g: mix(surface.g, color.g),
      b: mix(surface.b, color.b),
    }) >= MIN_CONTRAST
  );
}

// 앨범의 색조는 유지하고, 읽을 수 있을 때까지 명도만 옮긴다.
// 같은 HSL 명도라도 노랑은 파랑보다 훨씬 밝아 명도 범위만으로는 보장할 수 없다.
export function adjustColorForTheme(hsl: HSL, isDark: boolean): HSL {
  const surface = hslToRgb(HARDEST_SURFACE[isDark ? "dark" : "light"]);
  const step = isDark ? 1 : -1;
  const adjusted = {
    h: hsl.h,
    s: Math.min(hsl.s + 10, 80),
    l: isDark
      ? Math.max(55, Math.min(hsl.l + 15, 70))
      : Math.max(35, Math.min(hsl.l - 10, 50)),
  };

  while (adjusted.l > 0 && adjusted.l < 100 && !isReadable(adjusted, surface)) {
    adjusted.l += step;
  }

  return adjusted;
}

export async function extractColorsFromImage(
  imageUrl: string
): Promise<ExtractedColors | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          resolve(null);
          return;
        }

        const sampleSize = 50;
        canvas.width = sampleSize;
        canvas.height = sampleSize;

        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
        const imageData = ctx.getImageData(0, 0, sampleSize, sampleSize);
        const data = imageData.data;

        const colorBuckets: Map<string, { r: number; g: number; b: number; count: number }> = new Map();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          if (!isSaturatedEnough(r, g, b)) continue;

          const bucket = getColorBucket(r, g, b);
          const existing = colorBuckets.get(bucket);

          if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.count++;
          } else {
            colorBuckets.set(bucket, { r, g, b, count: 1 });
          }
        }

        if (colorBuckets.size === 0) {
          resolve(null);
          return;
        }

        let dominantBucket = { r: 0, g: 0, b: 0, count: 0 };
        colorBuckets.forEach((bucket) => {
          if (bucket.count > dominantBucket.count) {
            dominantBucket = bucket;
          }
        });

        const avgR = Math.round(dominantBucket.r / dominantBucket.count);
        const avgG = Math.round(dominantBucket.g / dominantBucket.count);
        const avgB = Math.round(dominantBucket.b / dominantBucket.count);

        const hsl = rgbToHsl(avgR, avgG, avgB);

        resolve({
          hsl,
          rgb: { r: avgR, g: avgG, b: avgB },
        });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      resolve(null);
    };

    img.src = imageUrl;
  });
}
