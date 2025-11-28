import {heroui} from "@heroui/theme"

/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
    },
  },
  darkMode: "class",
  plugins: [heroui({
		themes: {
			"light": {
				"colors": {
				  "primary": {
					"50": "#f8e3ef",
					"100": "#edbbd7",
					"200": "#e394c0",
					"300": "#d86ca9",
					"400": "#ce4592",
					"500": "#c31d7b",
					"600": "#a11865",
					"700": "#7f1350",
					"800": "#5d0e3a",
					"900": "#3b0925",
					"foreground": "#fff",
					"DEFAULT": "#c31d7b"
				  },
				}
			},
			"dark": {
				"colors": {
				  "primary": {
					"50": "#3b0925",
					"100": "#5d0e3a",
					"200": "#7f1350",
					"300": "#a11865",
					"400": "#c31d7b",
					"500": "#ce4592",
					"600": "#d86ca9",
					"700": "#e394c0",
					"800": "#edbbd7",
					"900": "#f8e3ef",
					"foreground": "#fff",
					"DEFAULT": "#c31d7b"
				  },
				}
			}
		},
  }),],
}

module.exports = config;