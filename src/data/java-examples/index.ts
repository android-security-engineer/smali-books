

/**
 * 对照条目的设计原则：
 * 1. 每一组「对照锚点」用代码里的**片段文本**定位，不再手写行号（手写行号极易错位）。
 * 2. 一对多、多对一都支持：一个 Java 片段可以对应多段 Smali 片段。
 * 3. 每个锚点都带一句"为什么这样编译"的解释，这才是学习者真正需要的。
 */

export interface CompareAnchor {
  /** Java 侧片段（必须在 javaCode 中出现，用于自动定位行号） */
  java: string[];
  /** Smali 侧片段（按顺序在 smaliCode 中出现，会自动扩展到整个指令行范围） */
  smali: string[];
  /** 一句话说明这一段在做什么 */
  title: string;
  /** 更深一点的解释：为什么编译成这个样子 */
  why: string;
  /** 可选：示例值，演示这段代码实际发生了什么 */
  demo?: string;
}

export interface RichCompareEntry {
  id: string;
  title: string;
  /** 标签，便于分组筛选 */
  category: '入门' | '运算' | '控制流' | '对象' | '比较复杂';
  javaCode: string;
  smaliCode: string;
  anchors: CompareAnchor[];
  /** 这个例子的学习目标 */
  takeaway: string;
}

