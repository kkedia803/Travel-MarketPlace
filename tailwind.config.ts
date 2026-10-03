import type { Config } from "tailwindcss"

const token = (name: string) => `var(--${name})`

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    screens: { sm: "720px", lg: "1100px" },
    extend: {
      colors: {
        ink: token("ink"), muted: token("muted"), line: token("line"), soft: token("surface-soft"),
        brand: token("red"), sun: token("sun"), leaf: token("leaf"), info: token("blue"), danger: token("danger"),
      },
      fontFamily: { display: ["var(--font-display)"], sans: ["var(--font-body)"] },
      borderRadius: { sm: token("radius-sm"), md: token("radius-md"), lg: token("radius-lg"), xl: token("radius-xl") },
      boxShadow: { card: token("shadow-card"), raised: token("shadow-raised"), float: token("shadow-float") },
    },
  },
}

export default config
