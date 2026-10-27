import localFont from "next/font/local"

export const display = localFont({
  variable: "--font-display",
  display: "swap",
  src: [
    { path: "./fonts/BricolageGrotesque-700.woff2", weight: "700" },
    { path: "./fonts/BricolageGrotesque-800.woff2", weight: "800" },
  ],
})

export const sans = localFont({
  variable: "--font-body",
  display: "swap",
  src: [
    { path: "./fonts/DMSans-400.woff2", weight: "400" },
    { path: "./fonts/DMSans-500.woff2", weight: "500" },
    { path: "./fonts/DMSans-700.woff2", weight: "700" },
  ],
})
