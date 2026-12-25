import { useMemo, useState } from 'react';
import { Search, X, Layers, Flame, Zap, Magnet, CircleDot } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import MathTex from '../../components/ui/MathTex.jsx';
import RichText from '../../components/ui/RichText.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import {
  ELEMENTS,
  ELEMENT_BY_Z,
  ELEMENT_CATEGORIES,
  getElectronConfiguration,
} from '../../lib/chemSims/elements.js';

const COLOR_MODES = [
  { id: 'category', label: 'หมวดหมู่ธาตุ', icon: Layers },
  { id: 'radius', label: 'รัศมีอะตอม', icon: CircleDot },
  { id: 'ie1', label: 'IE₁', icon: Zap },
  { id: 'en', label: 'EN (Pauling)', icon: Magnet },
  { id: 'mp', label: 'จุดหลอมเหลว', icon: Flame },
];

const PROPERTY_META = {
  radius: {
    title: 'รัศมีอะตอม (Atomic Radius)',
    unit: 'pm',
    min: 31,
    max: 298,
    lowColor: [56, 189, 248],
    highColor: [244, 63, 94],
    trendSummary:
      '• **ตามคาบ (ซ้าย → ขวา): รัศมีอะตอมลดลง** เพราะจำนวนโปรตอนเพิ่มขึ้นทำให้ประจุนิวเคลียสสุทธิ ($Z_{\\text{eff}}$) ดึงดูดอิเล็กตรอนในระดับชั้นเดียวกันเข้ามาใกล้ขึ้น\n• **ตามหมู่ (บน → ล่าง): รัศมีอะตอมเพิ่มขึ้น** เพราะจำนวนระดับพลังงานหลัก ($n$) เพิ่มขึ้น อิเล็กตรอนชั้นนอกอยู่ห่างจากนิวเคลียสมากขึ้น',
  },
  ie1: {
    title: 'พลังงานไอออไนเซชันลำดับที่ 1 (1st Ionization Energy, IE₁)',
    unit: 'kJ/mol',
    min: 376,
    max: 2372,
    lowColor: [59, 130, 246],
    highColor: [250, 204, 21],
    trendSummary:
      '• **ตามคาบ (ซ้าย → ขวา): $\\mathrm{IE_1}$ มีแนวโน้มเพิ่มขึ้น** เพราะอะตอมเล็กลงและนิวเคลียสดึงดูดเวเลนซ์อิเล็กตรอนแน่นขึ้น จึงดึงออกยาก\n• **ตามหมู่ (บน → ล่าง): $\\mathrm{IE_1}$ ลดลง** เพราะอิเล็กตรอนชั้นนอกอยู่ไกลนิวเคลียสและถูกบดบัง (shielding) มากขึ้น\n• **ข้อยกเว้นสำคัญ:** $\\mathrm{Be > B}$ และ $\\mathrm{N > O}$ เนื่องจากออร์บิทัลที่บรรจุเต็ม ($2s^2$) และบรรจุครึ่ง ($2p^3$) มีความเสถียรสูงเป็นพิเศษ',
  },
  en: {
    title: 'อิเล็กโทรเนกาติวิตี (Pauling Electronegativity, EN)',
    unit: '',
    min: 0.70,
    max: 3.98,
    lowColor: [52, 211, 153],
    highColor: [192, 132, 252],
    trendSummary:
      '• **ตามคาบ (ซ้าย → ขวา): EN เพิ่มขึ้น** โดยฟลูออรีน ($\\mathrm{F = 3.98}$) มีค่าสูงที่สุดในตารางธาตุ เพราะขนาดเล็กและต้องการรับอิเล็กตรอนอีกเพียง 1 ตัว\n• **ตามหมู่ (บน → ล่าง): EN ลดลง** เพราะอะตอมใหญ่ขึ้น แรงดึงดูดคู่อิเล็กตรอนที่ใช้ร่วมพันธะจึงลดลง\n• **หมายเหตุ:** แก๊สมีสกุลส่วนใหญ่ (He, Ne, Ar) ไม่ค่อยสร้างพันธะเคมี จึงไม่มีค่า EN ตามสเกลพอลิง',
  },
  mp: {
    title: 'จุดหลอมเหลว (Melting Point)',
    unit: '°C',
    min: -272,
    max: 3550,
    lowColor: [56, 189, 248],
    highColor: [249, 115, 22],
    trendSummary:
      '• **โลหะแทรนซิชันและโครงผลึกร่างตาข่าย** เช่น คาร์บอน ($3550\\,^\\circ\\mathrm{C}$ แบบระเหิด) และทังสเตน ($\\mathrm{W}, 3422\\,^\\circ\\mathrm{C}$) มีจุดหลอมเหลวสูงมากเพราะพันธะโคเวเลนต์ร่างตาข่ายหรือพันธะโลหะแข็งแรง\n• **อโลหะโมเลกุลและแก๊สมีสกุล** มีแรงยึดเหนี่ยวระหว่างโมเลกุลแบบแวนเดอร์วาลส์อ่อนมาก จุดหลอมเหลวจึงต่ำมาก (ติดลบ)\n• **โลหะหมู่ 1 (แอลคาไล)** มีจุดหลอมเหลวลดลงจากบนลงล่าง (Li 180.5 °C → Cs 28.5 °C)',
  },
};

