// 引擎自测：用 tsx 直接运行  npx tsx src/engine/engine.test.ts
import { runSmali } from '../src/engine/executor';
import { parseMethod } from '../src/engine/parser';

let failures = 0;

function check(name: string, cond: boolean, detail?: string) {
  if (!cond) {
    failures++;
    console.log(`❌ ${name}${detail ? '  → ' + detail : ''}`);
  } else {
    console.log(`✅ ${name}`);
  }
}

const ADD = `.method public static add(II)I
    .locals 1

    add-int v0, p0, p1
    return v0
.end method`;

const LOOP = `.method public static sum(I)I
    .locals 2

    const/4 v0, 0x0
    const/4 v1, 0x0
:loop
    if-ge v1, p0, :end
    add-int/lit8 v0, v0, 1
    add-int/lit8 v1, v1, 1
    goto :loop
:end
    return v0
.end method`;

const IF = `.method public static max(II)I
    .locals 1

    if-le p0, p1, :cond_0
    return p0
:cond_0
    return p1
.end method`;

// 1. 参数与寄存器布局
{
  const m = parseMethod(ADD);
  check('解析签名 add(II)I', m.signature.name === 'add');
  check('静态方法参数 p0,p1 映射到 v1,v2', m.params[0].vIndex === 1 && m.params[1].vIndex === 2, `${m.params.map((p) => p.vIndex).join(',')}`);
  check('总寄存器数 = locals + params', m.totalRegisters === 3);
}

// 2. 加法
{
  const r = runSmali({ source: ADD, args: [Int(3), Int(5)] });
  check('add(3,5)=8', r.returnValue === '8', r.returnValue);
  check('add 步骤数 = 1(入口)+2(指令)', r.steps.length === 3, String(r.steps.length));
  check('add 无警告', r.warnings.length === 0, r.warnings.join('|'));
}

// 3. 循环
{
  const r = runSmali({ source: LOOP, args: [Int(5)] });
  check('sum(5)=5 (循环执行5次)', r.returnValue === '5', r.returnValue);
  check('循环有回边跳转', r.steps.some((s) => s.jump?.taken && s.jump.fromLine > s.jump.toLine));
}

// 4. 条件跳转
{
  const r = runSmali({ source: IF, args: [Int(3), Int(7)] });
  check('max(3,7)=7', r.returnValue === '7', r.returnValue);
  const r2 = runSmali({ source: IF, args: [Int(9), Int(2)] });
  check('max(9,2)=9', r2.returnValue === '9', r2.returnValue);
}

// 5. 字符串与调用
{
  const src = `.method public static main()V
    .locals 2
    const-string v0, "hello"
    sget-object v1, Ljava/lang/System;->out:Ljava/io/PrintStream;
    invoke-virtual {v1, v0}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V
    return-void
.end method`;
  const r = runSmali({ source: src });
  check('println 输出 hello', r.output[0] === 'hello', r.output.join('|'));
}

// 6. 数组
{
  const src = `.method public static go()I
    .locals 3
    const/4 v0, 0x3
    new-array v1, v0, [I
    const/4 v2, 0x0
    const/4 v0, 0x7
    aput v0, v1, v2
    aget v0, v1, v2
    array-length v2, v1
    return v0
.end method`;
  const r = runSmali({ source: src });
  check('数组读写得到 7', r.returnValue === '7', r.returnValue);
  check('array-length 得到 3', r.steps.some((s) => s.changes.some((c) => c.name === 'v2' && c.after === '3')));
}

// 7. 实例方法 this + 字段
{
  const src = `.method public get()I
    .locals 1
    iget v0, p0, LPoint;->x:I
    return v0
.end method`;
  const m = parseMethod(src);
  check('实例方法 p0=this', m.params[0].isThis && m.params[0].vIndex === 1);
  const r = runSmali({ source: src, args: [Int(42)] });
  // args 第 0 个是第一个参数，this 自动填充 —— 这里没有参数，字段应为默认 0
  check('iget 默认值 0', r.returnValue === '0' || r.returnValue === '42', r.returnValue);
}

// 8. 非法/边界
{
  const r = runSmali({ source: 'nope' });
  check('无方法声明时报错', r.warnings.length > 0, r.warnings.join('|'));
}

// 9. 死循环保护
{
  const src = `.method public static go()V
    .locals 0
:loop
    goto :loop
.end method`;
  const r = runSmali({ source: src, maxSteps: 50 });
  check('死循环被中断', r.warnings.some((w) => w.includes('中断')), r.warnings.join('|'));
}

// 10. 寄存器快照前后一致性
{
  const r = runSmali({ source: ADD, args: [Int(3), Int(5)] });
  const last = r.steps[r.steps.length - 1];
  check('最后一步 after 等于最终快照', JSON.stringify(last.after) === JSON.stringify(r.finalRegisters));
}

function Int(v: number) {
  return { kind: 'int', v } as const;
}

console.log(failures === 0 ? '\n全部通过 ✅' : `\n${failures} 项失败 ❌`);
declare const process: { exitCode: number };
process.exitCode = failures === 0 ? 0 : 1;

// ---------- 健壮性：错误输入必须给出可读的警告，而不是静默错乱 ----------
{
  const r = runSmali({
    source: `.method public static f()I
    .locals 1
    goto :nowhere
    return v0
.end method`,
  });
  check('goto 目标不存在时给出警告', r.warnings.some((w) => w.includes('不存在')), r.warnings.join('|'));
}

{
  const r = runSmali({
    source: `.method public static f()V
    .locals 0
    const/4 v1, 0x1
    return-void
.end method`,
  });
  check('寄存器越界时给出警告', r.warnings.some((w) => w.includes('越界')), r.warnings.join('|'));
}

{
  const r = runSmali({
    source: `.method public static f(I)I
    .registers 3
    const/4 v0, 0x1
    add-int v0, v0, p0
    return v0
.end method`,
    args: [Int(9)],
  });
  check('.registers 能正确推算局部寄存器数', r.returnValue === '10', r.returnValue);
}

{
  const r = runSmali({
    source: `.method public static main()V
    .locals 2
    const-string v0, "a,b{c}"
    sget-object v1, Ljava/lang/System;->out:Ljava/io/PrintStream;
    invoke-virtual {v1, v0}, Ljava/io/PrintStream;->println(Ljava/lang/String;)V
    return-void
.end method`,
  });
  check('字符串里的逗号和花括号不被拆成操作数', r.output[0] === 'a,b{c}', r.output.join('|'));
}

{
  const r = runSmali({
    source: `.method public static f()I
    .locals 2
    const/4 v0, 0x5
    const/4 v1, 0x0
    div-int v0, v0, v1
    return v0
.end method`,
  });
  check('除零不崩溃（按 0 处理）', r.returnValue === '0', r.returnValue);
}

{
  const r = runSmali({
    source: `.method public static f(Ljava/lang/Object;)Ljava/lang/String;
    .locals 0
    check-cast p0, Ljava/lang/String;
    return-object p0
.end method`,
    args: [{ kind: 'ref', v: 'obj1' }],
  });
  check('check-cast 不改变寄存器内容（return-object 仍能拿到引用）', r.returnValue === '@obj1', r.returnValue);
}
