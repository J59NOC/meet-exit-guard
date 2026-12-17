type Theme = "dark" | "light";

interface Color {
  luminance: number;
  alpha: number;
}

const MaxChannel = 255;
const Midpoint = 0.5;
// Rec. 709 luma coefficients.
const RedWeight = 0.2126;
const GreenWeight = 0.7152;
const BlueWeight = 0.0722;

const canvas = new OffscreenCanvas(1, 1);
const context: OffscreenCanvasRenderingContext2D | null = canvas.getContext("2d", {
  willReadFrequently: true,
});

// Let the browser resolve every CSS color syntax (rgb, oklch, color-mix...) to sRGB bytes.
const parseColor = (value: string): Color => {
  if (!context) {
    // Reads as an unpainted background and dark text, which themeOf treats as light.
    return { luminance: 0, alpha: 0 };
  }
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data;
  return {
    luminance: (RedWeight * red + GreenWeight * green + BlueWeight * blue) / MaxChannel,
    alpha: alpha / MaxChannel,
  };
};

const themeWhen = (isDark: boolean): Theme => {
  if (isDark) {
    return "dark";
  }
  return "light";
};

/**
 * Meet's appearance setting can differ from the OS and from the always-dark call screen,
 * so judge the surface the buttons actually sit on instead of prefers-color-scheme.
 */
export const themeOf = (button: HTMLElement): Theme => {
  // Start above the button: its own background comes from this extension.
  for (let element = button.parentElement; element; element = element.parentElement) {
    const { luminance, alpha } = parseColor(getComputedStyle(element).backgroundColor);
    if (alpha > Midpoint) {
      return themeWhen(luminance < Midpoint);
    }
  }
  // Nothing is painted behind the button, so infer the surface from its text color.
  const { color } = getComputedStyle(button.parentElement ?? button);
  return themeWhen(parseColor(color).luminance > Midpoint);
};

export type { Theme };
