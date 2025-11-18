module.exports = {
  content: [
    './public/**/*.html',
    './public/**/*.js',
    './index.html',
  ],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: '#1976d2', // blue
          light: '#eaf6fb',   // light blue
          dark: '#1565c0',    // dark blue
        },
        white: '#ffffff',
      },
    },
  },
  plugins: [],
};
