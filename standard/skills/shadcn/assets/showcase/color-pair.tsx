import * as React from "react";

import { cn } from "@/lib/utils";

/** Opaque sRGB channels sampled from one canvas pixel, each in the range 0–255. */
type Rgb = readonly [number, number, number];

/** The last successful measurement of the rendered token pair. */
interface Measurement {
  /** WCAG relative-luminance ratio before display rounding. */
  ratio: number;
  /** Resolved background in hexadecimal sRGB, after backdrop composition. */
  background: string;
}

/** Token names and layout for one contrast specimen. */
interface Props {
  /** Visible role name, such as "Primary action". */
  name: string;
  /** Background custom-property name without the leading `--`. */
  background: string;
  /** Foreground custom-property name without the leading `--`. */
  foreground: string;
  /** Optional layout classes applied to the specimen wrapper. */
  className?: string;
}

/**
 * Samples a CSS color as sRGB, compositing it over one solid backdrop.
 * White is the fallback browser canvas. The caller must reject gradients,
 * background images, filters and ancestor opacity before using this sample.
 */
function toRgb(color: string, backdrop = "#fff"): Rgb | null {
  if (!CSS.supports("color", color) || !CSS.supports("color", backdrop)) {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", {
    willReadFrequently: true,
    colorSpace: "srgb",
  });
  if (!context) return null;

  context.fillStyle = "#fff";
  context.fillRect(0, 0, 1, 1);
  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1, 1);
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const pixel = context.getImageData(0, 0, 1, 1).data;
  // One RGBA pixel always supplies these three color channels.
  return [pixel[0]!, pixel[1]!, pixel[2]!];
}

/** Serializes the sampled opaque channels for the next compositing step. */
function toHex(rgb: Rgb) {
  return `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

/** Compose solid ancestor backgrounds in paint order, rejecting complex surfaces. */
function surface(element: Element): Rgb | null {
  const colors: string[] = [];
  for (
    let current: Element | null = element;
    current;
    current = current.parentElement
  ) {
    const style = getComputedStyle(current);
    if (
      style.backgroundImage !== "none" || style.opacity !== "1" ||
      style.filter !== "none" || style.mixBlendMode !== "normal" ||
      style.backdropFilter !== "none"
    ) {
      return null;
    }
    colors.push(style.backgroundColor);
  }

  let sample: Rgb = [255, 255, 255];
  for (const color of colors.reverse()) {
    const next = toRgb(color, toHex(sample));
    if (!next) return null;
    sample = next;
  }
  return sample;
}

/** Converts sRGB channels to WCAG relative luminance, from zero to one. */
function luminance(rgb: Rgb) {
  const channels = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

/** Compares two opaque sRGB samples without rounding the threshold decision. */
function contrast(foreground: Rgb, background: Rgb) {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/** Describes text contrast only; it does not establish whole-component access. */
function rating(ratio: number) {
  if (ratio >= 7) return "AAA text";
  if (ratio >= 4.5) return "AA text";
  if (ratio >= 3) return "AA large text only";
  return "Below AA text";
}

/**
 * Previews a semantic token pair and its measured text contrast.
 * The effect composes solid ancestor backgrounds and observes their theme
 * attributes, viewport changes and supported color preferences. Complex
 * surfaces report an unavailable measurement. The effect owns every observer
 * and listener and releases them when the specimen unmounts.
 */
export function ColorPair({ name, background, foreground, className }: Props) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [info, setInfo] = React.useState<Measurement | null>(null);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;

    /** Resolves current computed tokens after the theme or props change. */
    const measure = () => {
      const style = getComputedStyle(element);
      const backdrop = surface(element);
      const text = backdrop ? toRgb(style.color, toHex(backdrop)) : null;
      setInfo(
        backdrop && text
          ? { ratio: contrast(text, backdrop), background: toHex(backdrop) }
          : null,
      );
    };
    measure();
    const observer = new MutationObserver(measure);
    // Theme selectors may use class, style or project-specific data attributes.
    const options = { attributes: true };
    for (
      let current: Element | null = element;
      current;
      current = current.parentElement
    ) {
      observer.observe(current, options);
    }
    const preferences = [
      matchMedia("(prefers-color-scheme: dark)"),
      matchMedia("(forced-colors: active)"),
      matchMedia("(prefers-contrast: more)"),
      matchMedia("(prefers-reduced-transparency: reduce)"),
    ];
    for (const preference of preferences) {
      preference.addEventListener("change", measure);
    }
    globalThis.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      globalThis.removeEventListener("resize", measure);
      for (const preference of preferences) {
        preference.removeEventListener("change", measure);
      }
    };
  }, [background, foreground, className]);

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border",
        className,
      )}
    >
      <div
        ref={ref}
        style={{
          backgroundColor: `var(--${background})`,
          color: `var(--${foreground})`,
        }}
        className="flex h-24 items-end justify-between p-4"
      >
        <span className="text-2xl font-medium">Aa</span>
        {info && (
          <span className="rounded-full border border-current/20 px-2 py-0.5 font-mono text-xs">
            {info.ratio.toFixed(2)}:1 {rating(info.ratio)}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-0.5 bg-background p-3">
        <span className="text-sm font-medium">{name}</span>
        <span className="font-mono text-xs text-muted-foreground">
          --{background} / --{foreground}
        </span>
        <span className="font-mono text-xs text-muted-foreground">
          {info ? info.background : "Contrast unavailable for this surface."}
        </span>
      </div>
    </div>
  );
}
