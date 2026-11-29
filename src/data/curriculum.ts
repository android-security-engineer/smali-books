// ============================================================
// 课程体系：把散落的页面组织成「章 → 课」的线性学习路径
// 每个课时的 path 对应 src/App.tsx 里的路由
// ============================================================

export type LessonKind = 'lesson' | 'tool' | 'reference';

export interface Lesson {
  /** 课时编号，例如 1.2 */
  no: string;
  id: string;
  title: string;
  path: string;
  /** 一句话：学完这课你能做到什么 */
  summary: string;
  kind: LessonKind;
  /** 预计阅读时间（分钟） */
  minutes: number;
  /** 前置课时 id（用于提示"建议先学"） */
  requires?: string[];
}

export interface Chapter {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  lessons: Lesson[];
}

export const curriculum: Chapter[] = [
  {
    id: 'intro',
    title: '第 0 章 · 入门准备',
    subtitle: '先搞清楚 Smali 是什么、术语怎么读、新手最容易误会什么',
    icon: '🌱',
    color: '#52c41a',
    lessons: [
      {
        no: '0.1',
        id: 'intro',
        title: '什么是 Smali？',
        path: '/intro',
        summary: '看懂 Smali 从哪来、长什么样、为什么逆向必须会它',
        kind: 'lesson',
        minutes: 8,
      },
      {
        no: '0.2',
        id: 'glossary',
        title: '术语表',
        path: '/glossary',
        summary: '把 v/p、描述符、opcode 这些反复出现的词一次搞清',
        kind: 'reference',
        minutes: 10,
        requires: ['intro'],
      },
      {
        no: '0.3',
        id: 'mistakes',
        title: '新手最常见的 7 个误解',
        path: '/mistakes',
        summary: '先避开坑，后面读代码会顺很多',
        kind: 'lesson',
        minutes: 8,
        requires: ['glossary'],
      },
    ],
  },
  {
    id: 'file',
    title: '第 1 章 · 看懂一个文件',
    subtitle: '拿到一份 .smali，能从第一行读到最后一个 return',
    icon: '📄',
    color: '#1890ff',
    lessons: [
      {
        no: '1.1',
        id: 'syntax',
        title: '文件骨架与类型描述符',
        path: '/syntax',
        summary: '认出 .class / .method / .locals，把 L...; 翻译成类名',
        kind: 'lesson',
        minutes: 15,
        requires: ['mistakes'],
      },
      {
        no: '1.2',
        id: 'register',
        title: '寄存器模型',
        path: '/register',
        summary: '对着一张方法签名，把每个寄存器算出来',
        kind: 'lesson',
        minutes: 15,
        requires: ['syntax'],
      },
    ],
  },
  {
    id: 'instruction',
    title: '第 2 章 · 读懂每条指令',
    subtitle: '这是最关键的一章：教你怎么"读"指令，而不是背指令',
    icon: '🔤',
    color: '#722ed1',
    lessons: [
      {
        no: '2.1',
        id: 'reading',
        title: '指令的三步读法',
        path: '/reading',
        summary: '任何一条陌生指令，三步就能读懂它',
        kind: 'lesson',
        minutes: 18,
        requires: ['register'],
      },
      {
        no: '2.2',
        id: 'invoke',
        title: '方法调用：invoke 与 move-result',
        path: '/invoke',
        summary: '看懂参数列表、返回值、以及最容易漏的那一步',
        kind: 'lesson',
        minutes: 15,
        requires: ['reading'],
      },
      {
        no: '2.3',
        id: 'field',
        title: '字段与数组',
        path: '/field',
        summary: 'i/s 前缀、get/put、aput/aget 一次分清',
        kind: 'lesson',
        minutes: 12,
        requires: ['invoke'],
      },
      {
        no: '2.4',
        id: 'controlflow',
        title: '分支与循环',
        path: '/controlflow',
        summary: '看懂 if 为什么是反的、循环靠什么转起来',
        kind: 'lesson',
        minutes: 15,
        requires: ['field'],
      },
    ],
  },
  {
    id: 'practice',
    title: '第 3 章 · 融会贯通',
    subtitle: '把前面学的连起来：对照、动手、查漏',
    icon: '🚀',
    color: '#fa8c16',
    lessons: [
      {
        no: '3.1',
        id: 'compare',
        title: 'Java ↔ Smali 对照',
        path: '/compare',
        summary: '从一段 Java 出发，看它怎么一步步变成 Smali',
        kind: 'lesson',
        minutes: 20,
        requires: ['controlflow'],
      },
      {
        no: '3.2',
        id: 'playground',
        title: '实验室：自己写、自己跑',
        path: '/playground',
        summary: '改一行、跑一次，把知识变成手感',
        kind: 'tool',
        minutes: 0,
        requires: ['compare'],
      },
      {
        no: '3.3',
        id: 'animation',
        title: '执行动画：逐条看变化',
        path: '/instruction',
        summary: '用动画强化对"指令 → 寄存器变化"的直觉',
        kind: 'tool',
        minutes: 10,
        requires: ['playground'],
      },
      {
        no: '3.4',
        id: 'cheatsheet',
        title: '指令速查表',
        path: '/cheatsheet',
        summary: '读真实代码时的对照手册，不用背',
        kind: 'reference',
        minutes: 0,
        requires: ['animation'],
      },
    ],
  },
];

/** 把章节拍平成一条线性课时表，用于「上一课 / 下一课」 */
export const flatLessons: Lesson[] = curriculum.flatMap((c) => c.lessons);

export function findLesson(id: string): Lesson | undefined {
  return flatLessons.find((l) => l.id === id);
}

export function findLessonByPath(path: string): Lesson | undefined {
  return flatLessons.find((l) => l.path === path);
}

export function prevNext(id: string): { prev?: Lesson; next?: Lesson } {
  const i = flatLessons.findIndex((l) => l.id === id);
  if (i === -1) return {};
  return {
    prev: i > 0 ? flatLessons[i - 1] : undefined,
    next: i < flatLessons.length - 1 ? flatLessons[i + 1] : undefined,
  };
}

export function chapterOf(id: string): Chapter | undefined {
  return curriculum.find((c) => c.lessons.some((l) => l.id === id));
}

/** 全部课时总数（用于进度显示） */
export const totalLessons = flatLessons.length;
