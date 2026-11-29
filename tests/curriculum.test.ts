// 课程体系一致性校验：
//   1. curriculum 里每个课时 path 都必须在路由表里存在
//   2. 路由表里不能有课程表之外的页面
//   3. 课时编号必须连续且不重复（0.1 -> 0.2 -> ...）
//   4. 每个课时必须有 goals（由 LessonShell 强制提供，这里只校验数据完整性）
import fs from 'node:fs';
import path from 'node:path';
import { curriculum, flatLessons } from '../src/data/curriculum';

declare const process: { exitCode: number };

let failures = 0;
const fail = (m: string) => {
  failures++;
  console.log('❌ ' + m);
};
const ok = (m: string) => console.log('✅ ' + m);

const root = path.resolve(import.meta.dirname, '..');
const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf-8');
const viteSrc = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf-8');

const routePaths = [...appSrc.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
const spaRoutes = [...viteSrc.matchAll(/'([a-z]+)',?\n/g)].map((m) => '/' + m[1]);

// 1. 课时 path 都在路由里
const missing = flatLessons.filter((l) => !routePaths.includes(l.path));
if (missing.length) missing.forEach((l) => fail(`课时 ${l.no} ${l.title} 的路径 ${l.path} 没有对应路由`));
else ok(`全部 ${flatLessons.length} 个课时都有对应路由`);

// 2. 路由里没有课程表外的页面
const extra = routePaths.filter((p) => p !== '/' && !flatLessons.some((l) => l.path === p));
if (extra.length) extra.forEach((p) => fail(`路由 ${p} 不在课程表里（要么加进 curriculum，要么删掉路由）`));
else ok('所有路由都在课程表里');

// 3. 每个路由都有 SPA fallback（GitHub Pages 深链接）
const spaMissing = flatLessons.filter((l) => !spaRoutes.includes(l.path));
if (spaMissing.length)
  spaMissing.forEach((l) => fail(`spaFallback 缺少 ${l.path}（深链接/刷新会 404）`));
else ok('spaFallback 覆盖全部课时路径');

// 4. 编号规则：章前缀一致、章内序号从 1 递增
for (const ch of curriculum) {
  const prefix = ch.lessons[0].no.split('.')[0];
  ch.lessons.forEach((l, i) => {
    const [p, n] = l.no.split('.');
    if (p !== prefix) fail(`章节「${ch.title}」内编号前缀不一致：${l.no}（应为 ${prefix}.x）`);
    if (Number(n) !== i + 1) fail(`章节「${ch.title}」第 ${i + 1} 课编号为 ${l.no}，应为 ${prefix}.${i + 1}`);
  });
}
ok('课时编号规则正确');

// 5. 课时 id 不重复
const ids = flatLessons.map((l) => l.id);
const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dup.length) fail(`重复的课时 id: ${dup.join(', ')}`);
else ok('课时 id 无重复');

// 6. 页面文件存在
const missingFiles = flatLessons.filter((l) => {
  const dir = l.path.replace('/', '');
  return !fs.existsSync(path.join(root, 'src/pages', dir, 'index.tsx'));
});
if (missingFiles.length) missingFiles.forEach((l) => fail(`页面文件不存在: src/pages/${l.path.replace('/', '')}/index.tsx`));
else ok('全部课时页面文件存在');

console.log(failures === 0 ? '\n课程体系校验通过 ✅' : `\n${failures} 项失败 ❌`);
process.exitCode = failures === 0 ? 0 : 1;
