import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// پورت‌های بک‌اند (در صورت نیاز با متغیر محیطی قابل تغییرند)
const API_TARGET = process.env.TASISAT_API ?? 'http://127.0.0.1:8010'
const WS_TARGET = process.env.TASISAT_WS ?? 'http://127.0.0.1:8080'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  build: {
    /*
     * هدفِ پیش‌فرضِ Vite مرورگرهای خیلی جدید است و خروجی را با نحوِ ES2022
     * می‌سازد — از جمله static initialization block که سافاری زیر ۱۶.۴ اصلاً
     * نمی‌تواند parse کند. نتیجه: روی آیفون‌های iOS ۱۵ و ۱۶.۰ تا ۱۶.۳ کل
     * باندل همان اول خطا می‌خورد، React بالا نمی‌آید و کاربر فقط متنِ
     * prerender‌شده را می‌بیند و همان‌جا می‌ماند.
     *
     * این هدف پایین‌تر باعث می‌شود esbuild آن نحوها را به معادل قدیمی‌تر
     * تبدیل کند. APIهای زمانِ اجرا (نه نحو) در index.html polyfill می‌شوند.
     */
    target: ['es2019', 'safari13', 'chrome87', 'firefox78', 'edge88'],
  },
  server: {
    port: 5175,
    strictPort: true,
    // اجازه‌ی دسترسی از طریق تونل HTTPS (برای تست نوتیف روی گوشی)
    allowedHosts: true,
    /*
     * همه‌چیز از یک آدرس سرو می‌شود:
     *   /api/*  → Laravel (شامل /api/broadcasting/auth)
     *   /app/*  → WebSocket سرور Reverb
     * این‌طوری روی گوشی هم با یک تونل HTTPS همه‌چیز کار می‌کند.
     */
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/app': { target: WS_TARGET, ws: true, changeOrigin: true },
    },
  },
})
