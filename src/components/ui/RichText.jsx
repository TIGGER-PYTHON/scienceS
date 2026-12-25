import { Fragment } from 'react';
import MathTex from './MathTex.jsx';

/**
 * Renders plain text that may contain:
 *   $$display math$$, $inline math$, **bold** (including $math$ inside **bold**)
 * Example: "ความเร่ง **$a = \\frac{F}{m}$** มีหน่วย **m/s²**"
 */
const BOLD_TOKEN = /(\*\*[^*]+\*\*)/g;
const MATH_TOKEN = /(\$\$[^$]+\$\$|\$[^$]+\$)/g;

function renderMath(str, keyPrefix) {
  const parts = String(str).split(MATH_TOKEN).filter((p) => p !== '');
  return parts.map((part, i) => {
    const k = `${keyPrefix}-${i}`;
    if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
      return <MathTex key={k} tex={part.slice(2, -2)} block />;
    }
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      return <MathTex key={k} tex={part.slice(1, -1)} />;
    }
    return <Fragment key={k}>{part}</Fragment>;
  });
}

export default function RichText({ text, className = '', as: Tag = 'span' }) {
  if (text == null) return null;
  const segments = String(text).split(BOLD_TOKEN).filter((p) => p !== '');
  return (
    <Tag className={className}>
      {segments.map((seg, i) => {
        if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
          return (
            <strong key={i} className="font-semibold text-white">
              {renderMath(seg.slice(2, -2), `b${i}`)}
            </strong>
          );
        }
        return <Fragment key={i}>{renderMath(seg, `t${i}`)}</Fragment>;
      })}
    </Tag>
  );
}
