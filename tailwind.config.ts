import type { Config } from "tailwindcss"
import animate from "tailwindcss-animate"

const config: Config = {
  // En touch los hover:* se quedaban pegados tras tocar; solo aplican con puntero real.
  future: {
    hoverOnlyWhenSupported: true,
  },
  darkMode: ["selector", ':is([data-theme="dark"], [data-theme="dark-blue"])'],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    // Clases del tema shadcn de Clerk (equivale a @clerk/ui/themes/shadcn.css en Tailwind v4).
    "./node_modules/@clerk/ui/dist/themes/shadcn.js",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        
        // 🔹 ESTAS SON LAS DEFINICIONES DEL SIDEBAR QUE TE FALTABAN
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        
        // Sistema de marca Vercode (src/styles/tokens.css). Prefijo vc para no chocar con shadcn.
        vc: {
          surface: "var(--vc-surface)",
          "surface-raised": "var(--vc-surface-raised)",
          ink: "var(--vc-ink)",
          "ink-muted": "var(--vc-ink-muted)",
          brand: "var(--vc-brand)",
          "on-brand": "var(--vc-on-brand)",
          "brand-soft": "var(--vc-brand-soft)",
          accent: "var(--vc-accent)",
          "on-accent": "var(--vc-on-accent)",
          success: "var(--vc-success)",
          line: "var(--vc-line)",
          danger: "var(--vc-danger)",
          focus: "var(--vc-focus)",
        },
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
      },
      fontFamily: {
        "vc-sans": "var(--vc-font-sans)",
        "vc-mono": "var(--vc-font-mono)",
      },
      spacing: {
        "vc-2": "var(--vc-space-2)",
        "vc-4": "var(--vc-space-4)",
        "vc-6": "var(--vc-space-6)",
        "vc-12": "var(--vc-space-12)",
      },
      maxWidth: {
        "vc-page": "1120px",
      },
      borderRadius: {
        "vc-sm": "var(--vc-radius-sm)",
        "vc-md": "var(--vc-radius-md)",
        "vc-lg": "var(--vc-radius-lg)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [animate],
}

export default config
