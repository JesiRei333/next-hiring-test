/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        morena: {
          guinda: "#7A0019",
          oro: "#C9A227",
          claro: "#F7F3EA",
        },
      },
    },
  },
  plugins: [],
};
