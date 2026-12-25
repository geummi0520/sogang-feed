import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 개발: /api 요청을 Express(3000)로 프록시. 빌드 결과(dist)는 Express가 같은 출처로 제공한다.
// changeOrigin: false — Host(localhost:5173)를 그대로 넘겨야 서버의 같은 출처 검사(POST)가 통과한다.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: false } },
  },
});
