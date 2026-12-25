import { BASE_COLORS, AMINO_ACID_GROUPS } from '../../../lib/biology/genetics.js';

/**
 * Animated SVG visualization of Central Dogma:
 *  Top half:    Transcription in Nucleus (DNA bubble, RNA Polymerase, growing mRNA 5'->3')
 *  Bottom half: Translation at Ribosome in Cytoplasm (E/P/A sites, tRNA + anticodon, polypeptide chain)
 */
export default function ProteinSynthesisStage({
  codingSeq,
  templateSeq,
  mrnaSeq,
  translation,
  transcribedCount,
  translatedCodonCount,
  stage, // 'idle' | 'transcription' | 'translation' | 'done'
}) {
  const n = codingSeq.length;
  // Adaptive horizontal spacing so sequences from 6 to 45 bases fit crisply in viewBox 680x440
  const marginX = 56;
  const usableW = 680 - marginX * 2;
  const stepX = Math.min(26, usableW / Math.max(n, 1));
  const startX = (680 - (n - 1) * stepX) / 2;
  const fontSize = stepX < 18 ? 9.5 : 11.5;

  const polIdx = Math.max(0, Math.min(n - 1, transcribedCount > 0 ? transcribedCount - 1 : 0));
  const polX = startX + polIdx * stepX;
  const bubbleActive = stage === 'transcription' || (transcribedCount > 0 && transcribedCount < n);

  // Translation state
  const activeCodonList = translation.codons;
  const currentCodonIdx = Math.min(
    Math.max(0, activeCodonList.length - 1),
    Math.max(0, translatedCodonCount - 1),
  );
  const currentCodon = translatedCodonCount > 0 ? activeCodonList[currentCodonIdx] : null;
  const prevCodon = translatedCodonCount > 1 ? activeCodonList[currentCodonIdx - 1] : null;

  const builtPeptide = [];
  for (let i = 0; i < Math.min(translatedCodonCount, activeCodonList.length); i += 1) {
    const c = activeCodonList[i];
    if (!c.active) break;
    if (c.isStop) break;
    builtPeptide.push(c);
  }

  const riboHitStop = Boolean(currentCodon && currentCodon.isStop && currentCodon.active);
  const showRibosome = stage === 'translation' || stage === 'done';

  // Center X of ribosome aligned near current codon on mRNA strip
  const riboNtCenter = currentCodon ? currentCodon.ntStart + 1 : translation.hasStart ? translation.startIndex + 1 : 1;
  const riboX = Math.max(125, Math.min(555, startX + riboNtCenter * stepX));

  return (
    <svg viewBox="0 0 680 440" className="sim-canvas h-auto w-full select-none" role="img" aria-label="แบบจำลองการถอดรหัสและการแปลรหัสโปรตีน">
      <defs>
        <linearGradient id="nucZone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#13234d" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#081330" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id="riboLarge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="riboSmall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#0e7490" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="680" height="440" fill="#040918" />

      {/* =========================================================
          TOP ZONE: NUCLEUS — TRANSCRIPTION (DNA -> mRNA)
      ========================================================= */}
      <rect x="12" y="10" width="656" height="186" rx="14" fill="url(#nucZone)" stroke="rgba(167,139,250,0.3)" strokeDasharray="6 4" />
      <text x="26" y="30" fill="#c4b5fd" fontSize="11.5" fontWeight="700">
        1. นิวเคลียส — การถอดรหัส (Transcription: DNA → mRNA)
      </text>
      <text x="652" y="30" textAnchor="end" fill="#94a3b8" fontSize="10.5">
        RNA Polymerase สังเคราะห์ mRNA ทิศ 5&apos; → 3&apos;
      </text>

      {/* RNA Polymerase halo & enzyme blob */}
      {transcribedCount > 0 && (
        <g transform={`translate(${polX}, 102)`}>
          <ellipse
            cx="0"
            cy="0"
            rx={Math.max(30, stepX * 1.9)}
            ry="44"
            fill="rgba(167,139,250,0.16)"
            stroke="#a78bfa"
            strokeWidth="1.6"
            strokeDasharray={bubbleActive ? 'none' : '4 3'}
          />
          <text x="0" y="-49" textAnchor="middle" fill="#ddd6fe" fontSize="9.5" fontWeight="600">
            RNA Polymerase
          </text>
        </g>
      )}

      {/* Polarity Labels for DNA & mRNA */}
      <text x="20" y="69" fill="#38bdf8" fontSize="10" fontWeight="700">5&apos;</text>
      <text x="660" y="69" textAnchor="end" fill="#38bdf8" fontSize="10" fontWeight="700">3&apos;</text>
      <text x="20" y="128" fill="#818cf8" fontSize="10" fontWeight="700">3&apos;</text>
      <text x="660" y="128" textAnchor="end" fill="#818cf8" fontSize="10" fontWeight="700">5&apos;</text>

      <text x="28" y="53" fill="#7dd3fc" fontSize="9">สายรหัส (Coding)</text>
      <text x="28" y="146" fill="#a5b4fc" fontSize="9">สายแม่แบบ (Template)</text>

      {/* DNA Backbones (opening slightly around RNA Polymerase bubble) */}
      <path
        d={Array.from({ length: n }, (_, i) => {
          const x = startX + i * stepX;
          const dist = Math.abs(i - polIdx);
          const lift = bubbleActive && dist < 3.5 ? (1 - dist / 3.5) * 14 : 0;
          return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(66 - lift).toFixed(1)}`;
        }).join(' ')}
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.4"
        opacity="0.7"
      />
      <path
        d={Array.from({ length: n }, (_, i) => {
          const x = startX + i * stepX;
          const dist = Math.abs(i - polIdx);
          const drop = bubbleActive && dist < 3.5 ? (1 - dist / 3.5) * 10 : 0;
          return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(124 + drop).toFixed(1)}`;
        }).join(' ')}
        fill="none"
        stroke="#818cf8"
        strokeWidth="2.4"
        opacity="0.7"
      />

      {/* Base letters on Coding & Template strands + synthesized mRNA */}
      {Array.from({ length: n }, (_, i) => {
        const x = startX + i * stepX;
        const cBase = codingSeq[i];
        const tBase = templateSeq[i];
        const mBase = mrnaSeq[i];
        const dist = Math.abs(i - polIdx);
        const lift = bubbleActive && dist < 3.5 ? (1 - dist / 3.5) * 14 : 0;
        const drop = bubbleActive && dist < 3.5 ? (1 - dist / 3.5) * 10 : 0;
        const isDoneBase = i < transcribedCount;
        const isCurrentBase = bubbleActive && i === transcribedCount - 1;

        return (
          <g key={`nt-${i}`}>
            {/* Hydrogen bond when duplex closed */}
            {(!bubbleActive || dist >= 2.8) && (
              <line x1={x} y1={74 - lift} x2={x} y2={114 + drop} stroke="rgba(148,178,255,0.22)" strokeWidth="1" strokeDasharray="2 2" />
            )}

            {/* Coding strand base */}
            <rect
              x={x - stepX * 0.36}
              y={58 - lift}
              width={stepX * 0.72}
              height={16}
              rx="4"
              fill="#071029"
              stroke={BASE_COLORS[cBase]}
              strokeOpacity="0.6"
              strokeWidth="1"
            />
            <text x={x} y={69.5 - lift} textAnchor="middle" fill={BASE_COLORS[cBase]} fontSize={fontSize} fontWeight="700">
              {cBase}
            </text>

            {/* Template strand base */}
            <rect
              x={x - stepX * 0.36}
              y={116 + drop}
              width={stepX * 0.72}
              height={16}
              rx="4"
              fill={isCurrentBase ? 'rgba(167,139,250,0.28)' : '#071029'}
              stroke={BASE_COLORS[tBase]}
              strokeOpacity={isCurrentBase ? 1 : 0.65}
              strokeWidth={isCurrentBase ? 1.6 : 1}
            />
            <text x={x} y={127.5 + drop} textAnchor="middle" fill={BASE_COLORS[tBase]} fontSize={fontSize} fontWeight="700">
              {tBase}
            </text>

            {/* Newly synthesized mRNA base emerging between template and bottom of nucleus */}
            {isDoneBase && (
              <g>
                {isCurrentBase && (
                  <line x1={x} y1={132 + drop} x2={x} y2={157} stroke="#f472b6" strokeWidth="1.4" strokeDasharray="2 2" />
                )}
                <rect
                  x={x - stepX * 0.38}
                  y={159}
                  width={stepX * 0.76}
                  height={18}
                  rx="4"
                  fill={mBase === 'U' ? 'rgba(244,114,182,0.24)' : 'rgba(14,29,69,0.9)'}
                  stroke={BASE_COLORS[mBase]}
                  strokeWidth={isCurrentBase ? 1.8 : 1.1}
                />
                <text x={x} y={171.5} textAnchor="middle" fill={BASE_COLORS[mBase]} fontSize={fontSize} fontWeight="700">
                  {mBase}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {transcribedCount > 0 && (
        <>
          <text x="20" y="172" fill="#f472b6" fontSize="10" fontWeight="700">mRNA 5&apos;</text>
          <text x="660" y="172" textAnchor="end" fill="#f472b6" fontSize="10" fontWeight="700">3&apos;</text>
        </>
      )}

      {/* Nuclear pore arrow connecting Transcription -> Translation */}
      <g opacity={transcribedCount >= n ? 1 : 0.3}>
        <line x1="340" y1="196" x2="340" y2="216" stroke="#22d3ee" strokeWidth="2" strokeDasharray="3 2" />
        <polygon points="335,213 345,213 340,221" fill="#22d3ee" />
        <text x="352" y="212" fill="#67e8f9" fontSize="9.5">mRNA เคลื่อนผ่านรูเยื่อหุ้มนิวเคลียสสู่ไรโบโซม</text>
      </g>

      {/* =========================================================
          BOTTOM ZONE: CYTOPLASM — TRANSLATION (mRNA -> Polypeptide)
      ========================================================= */}
      <rect x="12" y="222" width="656" height="208" rx="14" fill="rgba(7,16,41,0.85)" stroke="rgba(52,211,153,0.28)" />
      <text x="26" y="242" fill="#6ee7b7" fontSize="11.5" fontWeight="700">
        2. ไซโทพลาสซึม — การแปลรหัสที่ไรโบโซม (Translation: mRNA → Polypeptide)
      </text>

      {/* Ribosome Large & Small Subunits */}
      {showRibosome && (
        <g transform={`translate(${riboX}, 338)`}>
          {/* Large subunit (top dome with E, P, A sites) */}
          <path
            d="M -88 -8 C -92 -78, 92 -78, 88 -8 Z"
            fill="url(#riboLarge)"
            stroke="#60a5fa"
            strokeWidth="1.6"
          />
          {/* E, P, A site pockets */}
          {[
            { label: 'E', dx: -48 },
            { label: 'P', dx: 0 },
            { label: 'A', dx: 48 },
          ].map((site) => (
            <g key={site.label} transform={`translate(${site.dx}, -36)`}>
              <rect x="-18" y="-22" width="36" height="44" rx="8" fill="rgba(4,9,24,0.45)" stroke="rgba(148,178,255,0.25)" />
              <text x="0" y="-27" textAnchor="middle" fill="#93c5fd" fontSize="9.5" fontWeight="700">
                {site.label}
              </text>
            </g>
          ))}

          {/* Small subunit (bottom cradle) */}
          <rect x="-78" y="14" width="156" height="28" rx="14" fill="url(#riboSmall)" stroke="#22d3ee" strokeWidth="1.5" />
          <text x="0" y="32" textAnchor="middle" fill="#cffafe" fontSize="9.5" fontWeight="600">
            ไรโบโซม (Ribosome)
          </text>

          {/* Exiting / P-site tRNA (previous codon if available) */}
          {prevCodon && !prevCodon.isStop && (
            <g transform="translate(-48, -32)" opacity="0.55">
              <rect x="-15" y="-14" width="30" height="26" rx="6" fill="rgba(148,163,184,0.2)" stroke="#94a3b8" strokeWidth="1.1" />
              <text x="0" y="-1" textAnchor="middle" fill="#cbd5e1" fontSize="8">tRNA</text>
              <text x="0" y="9" textAnchor="middle" fill="#e2e8f0" fontSize="8.5" fontWeight="700">
                {prevCodon.anticodon}
              </text>
            </g>
          )}

          {/* Active P/A-site tRNA carrying current amino acid OR Release Factor on STOP */}
          {currentCodon && currentCodon.active && !riboHitStop && (
            <g transform="translate(0, -32)">
              {/* tRNA L-shape / clover body */}
              <rect
                x="-17"
                y="-18"
                width="34"
                height="32"
                rx="7"
                fill="rgba(52,211,153,0.2)"
                stroke="#34d399"
                strokeWidth="1.6"
              />
              <text x="0" y="-5" textAnchor="middle" fill="#a7f3d0" fontSize="8" fontWeight="600">
                tRNA
              </text>
              {/* Anticodon loop */}
              <text x="0" y="9" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700">
                {currentCodon.anticodon}
              </text>
              {/* Stem up to Amino Acid bead */}
              <line x1="0" y1="-18" x2="0" y2="-32" stroke="#34d399" strokeWidth="1.8" />
              <circle
                cx="0"
                cy="-42"
                r="13"
                fill={AMINO_ACID_GROUPS[currentCodon.aa.group]?.color || '#34d399'}
                stroke="#040918"
                strokeWidth="1.5"
              />
              <text x="0" y="-38.5" textAnchor="middle" fill="#040918" fontSize="9" fontWeight="800">
                {currentCodon.aa.code}
              </text>
            </g>
          )}

          {riboHitStop && (
            <g transform="translate(48, -32)">
              <rect x="-26" y="-18" width="52" height="32" rx="8" fill="rgba(244,63,94,0.25)" stroke="#f43f5e" strokeWidth="1.6" />
              <text x="0" y="-3" textAnchor="middle" fill="#fda4af" fontSize="8.5" fontWeight="700">Release</text>
              <text x="0" y="9" textAnchor="middle" fill="#fecdd3" fontSize="8.5" fontWeight="700">Factor</text>
            </g>
          )}
        </g>
      )}

      {/* mRNA Strand threaded across ribosome in Cytoplasm */}
      {transcribedCount >= n ? (
        <g>
          <line x1={startX - 14} y1="340" x2={startX + (n - 1) * stepX + 14} y2="340" stroke="#f472b6" strokeWidth="2.4" opacity="0.6" />
          <text x="20" y="344" fill="#f472b6" fontSize="10" fontWeight="700">5&apos;</text>
          <text x="660" y="344" textAnchor="end" fill="#f472b6" fontSize="10" fontWeight="700">3&apos;</text>

          {/* Codon bracket groups */}
          {activeCodonList.map((c, ci) => {
            const x1 = startX + c.ntStart * stepX - stepX * 0.42;
            const w = stepX * 2.84;
            const isActive = translatedCodonCount > 0 && ci === currentCodonIdx && showRibosome;
            return (
              <g key={`cgrp-${ci}`}>
                <rect
                  x={x1}
                  y="328"
                  width={w}
                  height="24"
                  rx="5"
                  fill={isActive ? 'rgba(34,211,238,0.22)' : 'rgba(7,16,41,0.85)'}
                  stroke={isActive ? '#22d3ee' : c.isStop ? '#f43f5e' : c.isStart ? '#34d399' : 'rgba(148,178,255,0.25)'}
                  strokeWidth={isActive ? 1.8 : 1}
                />
                <text
                  x={x1 + w / 2}
                  y="364"
                  textAnchor="middle"
                  fill={c.isStop ? '#fda4af' : c.isStart ? '#6ee7b7' : '#94a3b8'}
                  fontSize="8.5"
                  fontWeight={isActive || c.isStart || c.isStop ? '700' : '500'}
                >
                  {c.aa.code}
                </text>
              </g>
            );
          })}

          {/* Individual mRNA base letters */}
          {mrnaSeq.split('').map((b, i) => {
            const x = startX + i * stepX;
            return (
              <text key={`mb-${i}`} x={x} y="344" textAnchor="middle" fill={BASE_COLORS[b]} fontSize={fontSize} fontWeight="700">
                {b}
              </text>
            );
          })}
        </g>
      ) : (
        <text x="340" y="342" textAnchor="middle" fill="#64748b" fontSize="12">
          รอการถอดรหัส mRNA ในนิวเคลียสให้เสร็จสมบูรณ์ก่อนเริ่มแปลรหัส...
        </text>
      )}

      {/* Growing / Released Polypeptide Chain Banner at Top of Cytoplasm Zone */}
      <g transform="translate(26, 254)">
        <text x="0" y="10" fill="#94a3b8" fontSize="10" fontWeight="600">
          สายโพลีเพปไทด์ที่สังเคราะห์ได้ (Polypeptide Chain):
        </text>
        {builtPeptide.length === 0 ? (
          <text x="235" y="10" fill="#64748b" fontSize="10">
            {translation.hasStart ? 'ยังไม่มีกรดอะมิโน' : 'ไม่พบรหัสเริ่มต้น AUG ใน mRNA'}
          </text>
        ) : (
          <g transform="translate(0, 28)">
            {builtPeptide.map((item, idx) => {
              const bx = 18 + idx * 46;
              const col = AMINO_ACID_GROUPS[item.aa.group]?.color || '#34d399';
              return (
                <g key={`pp-${idx}`}>
                  {idx > 0 && (
                    <line x1={bx - 28} y1="0" x2={bx - 16} y2="0" stroke="#cbd5e1" strokeWidth="2.2" />
                  )}
                  <circle cx={bx} cy="0" r="15" fill={col} stroke="#040918" strokeWidth="1.6" />
                  <text x={bx} y="3.5" textAnchor="middle" fill="#040918" fontSize="9.5" fontWeight="800">
                    {item.aa.code}
                  </text>
                </g>
              );
            })}
            {riboHitStop && (
              <g transform={`translate(${18 + builtPeptide.length * 46}, 0)`}>
                <rect x="-14" y="-11" width="66" height="22" rx="11" fill="rgba(52,211,153,0.18)" stroke="#34d399" />
                <text x="19" y="3.5" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="700">
                  ปล่อยสายโปรตีน!
                </text>
              </g>
            )}
          </g>
        )}
      </g>
    </svg>
  );
}