function interpolateHeatmap(val, meta) {
  if (val == null) {
    return {
      bg: 'rgba(15, 23, 42, 0.55)',
      border: 'rgba(148, 163, 184, 0.16)',
      text: '#64748b',
    };
  }
  const t = Math.max(0, Math.min(1, (val - meta.min) / (meta.max - meta.min)));
  // 3-stop plasma-like gradient: low -> cyan/violet mid -> high
  const mid = [139, 92, 246];
  let r, g, b;
  if (t < 0.5) {
    const u = t * 2;
    r = Math.round(meta.lowColor[0] + (mid[0] - meta.lowColor[0]) * u);
    g = Math.round(meta.lowColor[1] + (mid[1] - meta.lowColor[1]) * u);
    b = Math.round(meta.lowColor[2] + (mid[2] - meta.lowColor[2]) * u);
  } else {
    const u = (t - 0.5) * 2;
    r = Math.round(mid[0] + (meta.highColor[0] - mid[0]) * u);
    g = Math.round(mid[1] + (meta.highColor[1] - mid[1]) * u);
    b = Math.round(mid[2] + (meta.highColor[2] - mid[2]) * u);
  }
  return {
    bg: `rgba(${r}, ${g}, ${b}, ${(0.18 + t * 0.42).toFixed(2)})`,
    border: `rgba(${r}, ${g}, ${b}, ${(0.45 + t * 0.45).toFixed(2)})`,
    text: '#f8fafc',
  };
}

function formatPropValue(mode, val) {
  if (val == null) return '—';
  if (mode === 'en') return val.toFixed(2);
  if (mode === 'mp') return val >= 1000 ? Math.round(val) : val.toFixed(0);
  return Math.round(val);
}

/**
 * Map an element to its (gridRow, gridCol) on the 18-column periodic table.
 * Row 1..7 = main periods; Row 9 = Lanthanides (57–71); Row 10 = Actinides (89–103).
 */
function getGridPosition(el) {
  if (el.z >= 57 && el.z <= 71) {
    return { row: 9, col: 4 + (el.z - 57) };
  }
  if (el.z >= 89 && el.z <= 103) {
    return { row: 10, col: 4 + (el.z - 89) };
  }
  return { row: el.period, col: el.group };
}

