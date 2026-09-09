/** @type {import('tailwindcss').Config} */
// Tailwind v4 : la configuration vit surtout dans `src/index.css` (`@theme
// inline`). Ce fichier ne garde que ce que le scan de contenu exige.
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
};
