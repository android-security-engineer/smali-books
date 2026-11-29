import React from 'react';

interface JavaPaneProps {
  source: string;
  /** 高亮行号（0 基） */
  highlightLines?: number[];
  onLineClick?: (line: number) => void;
  maxHeight?: number;
  showLineNumbers?: boolean;
}

const JAVA_KEYWORDS = new Set([
  'public', 'private', 'protected', 'static', 'final', 'void', 'class', 'interface', 'extends',
  'implements', 'new', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break',
  'continue', 'this', 'super', 'try', 'catch', 'finally', 'throw', 'throws', 'instanceof',
  'int', 'long', 'short', 'byte', 'char', 'boolean', 'float', 'double', 'null', 'true', 'false',
  'import', 'package', 'abstract', 'synchronized', 'volatile', 'transient', 'enum',
]);

const TOKEN_RE = /("(?:[^"\\]|\\.)*")|(\/\/[^\n]*)|(\b\d+(?:\.\d+)?[fFlLdD]?\b)|([A-Za-z_$][\w$]*)|([{}();,.=+\-*/<>!&|[]:?@])/g;

const COLORS = {
  string: '#52c41a',
  comment: '#8c8c8c',
  number: '#fa8c16',
  keyword: '#722ed1',
  type: '#13c2c2',
  punct: '#888',
  plain: '#262626',
};

/** 极简 Java 高亮：够用即可，不引第三方依赖 */
function highlightLine(line: string, lineNum: number): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const commentIdx = line.indexOf('//');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  let last = 0;
  let m: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  const push = (text: string, color: string, key: string) => {
    nodes.push(
      <span key={key} style={{ color }}>
        {text}
      </span>,
    );
  };

  while ((m = TOKEN_RE.exec(codePart))) {
    if (m.index > last) push(codePart.slice(last, m.index), COLORS.plain, `g${lineNum}-${last}`);
    if (m[1] !== undefined) push(m[1], COLORS.string, `s${lineNum}-${m.index}`);
    else if (m[2] !== undefined) push(m[2], COLORS.comment, `c${lineNum}-${m.index}`);
    else if (m[3] !== undefined) push(m[3], COLORS.number, `n${lineNum}-${m.index}`);
    else if (m[4] !== undefined) {
      const word = m[4];
      if (JAVA_KEYWORDS.has(word)) push(word, COLORS.keyword, `k${lineNum}-${m.index}`);
      else if (/^[A-Z]/.test(word)) push(word, COLORS.type, `t${lineNum}-${m.index}`);
      else push(word, COLORS.plain, `w${lineNum}-${m.index}`);
    } else if (m[5] !== undefined) push(m[5], COLORS.punct, `p${lineNum}-${m.index}`);
    last = m.index + m[0].length;
  }
  if (last < codePart.length) push(codePart.slice(last), COLORS.plain, `e${lineNum}`);
  if (commentPart) push(commentPart, COLORS.comment, `cm${lineNum}`);
  if (nodes.length === 0) push(' ', COLORS.plain, `empty${lineNum}`);
  return nodes;
}

const JavaPane: React.FC<JavaPaneProps> = ({
  source,
  highlightLines = [],
  onLineClick,
  maxHeight,
  showLineNumbers = true,
}) => {
  const lines = source.split('\n');
  const gutter = String(lines.length).length * 9 + 10;

  return (
    <div
      style={{
        fontFamily: "'JetBrains Mono', Menlo, Consolas, monospace",
        fontSize: 13,
        lineHeight: 1.85,
        overflow: 'auto',
        maxHeight,
        background: '#fafafa',
      }}
    >
      {lines.map((line, i) => {
        const inRange = highlightLines.includes(i);
        return (
          <div
            key={i}
            onClick={() => onLineClick?.(i)}
            style={{
              display: 'flex',
              whiteSpace: 'pre',
              background: inRange ? '#e6f7ff' : 'transparent',
              borderLeft: inRange ? '3px solid #1890ff' : '3px solid transparent',
              transition: 'background .2s',
              cursor: onLineClick ? 'pointer' : 'default',
              minHeight: '1.85em',
            }}
          >
            {showLineNumbers && (
              <span
                style={{ color: '#bbb', width: gutter, flexShrink: 0, textAlign: 'right', paddingRight: 10, userSelect: 'none' }}
              >
                {i + 1}
              </span>
            )}
            <span style={{ paddingRight: 16 }}>
              {line === '' ? ' ' : highlightLine(line, i)}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default JavaPane;
