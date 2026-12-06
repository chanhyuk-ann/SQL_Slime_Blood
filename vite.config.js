import { defineConfig } from 'vite';

// base './' : 상대 경로로 빌드해서 GitHub Pages 프로젝트 주소(/SQL_Slime_Blood/)나 어느 하위 경로에서도 동작
export default defineConfig({
  base: './',
  build: { outDir: 'dist', target: 'es2020', chunkSizeWarningLimit: 1200 },
});
