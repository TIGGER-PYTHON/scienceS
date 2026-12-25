import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { RotateCw, Eye, Compass, Tag, Triangle } from 'lucide-react';
import StatGrid from '../../components/ui/StatGrid.jsx';
import InfoPanel from '../../components/ui/InfoPanel.jsx';
import MathTex from '../../components/ui/MathTex.jsx';
import RichText from '../../components/ui/RichText.jsx';
import { MOLECULES, MOLECULE_BY_ID, CPK_ATOMS } from '../../lib/chemSims/molecules.js';
import MoleculeScene3D from './parts/MoleculeScene3D.jsx';

export default function MoleculeViewer3D() {
  const [molId, setMolId] = useState('H2O');
  const [showLonePairs, setShowLonePairs] = useState(true);
  const [showDipole, setShowDipole] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showAngle, setShowAngle] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedPart, setSelectedPart] = useState(null);

  const molecule = MOLECULE_BY_ID[molId] || MOLECULES[0];

  // Unique elements in current molecule for CPK color key
  const uniqueElements = [...new Set(molecule.atoms.map((a) => a.el))];

  const handleSelectMolecule = (id) => {
    setMolId(id);
    setSelectedPart(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: 3D R3F Canvas + Stats */}
        <div className="space-y-4">
          <div className="card overflow-hidden p-3 sm:p-4">
            {/* Header overlay row */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl border border-accent-purple/40 bg-accent-purple/15 px-3 py-1 text-lg">
                  <MathTex tex={molecule.tex} />
                </div>
                <div>
                  <div className="text-base font-semibold text-white">
                    {molecule.nameTh} ({molecule.nameEn})
                  </div>
                  <div className="text-xs text-slate-400">
                    รูปร่างโมเลกุล: <span className="text-cyan-200">{molecule.shapeTh} ({molecule.shapeEn})</span>
                  </div>
                </div>
              </div>
              <span
                className={`chip ${
                  molecule.polar
                    ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                    : 'border-slate-500/40 bg-slate-500/10 text-slate-300'
                }`}
              >
                {molecule.polar ? 'โมเลกุลมีขั้ว (Polar)' : 'โมเลกุลไม่มีขั้ว (Nonpolar)'}
              </span>
            </div>

            {/* 3D Canvas Container */}
            <div className="relative h-[380px] sm:h-[460px] w-full overflow-hidden rounded-xl border border-line bg-navy-950">
              <Canvas dpr={[1, 2]} camera={{ position: [0, 1.2, 4.7], fov: 42 }}>
                <MoleculeScene3D
                  molecule={molecule}
                  showLonePairs={showLonePairs}
                  showDipole={showDipole}
                  showLabels={showLabels}
                  showAngle={showAngle}
                  autoRotate={autoRotate}
                  selectedTitle={selectedPart?.title}
                  onSelectPart={setSelectedPart}
                />
              </Canvas>

              {/* CPK Legend Overlay (bottom-left) */}
              <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap gap-1.5">
                {uniqueElements.map((el) => {
                  const spec = CPK_ATOMS[el];
                  return (
                    <span
                      key={el}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-navy-950/80 px-2 py-0.5 text-[11px] text-slate-200 backdrop-blur-sm"
                    >
                      <span className="h-2.5 w-2.5 rounded-full border border-white/30" style={{ background: spec.color }} />
                      {el} ({spec.nameTh})
                    </span>
                  );
                })}
                {showLonePairs && molecule.lonePairs.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-navy-950/80 px-2 py-0.5 text-[11px] text-purple-200 backdrop-blur-sm">
                    <span className="h-2.5 w-2.5 rounded-full bg-purple-400/75" />
                    คู่โดดเดี่ยว ({molecule.lonePairs.length})
                  </span>
                )}
              </div>
            </div>

            {/* Quick toggle bar */}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowLonePairs((v) => !v)}
                className={`btn-sm rounded-xl border transition inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                  showLonePairs
                    ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                    : 'border-line bg-navy-950/60 text-slate-400 hover:text-white'
                }`}
              >
                <Eye size={14} /> คู่โดดเดี่ยว (LP)
              </button>
              <button
                type="button"
                onClick={() => setShowDipole((v) => !v)}
                className={`btn-sm rounded-xl border transition inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                  showDipole
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                    : 'border-line bg-navy-950/60 text-slate-400 hover:text-white'
                }`}
              >
                <Compass size={14} /> สภาพขั้ว (Dipole)
              </button>
              <button
                type="button"
                onClick={() => setShowAngle((v) => !v)}
                className={`btn-sm rounded-xl border transition inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                  showAngle
                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                    : 'border-line bg-navy-950/60 text-slate-400 hover:text-white'
                }`}
              >
                <Triangle size={14} /> มุมพันธะ
              </button>
              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className={`btn-sm rounded-xl border transition inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                  showLabels
                    ? 'border-blue-400/50 bg-blue-500/20 text-blue-200'
                    : 'border-line bg-navy-950/60 text-slate-400 hover:text-white'
                }`}
              >
                <Tag size={14} /> ป้ายธาตุ
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`btn-sm rounded-xl border transition inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                  autoRotate
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-line bg-navy-950/60 text-slate-400 hover:text-white'
                }`}
              >
                <RotateCw size={14} /> หมุนอัตโนมัติ
              </button>
            </div>
          </div>

          {/* VSEPR Readouts */}
          <StatGrid
            cols="grid-cols-2 sm:grid-cols-3"
            items={[
              { label: 'สูตร VSEPR', value: molecule.vsepr },
              { label: 'มุมพันธะ', value: molecule.bondAngle, color: '#fbbf24' },
              { label: 'ไฮบริไดเซชัน', value: molecule.hybridization, color: '#c084fc' },
              { label: 'เรขาคณิตอิเล็กตรอน', value: molecule.electronGeometryTh },
              { label: 'รูปร่างโมเลกุล', value: molecule.shapeTh, color: '#22d3ee' },
              { label: 'สภาพขั้ว', value: molecule.polar ? 'มีขั้ว (Polar)' : 'ไม่มีขั้ว (Nonpolar)', color: molecule.polar ? '#38bdf8' : '#94a3b8' },
            ]}
          />
        </div>

        {/* Right Sidebar: Molecule Picker + Details + Inspect Panel */}
        <div className="flex flex-col gap-4">
          <div className="card p-4">
            <h3 className="mb-2.5 text-sm font-semibold text-white">เลือกโมเลกุล (12 ชนิด)</h3>
            <div className="grid grid-cols-3 gap-1.5">
              {MOLECULES.map((m) => {
                const active = m.id === molId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMolecule(m.id)}
                    className={`rounded-xl border px-2 py-2 text-center transition cursor-pointer ${
                      active
                        ? 'border-accent-cyan bg-accent-cyan/15 text-white shadow'
                        : 'border-line bg-navy-950/55 text-slate-300 hover:border-accent-cyan/40 hover:text-white'
                    }`}
                  >
                    <div className="font-display text-sm font-bold">{m.formula}</div>
                    <div className="mt-0.5 truncate text-[10px] text-slate-400">{m.vsepr.split(' ')[0]}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card space-y-2.5 p-4 text-sm">
            <h3 className="font-semibold text-white">วิเคราะห์โครงสร้าง {molecule.formula}</h3>
            <p className="leading-7 text-slate-300">{molecule.description}</p>
            <div className="panel p-3 text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">เรขาคณิตกลุ่มอิเล็กตรอน:</span>
                <span className="font-medium text-white text-right">{molecule.electronGeometryEn}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">รูปร่างโมเลกุลจริง:</span>
                <span className="font-medium text-cyan-200 text-right">{molecule.shapeEn}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">สภาพขั้วโมเลกุล:</span>
                <span className="font-medium text-slate-200 text-right">{molecule.dipoleNote}</span>
              </div>
            </div>
          </div>

          <InfoPanel
            title={selectedPart?.title}
            subtitle={selectedPart?.subtitle}
            color={selectedPart?.color}
            onClose={() => setSelectedPart(null)}
          >
            {selectedPart?.body}
          </InfoPanel>
        </div>
      </div>

      {/* Bottom Pedagogy Card */}
      <div className="card p-5 prose-sci">
        <h3 className="mb-2 text-base font-semibold text-white">ทฤษฎี VSEPR และความแตกต่างระหว่างเรขาคณิตอิเล็กตรอนกับรูปร่างโมเลกุล</h3>
        <RichText
          as="p"
          text="• **ทฤษฎี VSEPR (Valence Shell Electron Pair Repulsion)** อธิบายว่ากลุ่มอิเล็กตรอนรอบอะตอมกลาง (ทั้งคู่พันธะ $X$ และคู่โดดเดี่ยว $E$) จะจัดเรียงตัวให้ห่างกันมากที่สุดใน 3 มิติเพื่อลดแรงผลักทางไฟฟ้าสถิต เขียนแทนด้วยสูตร $\mathrm{AX_nE_m}$"
        />
        <RichText
          as="p"
          text="• **เปรียบเทียบลำดับ $\mathrm{CH_4 \rightarrow NH_3 \rightarrow H_2O}$:** ทั้งสามโมเลกุลมีเรขาคณิตกลุ่มอิเล็กตรอนแบบ **ทรงสี่หน้า ($sp^3$)** เหมือนกัน แต่เมื่อจำนวนคู่อิเล็กตรอนโดดเดี่ยวเพิ่มขึ้น (0 → 1 → 2 คู่) แรงผลัก $\mathrm{LP\text{–}LP > LP\text{–}BP > BP\text{–}BP}$ จะบีบมุมพันธะจาก **$109.5^\circ \rightarrow 107^\circ \rightarrow 104.5^\circ$**"
        />
        <RichText
          as="p"
          text="• **สภาพขั้วของโมเลกุล (Molecular Polarity):** แม้พันธะภายในจะมีขั้วสูง (เช่น C=O ใน $\mathrm{CO_2}$ หรือ B–F ใน $\mathrm{BF_3}$ หรือ Xe–F ใน $\mathrm{XeF_4}$) แต่ถ้าโมเลกุลมีความสมมาตรสูง เวกเตอร์ขั้วคู่จะหักล้างกันหมดกลายเป็น **โมเลกุลไม่มีขั้ว**"
        />
      </div>
    </div>
  );
}
