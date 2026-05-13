/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        // Restrained neutrals built from a single hue for visual coherence.
        ink: {
          50: "#f7f7f6",
          100: "#eeeeec",
          200: "#d9d9d4",
          300: "#b8b8b0",
          400: "#8c8c84",
          500: "#67675f",
          600: "#4d4d47",
          700: "#3a3a35",
          800: "#262624",
          900: "#161614",
        },
        // Single accent — used sparingly for stars/highlights only.
        accent: {
          50: "#fdf3f2",
          100: "#fbe4e1",
          500: "#c2342b",
          600: "#a72a23",
          700: "#86211b",
        },
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(22, 22, 20, 0.04), 0 1px 3px 0 rgba(22, 22, 20, 0.06)",
      },
      animation: {
        "fade-in": "fadeIn 200ms ease-out",
        shimmer: "shimmer 1.6s linear infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(2px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
      },
    },
  },
  plugins: [],
};
