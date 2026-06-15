import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";

function menuEditorPlugin() {
  return {
    name: 'menu-editor-api',
    configureServer(server: any) {
      server.middlewares.use((req: any, res: any, next: any) => {
        if (req.url === '/api/save-menu' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: string) => { body += chunk; });
          req.on('end', () => {
            try {
              const { menuItems, dishImages, categories } = JSON.parse(body);
              
              // 1. Write menuItems.ts
              if (menuItems) {
                const filePath = path.resolve(__dirname, 'src/data/menuItems.ts');
                const content = `import type { Lang } from './translations';\n\nexport interface MenuItem {\n  id: string;\n  name: Record<Lang, string>;\n  description?: Record<Lang, string>;\n  price: number;\n  category: string;\n}\n\nexport const menuItems: MenuItem[] = ${JSON.stringify(menuItems, null, 2)};\n`;
                fs.writeFileSync(filePath, content, 'utf8');
              }
              
              // 2. Write dishImages.ts
              if (dishImages) {
                const filePath = path.resolve(__dirname, 'src/data/dishImages.ts');
                const content = `// Auto-generated dish image map. Files live in /public/menu-images/\nexport const dishImages: Record<string, string> = ${JSON.stringify(dishImages, null, 2)};\n`;
                fs.writeFileSync(filePath, content, 'utf8');
              }

              // 3. Write translations.ts (categories)
              if (categories) {
                const filePath = path.resolve(__dirname, 'src/data/translations.ts');
                let currentContent = fs.readFileSync(filePath, 'utf8');
                const uiMatch = currentContent.match(/export\s+const\s+ui:\s+Record<[\s\S]+?\}\s*;/);
                let uiPart = '';
                if (uiMatch) {
                  uiPart = uiMatch[0];
                } else {
                  uiPart = `export const ui: Record<string, Record<Lang, string>> = {\n  workingHours: { ru: 'Ежедневно 09:00–02:00', kz: 'Күнделікті 09:00–02:00', en: 'Daily 09:00–02:00' },\n  address: { ru: 'Алматы, Ғажайып 5/5', kz: 'Алматы, Ғажайып 5/5', en: 'Almaty, Gazhayip 5/5' },\n  address2: { ru: 'Филиал 2 — ТЦ', kz: 'Филиал 2 — СО', en: 'Branch 2 — Mall' },\n  cart: { ru: 'Корзина', kz: 'Себет', en: 'Cart' },\n  total: { ru: 'Итого', kz: 'Барлығы', en: 'Total' },\n  sendWhatsApp: { ru: 'Отправить в WhatsApp', kz: 'WhatsApp-қа жіберу', en: 'Send via WhatsApp' },\n  emptyCart: { ru: 'Корзина пуста', kz: 'Себет бос', en: 'Cart is empty' },\n  currency: { ru: '₸', kz: '₸', en: '₸' },\n  addToCart: { ru: 'Добавить', kz: 'Қосу', en: 'Add' },\n  orderMessage: { ru: 'Здравствуйте! Хочу сделать заказ:', kz: 'Сәлеметсіз бе! Тапсырыс бергім келеді:', en: 'Hello! I would like to order:' },\n  persons: { ru: 'персон', kz: 'адам', en: 'persons' },\n  breakfast: { ru: 'Подача 09:00–12:00', kz: 'Берілуі 09:00–12:00', en: 'Served 09:00–12:00' },\n  scanMenu: { ru: 'Отсканируйте QR-код для просмотра меню', kz: 'Мәзірді көру үшін QR-кодты сканерлеңіз', en: 'Scan QR code to view menu' },\n  clear: { ru: 'Очистить', kz: 'Тазалау', en: 'Clear' },\n};`;
                }
                const content = `export type Lang = 'ru' | 'kz' | 'en';\n\n${uiPart}\n\nexport const categories: Record<string, Record<Lang, string>> = ${JSON.stringify(categories, null, 2)};\n`;
                fs.writeFileSync(filePath, content, 'utf8');
              }
              
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: true }));
            } catch (err: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
        } else if (req.url === '/api/upload-image' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: string) => { body += chunk; });
          req.on('end', () => {
            try {
              const { filename, base64 } = JSON.parse(body);
              if (!filename || !base64) {
                throw new Error('Missing filename or base64 data');
              }
              const buffer = Buffer.from(base64, 'base64');
              const dirPath = path.resolve(__dirname, 'public/menu-images');
              if (!fs.existsSync(dirPath)) {
                fs.mkdirSync(dirPath, { recursive: true });
              }
              const filePath = path.resolve(dirPath, filename);
              fs.writeFileSync(filePath, buffer);
              
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: true, url: `/menu-images/${filename}` }));
            } catch (err: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: false, error: err.message }));
            }
          });
        } else {
          next();
        }
      });
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), menuEditorPlugin(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
}));
