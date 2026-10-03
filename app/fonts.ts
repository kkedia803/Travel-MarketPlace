import localFont from "next/font/local"

export const display = localFont({
  variable: "--font-display",
  display: "swap",
  src: [
    { path: "./fonts/BricolageGrotesque-500.ttf", weight: "500" },
    { path: "./fonts/BricolageGrotesque-700.ttf", weight: "700" },
    { path: "./fonts/BricolageGrotesque-800.ttf", weight: "800" },
  ],
})

export const sans = localFont({
  variable: "--font-body",
  display: "swap",
  src: [
    { path: "./fonts/DMSans-400.ttf", weight: "400" },
    { path: "./fonts/DMSans-500.ttf", weight: "500" },
    { path: "./fonts/DMSans-700.ttf", weight: "700" },
  ],
})
