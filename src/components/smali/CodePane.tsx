import React from 'react';
import { parseLines } from '../../engine/parser';
import type { InstructionKind } from '../../engine/types';

/** 每类指令的高亮颜色 */
export const kindColors: Record<InstructionKind, string> = {
  move: '#1890ff',
  const: '#52c41a',
  arithmetic: '#13c2c2',
  logic: '#13c2c2',
  compare: '#fa8c16',
  branch: '#fa8c16',
  goto: '#fa8c16',
  invoke: '#722ed1',
  field: '#eb2f96',
  array: '#2f54eb',
  object: '#2f54eb',
  conversion: '#13c2c2',
  return: '#ff4d4f',
  directive: '#8c8c8c',
  label: '#722ed1',
  comment: '#999',
  blank: '#999',
  unknown: '#595959',
};

interface CodePaneProps {
  source: string;
  /** 高亮的行号（0 基） */
  highlightLines?: number[];
  /** 当前执行行（0 基） */
  activeLine?: number;
  /** 点击行回调 */
  onLineClick?: (line: number) => void;
  /** 是否显示行号 */
  showLineNumbers?: boolean;
  maxHeight?: number | string;
  /** 字体大小 */
  fontSize?: number;
}

const CodePane: React.FC<CodePaneProps> = ({
  source,
  highlightLines = [],
  activeLine,
  onLineClick,
  showLineNumbers = true,
  maxHeight,
  fontSize = 13,
}) => {
  const lines = parseLines(source);
  const gutterWidth = String(lines.length).length * 9 + 10;

  return (
    <div
      style={{
        fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, Consolas, monospace",
        fontSize,
        lineHeight: 1.85,
        overflow: 'auto',
        maxHeight,
        background: '#fafafa',
      }}
    >
      {lines.map((line) => {
        const isActive = line.index === activeLine;
        const isHighlight = highlightLines.includes(line.index);
        const kind = isActive ? 'active' : isHighlight ? 'highlight' : null;

        let color = '#333';
        if (line.kind === 'label') color = kindColors.label;
        else if (line.kind === 'directive') color = kindColors.directive;
        else if (line.kind === 'comment') color = kindColors.comment;
        else if (line.kind !== 'blank') color = kindColors[line.kind] ?? '#333';

        return (
          <div
            key={line.index}
            onClick={() => onLineClick?.(line.index)}
            style={{
              display: 'flex',
              whiteSpace: 'pre',
              background: isActive ? '#fff1f0' : isHighlight ? '#f0f5ff' : 'transparent',
              borderLeft: isActive ? '3px solid #ff4d4f' : isHighlight ? '3px solid #1890ff' : '3px solid transparent',
              transition: 'background .2s',
              cursor: onLineClick ? 'pointer' : 'default',
              minHeight: '1.85em',
            }}
          >
            {showLineNumbers && (
              <span
                style={{
                  color: '#bbb',
                  width: gutterWidth,
                  flexShrink: 0,
                  textAlign: 'right',
                  paddingRight: 10,
                  userSelect: 'none',
                }}
              >
                {line.index + 1}
              </span>
            )}
            <span style={{ paddingRight: 16, color: kind ? undefined : color, fontWeight: isActive ? 600 : undefined }}>
              {line.code || ' '}
              {line.comment && (
                <span style={{ color: line.kind === 'comment' ? '#999' : '#b0b0b0', marginLeft: line.code ? 8 : 0 }}>
                  # {line.comment}
                </span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default CodePane;