export const compareEntries: RichCompareEntry[] = [
  {
    id: 'hello-world',
    title: 'Hello World',
    category: '入门',
    takeaway: '看懂一行 System.out.println 是怎么变成三条 Smali 指令的。',
    javaCode: `public class HelloWorld {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`,
    smaliCode: `.class public LHelloWorld;
.super Ljava/lang/Object;

.method public static main([Ljava/lang/String;)V
    .locals 2

    sget-object v0, Ljava/lang/System;->out:Ljava/io/PrintStream;
    const-string v1, "Hello, World!"
    invoke-virtual {v0, v1}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V

    return-void
.end method`,
    anchors: [
      {
        java: ['public class HelloWorld'],
        smali: ['.class public LHelloWorld;'],
        title: '类声明 → .class 指令',
        why: 'Java 的类名 HelloWorld 在字节码里写成 Lcom/example 风格的描述符 LHelloWorld;。L 开头表示「这是一个类」，分号结束表示描述符结束。',
      },
      {
        java: ['System.out.println("Hello, World!");'],
        smali: ['sget-object v0', 'const-string v1', 'invoke-virtual'],
        title: '一行 println 拆成三条指令',
        why: 'Smali 里没有"链式表达式"这种高级语法：必须先把 System.out 取到寄存器（sget-object），把字符串常量取到寄存器（const-string），最后调用方法（invoke-virtual）。这就是「三步走」。',
        demo: 'sget-object 拿到 PrintStream 对象 → const-string 拿到 "Hello, World!" → invoke-virtual 调用 println。',
      },
      {
        java: ['public static void main(String[] args)'],
        smali: ['.method public static main([Ljava/lang/String;)V'],
        title: '方法签名 → .method 声明',
        why: 'String[] 的数组描述符是 [Ljava/lang/String;，void 返回类型是 V。静态方法没有 this，所以参数从 p0 开始。',
      },
    ],
  },
  {
    id: 'add-method',
    title: '加法方法',
    category: '运算',
    takeaway: '看 a + b 如何变成 add-int，以及参数寄存器 p1/p2 的来历。',
    javaCode: `public int add(int a, int b) {
    return a + b;
}`,
    smaliCode: `.method public add(II)I
    .locals 0

    add-int v0, p1, p2
    return v0
.end method`,
    anchors: [
      {
        java: ['public int add(int a, int b)'],
        smali: ['.method public add(II)I'],
        title: '签名：两个 int 参数',
        why: 'II 表示两个 int 参数。因为这是实例方法（没有 static），p0 被 this 占用，所以 a 是 p1、b 是 p2。这一步是新手最容易算错的地方。',
      },
      {
        java: ['return a + b;'],
        smali: ['add-int v0, p1, p2', 'return v0'],
        title: '表达式 a+b 必须先算进寄存器',
        why: 'Dalvik 是寄存器机器，运算结果必须落在寄存器里才能返回。所以 a+b 编译成 add-int v0, p1, p2（v0 = p1 + p2），再 return v0。Java 里直接 return a+b 的写法在字节码里被拆成两步。',
        demo: 'add(3, 5)：p1=3, p2=5 → v0 = 3+5 = 8 → return 8。',
      },
    ],
  },
  {
    id: 'if-else',
    title: 'If-Else 分支',
    category: '控制流',
    takeaway: '记住最重要的一点：Smali 的 if 是反向条件。',
    javaCode: `public int max(int a, int b) {
    if (a > b) {
        return a;
    } else {
        return b;
    }
}`,
    smaliCode: `.method public max(II)I
    .locals 0

    if-le p1, p2, :cond_0
    return p1

:cond_0
    return p2
.end method`,
    anchors: [
      {
        java: ['if (a > b) {'],
        smali: ['if-le p1, p2, :cond_0'],
        title: 'if (a > b) → if-le（条件取反！）',
        why: 'if 系列指令的语义是「条件成立就跳转」。编译器采用「跳到 else」的布局，所以把 a > b 取反变成 a <= b（if-le）：只有不满足 a>b 时才跳去 else 分支。看 Smali 的 if 条件时，永远先在心里取反一次。',
        demo: 'max(3, 7)：3 <= 7 成立 → 跳到 :cond_0 → return p2 = 7。',
      },
      {
        java: ['return a;'],
        smali: ['return p1'],
        title: 'then 分支：直接返回',
        why: 'a 就是 p1（实例方法，p0=this）。没有额外寄存器操作，直接 return。',
      },
      {
        java: ['} else {', 'return b;'],
        smali: [':cond_0', 'return p2'],
        title: 'else 分支 = 冒号标签',
        why: 'Smali 没有花括号。else 分支靠一个标签 :cond_0 标记入口，跳转指令把执行流送过来。标签名是编译器自动生成的，可以随便叫（:cond_0、:else、:goto_1 都行）。',
      },
    ],
  },
  {
    id: 'for-loop',
    title: 'For 循环',
    category: '控制流',
    takeaway: '循环在字节码里就是「条件判断 + 回边 goto」。',
    javaCode: `public int sum(int n) {
    int total = 0;
    for (int i = 0; i < n; i++) {
        total += i;
    }
    return total;
}`,
    smaliCode: `.method public sum(I)I
    .locals 3

    const/4 v0, 0x0
    move v1, p1
    const/4 v2, 0x0

:loop_start
    if-ge v2, v1, :loop_end
    add-int v0, v0, v2
    add-int/lit8 v2, v2, 0x1
    goto :loop_start

:loop_end
    return v0
.end method`,
    anchors: [
      {
        java: ['int total = 0;', 'for (int i = 0;'],
        smali: ['const/4 v0', 'move v1, p1', 'const/4 v2'],
        title: '循环外的初始化',
        why: 'total=0 → const/4 v0；n 从 p1 复制到 v1；i=0 → const/4 v2。三个局部变量各占一个寄存器，正好对应 .locals 3。',
      },
      {
        java: ['i < n;'],
        smali: ['if-ge v2, v1, :loop_end'],
        title: '循环条件 i < n → if-ge（又是反向）',
        why: '编译器用的是「条件不满足就跳出循环」的布局：i >= n 时跳去 :loop_end，否则继续循环体。所以 i < n 变成了 if-ge。',
      },
      {
        java: ['total += i;'],
        smali: ['add-int v0, v0, v2'],
        title: '累加：add-int 三地址形式',
        why: 'total += i → v0 = v0 + v2。注意目的和第一个源是同一个寄存器，这是 += 的典型形态。',
      },
      {
        java: ['i++'],
        smali: ['add-int/lit8 v2, v2, 0x1'],
        title: 'i++ → add-int/lit8（带立即数的加法）',
        why: '加常量 1 时编译器用 lit8 变体，把立即数直接编码进指令，比先加载一个 1 到寄存器再相加节省一条指令。',
      },
      {
        java: ['}', 'return total;'],
        smali: ['goto :loop_start'],
        title: '循环末尾的 goto 就是回边',
        why: '循环体执行完必须用 goto 跳回循环头。Java 里靠大括号表示循环范围，Smali 里靠 goto 把执行流"拽"回去。',
      },
    ],
  },
  {
    id: 'nested-if',
    title: '嵌套判断（成绩等级）',
    category: '控制流',
    takeaway: '多层 if 就是多个反向条件跳转串起来。',
    javaCode: `public String grade(int score) {
    if (score >= 90) {
        return "A";
    } else if (score >= 60) {
        return "B";
    } else {
        return "C";
    }
}`,
    smaliCode: `.method public grade(I)Ljava/lang/String;
    .locals 0

    const/16 v0, 0x5a
    if-ge p1, v0, :check_b
    const-string v0, "A"
    return-object v0

:check_b
    const/16 v0, 0x3c
    if-ge p1, v0, :fail
    const-string v0, "B"
    return-object v0

:fail
    const-string v0, "C"
    return-object v0
.end method`,
    anchors: [
      {
        java: ['if (score >= 90) {'],
        smali: ['const/16 v0, 0x5a', 'if-ge p1, v0, :check_b'],
        title: 'score >= 90 → 先装 90，再 if-ge',
        why: '想和 90 比较，得先把 90 放进寄存器（const/16 v0, 0x5a = 90），然后 if-ge p1, v0——即 score <= 89 时跳过。常量不能直接写在 if 指令里，这是 Smali 和 Java 的又一个差别。',
        demo: 'grade(95)：95 >= 90 → 不跳转 → return "A"。',
      },
      {
        java: ['} else if (score >= 60) {'],
        smali: [':check_b', 'const/16 v0, 0x3c', 'if-ge p1, v0, :fail'],
        title: 'else if 就是「第二个标签」',
        why: '0x3c = 60。else if 在字节码里不需要特殊结构，就是第一个条件失败后落到这里，再做一次比较。',
      },
      {
        java: ['return "A";', 'return "B";', 'return "C";'],
        smali: ['const-string v0, "A"', 'const-string v0, "B"', 'const-string v0, "C"'],
        title: '返回字符串 → const-string + return-object',
        why: '返回对象类型（这里 String 是对象）要用 return-object，不能用 return。同样的寄存器 v0 被复用三次，说明它在不同分支上互不冲突。',
      },
    ],
  },
  {
    id: 'field-access',
    title: '字段访问（getter / setter）',
    category: '对象',
    takeaway: 'i/s 前缀区分实例字段和静态字段，get/put 区分读写。',
    javaCode: `public class Person {
    private String name;

    public String getName() {
        return this.name;
    }

    public void setName(String name) {
        this.name = name;
    }
}`,
    smaliCode: `.class public LPerson;
.super Ljava/lang/Object;

.field private name:Ljava/lang/String;

.method public getName()Ljava/lang/String;
    .locals 1

    iget-object v0, p0, LPerson;->name:Ljava/lang/String;
    return-object v0
.end method

.method public setName(Ljava/lang/String;)V
    .locals 0

    iput-object p1, p0, LPerson;->name:Ljava/lang/String;
    return-void
.end method`,
    anchors: [
      {
        java: ['private String name;'],
        smali: ['.field private name:Ljava/lang/String;'],
        title: '字段声明 → .field',
        why: '字段引用统一格式：L类;->字段名:类型。这里 Ljava/lang/String; 就是字段类型。',
      },
      {
        java: ['public String getName()', 'return this.name;'],
        smali: ['iget-object v0, p0', 'return-object v0'],
        title: '读字段 → iget-object',
        why: 'iget 是 instance-get：从对象（这里是 p0=this）里读字段。因为字段是对象类型（String），所以用 -object 后缀；读 int 字段就直接用 iget。',
      },
      {
        java: ['public void setName(String name)', 'this.name = name;'],
        smali: ['iput-object p1, p0'],
        title: '写字段 → iput-object',
        why: 'iput 是 instance-put：先把值（p1，也就是参数 name）写进对象 p0 的字段。注意寄存器里 p1 是第二个参数（p0 是 this）。',
      },
      {
        java: ['public void setName(String name)', 'this.name = name;'],
        smali: ['return-void'],
        title: '没有返回值的方法以 return-void 结束',
        why: 'setName 返回 void，所以方法的最后一条指令必须是 return-void。任何方法（包括构造函数）都必须以 return 系列指令结束，否则 Dalvik 执行到方法末尾会报错。',
      },
    ],
  },
  {
    id: 'new-object',
    title: '创建对象',
    category: '对象',
    takeaway: 'new 一个对象是两条指令：new-instance + invoke-direct <init>。',
    javaCode: `public void run() {
    StringBuilder sb = new StringBuilder();
    sb.append("hello");
}`,
    smaliCode: `.method public run()V
    .locals 2

    new-instance v0, Ljava/lang/StringBuilder;
    invoke-direct {v0}, Ljava/lang/StringBuilder;-><init>()V
    const-string v1, "hello"
    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;
    return-void
.end method`,
    anchors: [
      {
        java: ['StringBuilder sb = new StringBuilder();'],
        smali: ['new-instance v0', 'invoke-direct {v0}'],
        title: 'new 是两步：先分配，再调构造',
        why: 'new-instance 只负责在堆上分配对象（字段都是默认值 0/null），真正的初始化在构造函数 <init> 里，要再调一次 invoke-direct。只调 new-instance 不调 <init>，对象是不合法的。',
      },
      {
        java: ['sb.append("hello");'],
        smali: ['const-string v1, "hello"', 'invoke-virtual {v0, v1}'],
        title: '方法调用把"对象"作为第 0 个参数',
        why: 'sb.append(...) 在字节码里变成 invoke-virtual {v1, v0}：寄存器列表里第 0 个是接收者对象（sb），后面才是参数。这是看懂 invoke 的关键。',
      },
    ],
  },
  {
    id: 'string-compare',
    title: '字符串比较',
    category: '比较复杂',
    takeaway: '== 比较引用，equals 才是比较内容——字节码里一眼看出。',
    javaCode: `public boolean same(String a, String b) {
    return a.equals(b);
}`,
    smaliCode: `.method public same(Ljava/lang/String;Ljava/lang/String;)Z
    .locals 1

    invoke-virtual {p1, p2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v0
    return v0
.end method`,
    anchors: [
      {
        java: ['return a.equals(b);'],
        smali: ['invoke-virtual {p1, p2}', 'move-result v0', 'return v0'],
        title: '调用 → 取返回值 → 返回，三步走',
        why: 'invoke 本身不把返回值放进寄存器，必须紧跟一条 move-result（对象返回用 move-result-object，64 位用 move-result-wide）。这是初学者最常漏掉的一步。',
        demo: 'same("abc", "abc")：equals 返回 1（true），move-result 把 1 取进 v0，return v0。',
      },
      {
        java: ['boolean'],
        smali: ['Z'],
        title: 'boolean 的描述符是 Z',
        why: '方法签名末尾的 Z 就是 boolean 的返回类型。注意 boolean 在寄存器里存的是 0/1，但类型描述符是 Z 而不是 I。',
      },
    ],
  },
];
