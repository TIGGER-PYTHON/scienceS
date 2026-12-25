import { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlaskConical,
  BookOpen,
  Calculator,
  ShieldCheck,
  ShieldAlert,
  ChevronRight,
  X,
  CheckCircle2,
} from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import { useProgress } from '../../context/ProgressContext.jsx';
import { CHEMICAL_MAP, GLASSWARE_LIST, chemicalRequiresPPE } from '../../data/chemicals.js';
import { simulateMixture } from '../../lib/chemistry/engine.js';
import ChemicalInventory from './ChemicalInventory.jsx';
import AddChemicalForm from './AddChemicalForm.jsx';
import Vessel from './Vessel.jsx';
import ResultsPanel from './ResultsPanel.jsx';
import SafetyPanel, { ActiveWarningsBanner, PPEModal } from './SafetyPanel.jsx';
import PresetList from './PresetList.jsx';
import LabCalculator from './LabCalculator.jsx';
import ExperimentLog from './ExperimentLog.jsx';

const WORKBENCH_TABS = [
  { id: 'lab', label: 'โต๊ะปฏิบัติการ', icon: FlaskConical },
  { id: 'presets', label: 'ชุดทดลองแนะนำ', icon: BookOpen },
  { id: 'calculator', label: 'เครื่องคิดเลขเคมี', icon: Calculator },
  { id: 'safety', label: 'ความปลอดภัยและบันทึก', icon: ShieldCheck },
];

/**
 * Main Virtual Chemistry Laboratory Workbench.
 * Default export rendered by src/pages/VirtualLab.jsx under the page header.
 */
