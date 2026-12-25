import { useEffect, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * Render a LaTeX string with KaTeX.
 *   <MathTex tex="F = ma" />            inline
 *   <MathTex tex="E = mc^2" block />    display mode
 * Chemistry: use \ce-free syntax, e.g. "\mathrm{2H_2 + O_2 \rightarrow 2H_2O}"
 */
export default function MathTex({ tex, block = false, className = '' }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(String(tex ?? ''), {
        displayMode: block,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return String(tex ?? '');
    }
  }, [tex, block]);

  useEffect(() => {}, []);

  const Tag = block ? 'div' : 'span';
  const baseClass = block ? 'max-w-full overflow-x-auto overflow-y-hidden' : '';
  return <Tag className={`${baseClass} ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />;
}