export default function PeriodicTable() {
  const [selectedZ, setSelectedZ] = useState(6); // Carbon default
  const [colorMode, setColorMode] = useState('category');
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [query, setQuery] = useState('');

  const selected = ELEMENT_BY_Z[selectedZ] || ELEMENTS[0];
  const selectedConfig = useMemo(() => getElectronConfiguration(selected.z, selected.z), [selected.z]);
  const selectedCat = ELEMENT_CATEGORIES[selected.category];

  const trimmedQuery = query.trim().toLowerCase();

  const matchesElement = (el) => {
    if (categoryFilter && colorMode === 'category' && el.category !== categoryFilter) {
      return false;
    }
    if (!trimmedQuery) return true;
    return (
      String(el.z) === trimmedQuery ||
      el.symbol.toLowerCase().includes(trimmedQuery) ||
      el.nameEn.toLowerCase().includes(trimmedQuery) ||
      el.nameTh.toLowerCase().includes(trimmedQuery)
    );
  };

  const activeMeta = colorMode !== 'category' ? PROPERTY_META[colorMode] : null;

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Color Mode Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={COLOR_MODES}
          value={colorMode}
          onChange={(v) => {
            setColorMode(v);
            if (v !== 'category') setCategoryFilter(null);
          }}
        />
        <div className="relative w-full sm:w-64">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="input pl-9 pr-8 py-1.5 text-sm"
            placeholder="ค้นหาธาตุ (เช่น Na, โซเดียม, 11)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="ค้นหาธาตุ"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              aria-label="ล้างคำค้นหา"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Chips OR Heatmap Legend */}
      <div className="card px-3.5 py-2.5">
        {colorMode === 'category' ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter(null)}
              className={`chip cursor-pointer transition ${!categoryFilter ? 'chip-active' : 'hover:text-white'}`}
            >
              ทั้งหมด (118)
            </button>
            {Object.entries(ELEMENT_CATEGORIES).map(([key, info]) => {
              const active = categoryFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategoryFilter(active ? null : key)}
                  className="chip cursor-pointer transition"
                  style={
                    active
                      ? { background: info.bg, borderColor: info.color, color: '#fff' }
                      : { borderColor: 'rgba(148,178,255,0.14)' }
                  }
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: info.color }} />
                  {info.labelTh}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-medium text-white">
              แผนที่ความร้อน: {activeMeta.title}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="tabular-nums text-slate-400">
                  ต่ำ ({activeMeta.min}{activeMeta.unit ? ` ${activeMeta.unit}` : ''})
                </span>
                <div
                  className="h-2.5 w-32 rounded-full border border-white/15"
                  style={{
                    background: `linear-gradient(90deg, rgb(${activeMeta.lowColor.join(',')}), rgb(139,92,246), rgb(${activeMeta.highColor.join(',')}))`,
                  }}
                />
                <span className="tabular-nums text-slate-400">
                  สูง ({activeMeta.max}{activeMeta.unit ? ` ${activeMeta.unit}` : ''})
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-400">
                <span className="inline-block h-3 w-3 rounded border border-slate-600 bg-slate-900" />
                ไม่มีข้อมูล
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Periodic Table (left) + Element Detail Panel (right 340px) */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Periodic Table with Horizontal Scroll Wrapper */}
        <div className="card p-3 sm:p-4 overflow-hidden">
          <div className="overflow-x-auto pb-2">
            <div
              className="grid gap-1"
              style={{
                minWidth: '830px',
                gridTemplateColumns: '24px repeat(18, minmax(42px, 1fr))',
              }}
            >
              {/* Group headers (1..18) */}
              <div style={{ gridRow: 1, gridColumn: 1 }} />
              {Array.from({ length: 18 }, (_, i) => (
                <div
                  key={`g-${i + 1}`}
                  style={{ gridRow: 1, gridColumn: i + 2 }}
                  className="pb-1 text-center font-display text-[10px] font-semibold text-slate-400"
                >
                  {i + 1}
                </div>
              ))}

              {/* Period numbers (1..7) */}
              {Array.from({ length: 7 }, (_, pIdx) => (
                <div
                  key={`p-${pIdx + 1}`}
                  style={{ gridRow: pIdx + 2, gridColumn: 1 }}
                  className="flex items-center justify-center font-display text-[10px] font-semibold text-slate-500"
                >
                  {pIdx + 1}
                </div>
              ))}

              {/* Placeholder cells for Lanthanides (57–71) and Actinides (89–103) */}
              <div
                style={{ gridRow: 7, gridColumn: 4 }}
                className="flex flex-col items-center justify-center rounded-md border border-dashed border-pink-400/35 bg-pink-400/5 text-center text-[9px] text-pink-200/80"
              >
                <span>57–71</span>
                <span>La–Lu</span>
              </div>
              <div
                style={{ gridRow: 8, gridColumn: 4 }}
                className="flex flex-col items-center justify-center rounded-md border border-dashed border-fuchsia-400/35 bg-fuchsia-400/5 text-center text-[9px] text-fuchsia-200/80"
              >
                <span>89–103</span>
                <span>Ac–Lr</span>
              </div>

              {/* Gap row between main table and f-block */}
              <div style={{ gridRow: 9, gridColumn: '1 / -1' }} className="h-2.5" />

              {/* Lanthanide / Actinide row labels */}
              <div
                style={{ gridRow: 10, gridColumn: '2 / 5' }}
                className="flex items-center justify-end pr-2 text-[10px] font-medium text-pink-300/80"
              >
                แลนทาไนด์ (57–71)
              </div>
              <div
                style={{ gridRow: 11, gridColumn: '2 / 5' }}
                className="flex items-center justify-end pr-2 text-[10px] font-medium text-fuchsia-300/80"
              >
                แอกทิไนด์ (89–103)
              </div>

              {/* All 118 Element Cells */}
              {ELEMENTS.map((el) => {
                const { row, col } = getGridPosition(el);
                // Shift rows by +1 for group header row (and +1 extra for f-block rows already at 9,10 -> 10,11)
                const gridRow = row >= 9 ? row + 1 : row + 1;
                const gridCol = col + 1; // +1 for period column
                const matched = matchesElement(el);
                const isSelected = el.z === selectedZ;

                let cellStyle;
                if (colorMode === 'category') {
                  const cat = ELEMENT_CATEGORIES[el.category];
                  cellStyle = {
                    background: cat.bg,
                    borderColor: isSelected ? '#ffffff' : cat.border,
                    color: '#f8fafc',
                  };
                } else {
                  const heat = interpolateHeatmap(el[colorMode], activeMeta);
                  cellStyle = {
                    background: heat.bg,
                    borderColor: isSelected ? '#ffffff' : heat.border,
                    color: heat.text,
                  };
                }

                return (
                  <button
                    key={el.z}
                    type="button"
                    onClick={() => setSelectedZ(el.z)}
                    style={{
                      gridRow,
                      gridColumn: gridCol,
                      ...cellStyle,
                    }}
                    title={`${el.z} ${el.symbol} — ${el.nameTh} (${el.nameEn})`}
                    className={`group relative flex h-[48px] flex-col items-center justify-between rounded-md border px-0.5 py-0.5 text-center transition duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-accent-cyan ${
                      isSelected ? 'z-10 scale-105 ring-2 ring-accent-cyan shadow-lg' : 'hover:z-10 hover:scale-105'
                    } ${matched ? 'opacity-100' : 'opacity-20'}`}
                  >
                    <span className="self-start pl-0.5 text-[8.5px] leading-none text-slate-300/90 tabular-nums">
                      {el.z}
                    </span>
                    <span className="font-display text-xs font-bold leading-none">
                      {el.symbol}
                    </span>
                    <span className="max-w-full truncate text-[8px] leading-none text-slate-200/80 tabular-nums">
                      {colorMode === 'category'
                        ? el.mass.toFixed(el.mass < 10 ? 2 : 1)
                        : formatPropValue(colorMode, el[colorMode])}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            * บนหน้าจอขนาดเล็กสามารถเลื่อนตารางซ้าย–ขวาได้ · คลิกที่ธาตุใดก็ได้เพื่อดูข้อมูลเชิงลึกด้านขวา
          </p>
        </div>

        {/* Right Column: Selected Element Detail Panel */}
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-start gap-3">
            <div
              className="flex h-20 w-20 shrink-0 flex-col items-center justify-between rounded-2xl border-2 p-2 text-center"
              style={{ background: selectedCat.bg, borderColor: selectedCat.color }}
            >
              <span className="self-start text-xs font-semibold text-slate-200 tabular-nums">{selected.z}</span>
              <span className="font-display text-3xl font-bold leading-none text-white">{selected.symbol}</span>
              <span className="text-[10px] text-slate-200 tabular-nums">{selected.mass}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-lg font-bold text-white">{selected.nameTh}</div>
              <div className="text-xs text-slate-400">{selected.nameEn}</div>
              <span
                className="chip mt-2"
                style={{ background: selectedCat.bg, borderColor: selectedCat.border, color: '#fff' }}
              >
                {selectedCat.labelTh}
              </span>
            </div>
          </div>

          {/* Core Atomic Metadata */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="stat px-2 py-1.5">
              <div className="stat-label">เลขอะตอม</div>
              <div className="font-display text-base font-bold text-white">{selected.z}</div>
            </div>
            <div className="stat px-2 py-1.5">
              <div className="stat-label">หมู่ / คาบ</div>
              <div className="font-display text-base font-bold text-white">
                {selected.group ?? 'f'} / {selected.period}
              </div>
            </div>
            <div className="stat px-2 py-1.5">
              <div className="stat-label">มวลอะตอม</div>
              <div className="font-display text-base font-bold text-white tabular-nums">{selected.mass}</div>
            </div>
          </div>

          {/* Electron Configuration */}
          <div className="panel p-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">การจัดเรียงอิเล็กตรอน</div>
            <div className="mt-1 overflow-x-auto text-sm">
              <MathTex tex={selectedConfig.shortTex} />
            </div>
            {selectedConfig.shortTex !== selectedConfig.fullTex && (
              <div className="mt-1 overflow-x-auto text-[11px] text-slate-400">
                เต็ม: <MathTex tex={selectedConfig.fullTex} />
              </div>
            )}
            <div className="mt-1.5 text-xs text-cyan-300">
              ระดับพลังงานหลัก: {selectedConfig.shells.join(', ')}
            </div>
          </div>

          {/* Properties with Relative Bars */}
          <div className="panel space-y-3 p-3">
            <div className="text-xs font-semibold text-white">สมบัติทางกายภาพและเคมี</div>
            {[
              { key: 'radius', label: 'รัศมีอะตอม (Atomic radius)', unit: 'pm', color: '#f43f5e' },
              { key: 'ie1', label: 'พลังงานไอออไนเซชันที่ 1 (IE₁)', unit: 'kJ/mol', color: '#facc15' },
              { key: 'en', label: 'อิเล็กโทรเนกาติวิตี (Pauling EN)', unit: '', color: '#c084fc' },
              { key: 'mp', label: 'จุดหลอมเหลว (Melting point)', unit: '°C', color: '#fb923c' },
            ].map((prop) => {
              const val = selected[prop.key];
              const meta = PROPERTY_META[prop.key];
              const pct = val == null ? 0 : ((val - meta.min) / (meta.max - meta.min)) * 100;
              return (
                <div key={prop.key}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-slate-400">{prop.label}</span>
                    <span className={`font-display font-semibold tabular-nums ${val == null ? 'text-slate-500' : 'text-white'}`}>
                      {val == null ? 'ไม่มีข้อมูล' : `${val}${prop.unit ? ` ${prop.unit}` : ''}`}
                    </span>
                  </div>
                  {val != null && <ProgressBar value={pct} color={prop.color} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dynamic Trend Explanation Card */}
      <div className="card p-5 prose-sci">
        <h3 className="mb-2 text-base font-semibold text-white">
          {colorMode === 'category'
            ? 'โครงสร้างและแนวโน้มของตารางธาตุ (Periodic Table Overview)'
            : `แนวโน้มของ${activeMeta.title}`}
        </h3>
        {colorMode === 'category' ? (
          <>
            <RichText
              as="p"
              text="• ตารางธาตุจัดเรียงธาตุทั้ง 118 ชนิดตาม **เลขอะตอม ($Z$)** ที่เพิ่มขึ้น แบ่งเป็น **18 หมู่ (แนวตั้ง)** ซึ่งธาตุในหมู่เดียวกันมักมีเวเลนซ์อิเล็กตรอนเท่ากันและมีสมบัติเคมีคล้ายคลึงกัน และ **7 คาบ (แนวนอน)** ซึ่งแสดงจำนวนระดับพลังงานหลัก ($n$)"
            />
            <RichText
              as="p"
              text="• ลองสลับแท็บด้านบนเป็น **รัศมีอะตอม, $\\mathrm{IE_1}$, $\\mathrm{EN}$** หรือ **จุดหลอมเหลว** เพื่อดูแผนที่ความร้อน (Heatmap) เปรียบเทียบแนวโน้มข้ามคาบและลงหมู่ได้อย่างชัดเจน"
            />
          </>
        ) : (
          activeMeta.trendSummary.split('\n').map((line, idx) => (
            <RichText key={idx} as="p" text={line} />
          ))
        )}
      </div>
    </div>
  );
}