export default function LabWorkbench() {
  const { recordLabExperiment } = useProgress();

  const [activeTab, setActiveTab] = useState('lab');
  const [vesselType, setVesselType] = useState('beaker');
  const [vesselWarning, setVesselWarning] = useState('');
  const [selectedChemId, setSelectedChemId] = useState('HCl');
  const [additions, setAdditions] = useState([]);
  const [logEntries, setLogEntries] = useState([]);

  // Guided step-by-step preset state: { preset, stepIndex } | null
  const [guidedPreset, setGuidedPreset] = useState(null);

  // One-time session PPE confirmation gate
  const [ppeConfirmed, setPpeConfirmed] = useState(false);
  const [ppeModalState, setPpeModalState] = useState({
    isOpen: false,
    triggerChemicals: [],
    pendingAction: null,
  });

  // Track reaction signatures recorded in current vessel session so recordLabExperiment
  // fires once per distinct new reaction outcome (no double-counting on re-renders)
  const recordedSignaturesRef = useRef(new Set());

  const vesselMeta = useMemo(
    () => GLASSWARE_LIST.find((g) => g.id === vesselType) || GLASSWARE_LIST[0],
    [vesselType],
  );

  // Pure deterministic simulation of current vessel contents
  const simulation = useMemo(() => simulateMixture(additions), [additions]);

  /**
   * Append a snapshot entry to the experiment log and record learning progress
   * when a new reaction is triggered.
   */
  const commitAdditions = useCallback(
    (nextAdditions, nextVesselType, actionLabel) => {
      const sim = simulateMixture(nextAdditions);
      setVesselWarning('');
      setVesselType(nextVesselType);
      setAdditions(nextAdditions);

      // Build concise summary for log
      const summaryParts = [];
      if (sim.reactionEvents.length > 0) {
        summaryParts.push(sim.reactionEvents.map((e) => e.nameTh).join(' · '));
      } else if (sim.noReactionReasons.length > 0) {
        summaryParts.push(sim.noReactionReasons[0].titleTh);
      } else {
        summaryParts.push(`สารละลาย${sim.solutionColor.labelTh} (ปริมาตรรวม ${sim.liquidVolumeMl.toFixed(1)} mL)`);
      }

      if (sim.precipitates.length > 0) {
        summaryParts.push(
          `ตะกอน ${sim.precipitates.map((p) => `${p.formula} ${p.massG.toFixed(3)} g`).join(', ')}`,
        );
      }
      if (sim.gases.length > 0) {
        summaryParts.push(
          `แก๊ส ${sim.gases.map((g) => `${g.formula} ${g.mlAt25C.toFixed(0)} mL`).join(', ')}`,
        );
      }

      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        vesselType: nextVesselType,
        actionLabel,
        summaryTh: summaryParts.join(' — '),
        reactionCount: sim.reactionEvents.length,
        pH: sim.ph.pH,
        deltaT: sim.thermo.deltaT,
        additionsSnapshot: nextAdditions,
      };
      setLogEntries((prev) => [entry, ...prev].slice(0, 50));

      // Increment user's progress counter when this mixture triggers a new reaction
      if (sim.hasReaction && sim.lastStepTriggeredReaction) {
        const sig = sim.reactionEvents.map((e) => `${e.ruleId}:${e.step}`).join('|');
        if (!recordedSignaturesRef.current.has(sig)) {
          recordedSignaturesRef.current.add(sig);
          recordLabExperiment();
        }
      }
    },
    [recordLabExperiment],
  );

  /**
   * Gate hazardous actions behind one-time PPE confirmation.
   */
  const runWithPPECheck = useCallback(
    (chemicalIds, actionFn) => {
      if (ppeConfirmed) {
        actionFn();
        return;
      }
      const hazardous = [...new Set(chemicalIds)].filter((id) =>
        chemicalRequiresPPE(CHEMICAL_MAP[id]),
      );
      if (hazardous.length === 0) {
        actionFn();
        return;
      }
      setPpeModalState({
        isOpen: true,
        triggerChemicals: hazardous,
        pendingAction: actionFn,
      });
    },
    [ppeConfirmed],
  );

  const handleConfirmPPE = () => {
    const pending = ppeModalState.pendingAction;
    setPpeConfirmed(true);
    setPpeModalState({ isOpen: false, triggerChemicals: [], pendingAction: null });
    if (typeof pending === 'function') pending();
  };

  const handleCancelPPE = () => {
    setPpeModalState({ isOpen: false, triggerChemicals: [], pendingAction: null });
  };

  // Add a single reagent from AddChemicalForm
  const handleAddChemical = (item) => {
    const chem = CHEMICAL_MAP[item.chemicalId];
    if (!chem) return;

    const isLiquid = chem.state === 'aq' || chem.state === 'l' || chem.state === 'indicator';
    if (isLiquid && simulation.liquidVolumeMl + (item.volumeMl || 0) > vesselMeta.capacityMl + 1e-6) {
      setVesselWarning(
        `ไม่สามารถเติมได้ เนื่องจากปริมาตรรวมจะเกินความจุของ ${vesselMeta.nameTh} (${vesselMeta.capacityMl} mL)`,
      );
      return;
    }

    runWithPPECheck([item.chemicalId], () => {
      const next = [...additions, { ...item, id: `${Date.now()}-${Math.random()}` }];
      const amountLabel =
        chem.state === 'aq'
          ? `${item.volumeMl} mL (${item.concentrationM} M)`
          : chem.state === 's'
            ? `${item.massG} g`
            : `${item.volumeMl} mL`;
      commitAdditions(next, vesselType, `เติม ${chem.formula} ${amountLabel}`);
    });
  };

  // Switch glassware (enforce capacity so liquid cannot overflow a smaller vessel)
  const handleChangeVessel = (nextType) => {
    const target = GLASSWARE_LIST.find((g) => g.id === nextType);
    if (!target) return;
    if (simulation.liquidVolumeMl > target.capacityMl + 1e-6) {
      setVesselWarning(
        `ไม่สามารถเปลี่ยนเป็น ${target.nameTh} ได้ เพราะมีสารละลายอยู่แล้ว ${simulation.liquidVolumeMl.toFixed(1)} mL (เกินความจุ ${target.capacityMl} mL) — กรุณาเทภาชนะทิ้งก่อน`,
      );
      return;
    }
    setVesselWarning('');
    setVesselType(nextType);
  };

  // Undo last addition
  const handleUndo = () => {
    if (additions.length === 0) return;
    setVesselWarning('');
    setAdditions((prev) => prev.slice(0, -1));
  };

  // Empty vessel (keep log & PPE status)
  const handleEmptyVessel = () => {
    setVesselWarning('');
    setAdditions([]);
    setGuidedPreset(null);
    recordedSignaturesRef.current.clear();
  };

  // Reset entire workbench
  const handleResetAll = () => {
    setVesselWarning('');
    setAdditions([]);
    setLogEntries([]);
    setGuidedPreset(null);
    setVesselType('beaker');
    recordedSignaturesRef.current.clear();
  };

  // One-click run all steps of a preset
  const handleRunPresetAll = (preset) => {
    const chemIds = preset.steps.map((s) => s.chemicalId);
    runWithPPECheck(chemIds, () => {
      recordedSignaturesRef.current.clear();
      setGuidedPreset({ preset, stepIndex: preset.steps.length });
      const prepared = preset.steps.map((s, idx) => ({
        ...s,
        id: `preset-${preset.id}-${idx}-${Date.now()}`,
      }));
      commitAdditions(prepared, preset.vesselType || 'beaker', `ชุดทดลอง: ${preset.titleTh}`);
      setActiveTab('lab');
    });
  };

  // Start step-by-step guided preset
  const handleStartGuidedPreset = (preset) => {
    recordedSignaturesRef.current.clear();
    setVesselWarning('');
    setAdditions([]);
    setVesselType(preset.vesselType || 'beaker');
    setGuidedPreset({ preset, stepIndex: 0 });
    if (preset.steps[0]?.chemicalId) {
      setSelectedChemId(preset.steps[0].chemicalId);
    }
    setActiveTab('lab');
  };

  // Execute next step in guided preset
  const handleRunNextGuidedStep = () => {
    if (!guidedPreset) return;
    const { preset, stepIndex } = guidedPreset;
    const step = preset.steps[stepIndex];
    if (!step) return;

    runWithPPECheck([step.chemicalId], () => {
      const chem = CHEMICAL_MAP[step.chemicalId];
      const nextAdditions = [
        ...additions,
        { ...step, id: `guided-${preset.id}-${stepIndex}-${Date.now()}` },
      ];
      const nextIndex = stepIndex + 1;
      setGuidedPreset({ preset, stepIndex: nextIndex });
      if (preset.steps[nextIndex]?.chemicalId) {
        setSelectedChemId(preset.steps[nextIndex].chemicalId);
      }
      commitAdditions(
        nextAdditions,
        preset.vesselType || vesselType,
        `ขั้นที่ ${stepIndex + 1} (${preset.subtitle}): เติม ${chem?.formula || step.chemicalId}`,
      );
    });
  };

  // Replay an experiment from log history
  const handleReplayLog = (entry) => {
    const chemIds = (entry.additionsSnapshot || []).map((a) => a.chemicalId);
    runWithPPECheck(chemIds, () => {
      setGuidedPreset(null);
      setVesselWarning('');
      setVesselType(entry.vesselType || 'beaker');
      setAdditions(entry.additionsSnapshot || []);
      setActiveTab('lab');
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Navigation Tabs + PPE Status Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={WORKBENCH_TABS} value={activeTab} onChange={setActiveTab} />

        <button
          type="button"
          onClick={() => {
            if (!ppeConfirmed) {
              setPpeModalState({ isOpen: true, triggerChemicals: [], pendingAction: null });
            } else {
              setActiveTab('safety');
            }
          }}
          className={`chip cursor-pointer transition ${
            ppeConfirmed
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
              : 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
          }`}
        >
          {ppeConfirmed ? (
            <>
              <ShieldCheck size={14} /> PPE พร้อมใช้งาน
            </>
          ) : (
            <>
              <ShieldAlert size={14} /> ยังไม่ยืนยัน PPE
            </>
          )}
        </button>
      </div>

      {/* ================= TAB 1: WORKBENCH ================= */}
      {activeTab === 'lab' && (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          {/* Left column: Guided stepper + Safety banners + Vessel + Results */}
          <div className="min-w-0 space-y-4">
            {/* Active Guided Preset Stepper Banner */}
            {guidedPreset && (
              <div className="panel border-accent-cyan/40 bg-accent-cyan/8 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-accent-cyan">
                      โหมดทดลองตามขั้นตอน · {guidedPreset.preset.titleTh}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-200">{guidedPreset.preset.goalTh}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGuidedPreset(null)}
                    className="btn-ghost btn-sm"
                    aria-label="ปิดโหมดชุดทดลอง"
                  >
                    <X size={14} />
                  </button>
                </div>

                {guidedPreset.stepIndex < guidedPreset.preset.steps.length ? (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-navy-950/60 px-3 py-2 text-xs">
                    <div>
                      <span className="font-semibold text-cyan-200">
                        ขั้นที่ {guidedPreset.stepIndex + 1}/{guidedPreset.preset.steps.length}:
                      </span>{' '}
                      <span className="text-slate-200">
                        {guidedPreset.preset.steps[guidedPreset.stepIndex].hintTh}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRunNextGuidedStep}
                      className="btn-primary btn-sm shrink-0"
                    >
                      ทำขั้นนี้
                      <ChevronRight size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-100">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-300" />
                    <div>
                      <strong>เสร็จสิ้นครบทุกขั้นตอน!</strong>{' '}
                      {guidedPreset.preset.tipAfterTh ||
                        'สามารถเติมสารเพิ่มเติมเพื่อทดลองต่อ หรือเลือกชุดทดลองอื่นได้'}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Contextual Safety Warnings */}
            <ActiveWarningsBanner warnings={simulation.safetyWarnings} />

            {/* Live SVG Glassware + Thermometer + Digital pH Meter */}
            <Vessel
              vesselType={vesselType}
              onChangeVessel={handleChangeVessel}
              vesselWarning={vesselWarning}
              simulation={simulation}
              additions={additions}
              onUndo={handleUndo}
              onEmpty={handleEmptyVessel}
              onResetAll={handleResetAll}
            />

            {/* Results, Equations, Stoichiometry Breakdown & Simplified Model Disclaimer */}
            <ResultsPanel simulation={simulation} />
          </div>

          {/* Right sidebar: Add Chemical Form + Searchable Inventory */}
          <div className="min-w-0 space-y-4">
            <AddChemicalForm
              chemicalId={selectedChemId}
              vesselCapacityMl={vesselMeta.capacityMl}
              currentVolumeMl={simulation.liquidVolumeMl}
              ppeConfirmed={ppeConfirmed}
              onAdd={handleAddChemical}
            />

            <ChemicalInventory selectedId={selectedChemId} onSelect={setSelectedChemId} />

            {/* Quick shortcut to presets */}
            <div className="panel flex items-center justify-between gap-2 p-3 text-xs">
              <span className="text-slate-300">อยากลองชุดทดลองสำเร็จรูป?</span>
              <button
                type="button"
                onClick={() => setActiveTab('presets')}
                className="btn-secondary btn-sm shrink-0"
              >
                <BookOpen size={13} />
                ดู 9 ชุดทดลอง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: PRESETS ================= */}
      {activeTab === 'presets' && (
        <PresetList
          onRunPresetAll={handleRunPresetAll}
          onStartGuidedPreset={handleStartGuidedPreset}
        />
      )}

      {/* ================= TAB 3: CALCULATOR ================= */}
      {activeTab === 'calculator' && <LabCalculator />}

      {/* ================= TAB 4: SAFETY & LOG ================= */}
      {activeTab === 'safety' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <SafetyPanel
            ppeConfirmed={ppeConfirmed}
            onRequestPPE={() =>
              setPpeModalState({ isOpen: true, triggerChemicals: [], pendingAction: null })
            }
            warnings={simulation.safetyWarnings}
          />
          <ExperimentLog
            entries={logEntries}
            onReplay={handleReplayLog}
            onClear={() => setLogEntries([])}
          />
        </div>
      )}

      {/* One-time PPE Confirmation Modal */}
      <PPEModal
        isOpen={ppeModalState.isOpen}
        triggerChemicals={ppeModalState.triggerChemicals}
        onConfirm={handleConfirmPPE}
        onCancel={handleCancelPPE}
      />
    </div>
  );
}
