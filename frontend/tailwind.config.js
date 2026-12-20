/** @type {import('tailwindcss').Config} */

// Glass theme with a dark and a light mode: frosted see-through panels,
// bright cyan as the brand colour and hot pink as the accent.
// Neutral steps are semantic: low numbers = faint glass tint, high numbers = strongest text.
// Legacy color names (blue, teal, sky, primary, gold) route to cyan; coral/volt route to pink.

// Every colour reads from a CSS variable defined per theme in src/index.css,
// so the same classes render the dark glass look or the light glass look.
const scale = (name, steps) =>
  Object.fromEntries(steps.map((step) => [step, `rgb(var(--${name}-${step}) / <alpha-value>)`]));
// Low steps are translucent tints that already carry their own alpha.
const tint = (name, steps) => Object.fromEntries(steps.map((step) => [step, `var(--${name}-${step})`]));

const signal = { ...tint("signal", [50, 100, 200]), ...scale("signal", [300, 400, 500, 600, 700, 800, 900]) };
const pink = { ...tint("pink", [50, 100, 200]), ...scale("pink", [300, 400, 500, 600, 700]) };
const ink = scale("ink", [600, 700, 800, 900, 950]);
const slate = { ...tint("slate", [50, 100, 200, 300]), ...scale("slate", [400, 500, 600, 700, 800, 900, 950]) };
const emerald = { ...tint("emerald", [50, 100, 200]), ...scale("emerald", [400, 500, 600, 700]) };
const red = { ...tint("red", [50, 100, 200]), ...scale("red", [400, 500, 600, 700]) };
const amber = { ...tint("amber", [50, 100, 200]), ...scale("amber", [500, 600, 700]) };

export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink,
        midnight: "rgb(var(--canvas) / <alpha-value>)",
        navy: ink,
        signal,
        cyan: signal,
        pink,
        volt: pink,
        coral: pink,
        slate,
        gray: slate,
        blue: signal,
        primary: signal,
        teal: signal,
        sky: signal,
        gold: signal,
        emerald,
        red,
        amber,
      },
      fontFamily: {
        sans: ["var(--font-geist)", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["var(--font-geist)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.45", transform: "scale(0.8)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
        float: "float 6s ease-in-out infinite",
        "pulse-dot": "pulse-dot 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
