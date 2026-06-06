/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        "bg-900": "var(--color-bg-900)",
        "surface-800": "var(--color-surface-800)",
        accent: "var(--color-accent)",
        "text-primary": "var(--color-text-primary)",
        "text-secondary": "var(--color-text-secondary)",
        border: "var(--color-border)",
        success: "var(--color-success)",
        warning: "var(--color-warning)",
        danger: "var(--color-danger)",
      },
      borderRadius: {
        card: "16px",
        button: "12px",
        chip: "8px",
      },
      transitionTimingFunction: {
        "avto-out": "cubic-bezier(.2,.9,.2,1)",
      },
      keyframes: {
        "odometer-glow": {
          "0%": { boxShadow: "0 0 0 rgba(255, 138, 0, 0)" },
          "45%": { boxShadow: "0 0 32px rgba(255, 138, 0, 0.32)" },
          "100%": { boxShadow: "0 0 0 rgba(255, 138, 0, 0)" },
        },
        "critical-pulse": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: ".72", transform: "scale(1.02)" },
        },
        ripple: {
          "0%": { transform: "scale(0)", opacity: ".35" },
          "100%": { transform: "scale(2.6)", opacity: "0" },
        },
      },
      animation: {
        "odometer-glow": "odometer-glow 300ms cubic-bezier(.2,.9,.2,1)",
        "critical-pulse": "critical-pulse 600ms cubic-bezier(.2,.9,.2,1) infinite",
        ripple: "ripple 250ms cubic-bezier(.2,.9,.2,1)",
      },
    },
  },
  plugins: [],
};
