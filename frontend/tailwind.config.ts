import type { Config } from "tailwindcss";

// Sistema visual do Portal Transparência Cultural.
// As cores vêm do próprio logo: carmim (fita), cobalto (T), ouro (barra) e papel.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        tinta: {
          50: "#F4F5F8", 100: "#E7E9F0", 200: "#D3D7E2", 300: "#B0B6C8", 400: "#8A92AB",
          500: "#646D8A", 600: "#48516E", 700: "#323A55", 800: "#1F2639", 900: "#141A2B", 950: "#0B0F1A",
        },
        papel: { 50: "#FCFAF7", 100: "#F7F3EC", 200: "#EFE8DB", 300: "#E3D9C6", 400: "#CFC1A6" },
        carmim: { 50: "#FDF1F3", 100: "#FADADF", 300: "#EE8494", 500: "#C8102E", 600: "#A30D26", 700: "#7F0A1E" },
        cobalto: { 50: "#EEF2FB", 100: "#D9E2F6", 300: "#8AA2DC", 500: "#1B3A8B", 600: "#152E6E", 700: "#102354" },
        ouro: { 50: "#FDF8E1", 100: "#FAEDB3", 300: "#F0CF4D", 500: "#E2B100", 600: "#B88F00", 700: "#8C6D00" },
      },
      fontFamily: {
        display: ['"Fraunces Variable"', "Georgia", "serif"],
        sans: ['"Inter Variable"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono Variable"', "ui-monospace", "monospace"],
        // Só na Missão Patrimônio: letreiros do jogo.
        hud: ['"Barlow Condensed"', '"Arial Narrow"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        cartao: "0 1px 0 rgba(20,26,43,.04), 0 8px 24px -12px rgba(20,26,43,.12)",
        elevado: "0 2px 0 rgba(20,26,43,.04), 0 24px 48px -20px rgba(20,26,43,.28)",
      },
      maxWidth: { pagina: "76rem" },
    },
  },
  plugins: [],
};

export default config;
