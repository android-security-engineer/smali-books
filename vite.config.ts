import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

/**
 * GitHub Pages 是纯静态托管，没有 SPA 回退。
 * 用户直接访问 /smali-books/controlflow 或在子页面刷新时会 404。
 * 这个插件在构建时把 index.html 复制成每个已知路由的 index.html，
 * 让深链接和刷新都能落到同一个 SPA 入口。
 */
function spaFallback(routes: string[]): Plugin {
  return {
    name: 'spa-fallback',
    apply: 'build',
    closeBundle() {
      const dist = path.resolve(__dirname, 'dist')
      const index = path.join(dist, 'index.html')
      if (!fs.existsSync(index)) return
      const html = fs.readFileSync(index, 'utf-8')
      for (const route of routes) {
        const dir = path.join(dist, route)
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(path.join(dir, 'index.html'), html)
      }
    },
  }
}

const SPA_ROUTES = [
  'intro',
  'glossary',
  'mistakes',
  'syntax',
  'register',
  'reading',
  'invoke',
  'field',
  'controlflow',
  'compare',
  'playground',
  'instruction',
  'cheatsheet',
]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), spaFallback(SPA_ROUTES)],
  base: '/smali-books/',
})
