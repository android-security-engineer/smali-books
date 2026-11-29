import React from 'react';
import { Tooltip } from 'antd';
import type { ParamRegisterInfo } from '../../engine/parser';

export interface RegisterBoardProps {
  /** v0..vN 的值（显示文本） */
  values: Record<string, string>;
  /** 总寄存器数 */
  totalRegisters: number;
  /** 局部寄存器数 */
  locals: number;
  /** 参数寄存器信息 */
  params: ParamRegisterInfo[];
  /** 本步变化的寄存器名（v 编号形式） */
  changedRegisters?: string[];
  /** 本步变化前值 */
  previousValues?: Record<string, string>;
  /** 是否显示 p 别名 */
  showAliases?: boolean;
  /** 紧凑模式 */
  compact?: boolean;
}

/** 把 v 编号转成 p 编号 */
function toAlias(vIdx: number, locals: number): string | null {
  if (vIdx < locals) return null;
  return 'p' + (vIdx - locals);
}

const RegisterBoard: React.FC<RegisterBoardProps> = ({
  values,
  totalRegisters,
  locals,
  params,
  changedRegisters = [],
  previousValues = {},
  showAliases = true,
  compact = false,
}) => {
  const aliasMap = new Map<number, ParamRegisterInfo>();
  params.forEach((p) => aliasMap.set(p.vIndex, p));
  // 宽类型（long/double）的高位寄存器
  const wideHigh = new Map<number, ParamRegisterInfo>();
  params.forEach((p) => {
    if (p.wide) wideHigh.set(p.vIndex + 1, p);
  });

  const rows = Array.from({ length: totalRegisters }, (_, i) => i);

  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: compact ? 'repeat(auto-fill, minmax(96px, 1fr))' : 'repeat(auto-fill, minmax(118px, 1fr))',
          gap: compact ? 6 : 8,
        }}
      >
        {rows.map((i) => {
          const name = 'v' + i;
          const value = values[name] ?? '';
          const alias = toAlias(i, locals);
          const param = aliasMap.get(i);
          const high = wideHigh.get(i);
          const changed = changedRegisters.includes(name);
          const isLocal = i < locals;
          const isEmpty = value === '';

          const border = changed ? '#ff4d4f' : param ? '#52c41a' : isLocal ? '#1890ff' : '#d9d9d9';
          const bg = changed ? '#fff1f0' : param ? '#f6ffed' : isLocal ? '#f0f9ff' : '#fafafa';

          return (
            <Tooltip
              key={i}
              title={
                param
                  ? `${name} = ${alias}：${param.isThis ? 'this 引用' : `第 ${params.filter((p) => !p.isThis).findIndex((p) => p.pIndex === param.pIndex) + 1} 个参数`}${param.wide ? '（long/double 占两个寄存器，这里是它的低位部分）' : ''}`
                  : high
                    ? `${name}：${high.label} 的高 32 位（long/double 用两个寄存器存一个值）`
                    : alias
                      ? `${name} = ${alias}：参数寄存器`
                      : `${name}：局部变量寄存器`
              }
            >
              <div
                style={{
                  border: `2px solid ${border}`,
                  background: bg,
                  borderRadius: 8,
                  padding: compact ? '4px 8px' : '6px 10px',
                  transition: 'all .25s ease',
                  position: 'relative',
                  boxShadow: changed ? '0 0 0 3px rgba(255,77,79,.15)' : undefined,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    color: border,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    lineHeight: 1.2,
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{name}</span>
                  {showAliases && alias && (
                    <span style={{ color: '#999', fontSize: 10 }}>{alias}</span>
                  )}
                </div>
                <div
                  style={{
                    fontFamily: "Menlo, Consolas, monospace",
                    fontSize: compact ? 12 : 13,
                    fontWeight: changed ? 700 : 500,
                    color: isEmpty ? '#c0c0c0' : changed ? '#ff4d4f' : '#262626',
                    marginTop: 3,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={value || '(空)'}
                >
                  {value || '—'}
                </div>
                {changed && previousValues[name] && previousValues[name] !== value && (
                  <div style={{ fontSize: 10, color: '#bbb', textDecoration: 'line-through' }}>
                    {previousValues[name] || '—'}
                  </div>
                )}
              </div>
            </Tooltip>
          );
        })}
      </div>

      {showAliases && locals > 0 && locals < totalRegisters && (
        <div style={{ marginTop: 10, fontSize: 11, color: '#999' }}>
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: '#1890ff', marginRight: 4 }} />
          局部变量 v0..v{locals - 1}
          <span style={{ margin: '0 8px' }}>|</span>
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: '#52c41a', marginRight: 4 }} />
          参数 v{locals}..v{totalRegisters - 1}（= p0..p{totalRegisters - locals - 1}）
        </div>
      )}
    </div>
  );
};

export default RegisterBoard;
