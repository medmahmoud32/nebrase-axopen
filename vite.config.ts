import { defineConfig } from 'vite';

// GitHub Pages sert le site sous /<nom-du-repo>/
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/nebrase-axopen/' : '/',
});
