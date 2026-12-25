import { Info, CheckCircle2, AlertCircle, Beaker, Flame, Sparkles } from 'lucide-react';
import MathTex from '../../components/ui/MathTex.jsx';
import { SPECIES_INFO } from '../../data/chemicals.js';
import { formatMoles } from '../../lib/chemistry/engine.js';

const OBS_STYLE = {
  neutralization: 'border-cyan-400/25 bg-cyan-500/10 text-cyan-100',
  precipitation: 'border-amber-400/25 bg-amber-500/10 text-amber-100',
  gas_evolution: 'border-sky-400/25 bg-sky-500/10 text-sky-100',
  gas: 'border-sky-400/25 bg-sky-500/10 text-sky-100',
  redox: 'border-purple-400/25 bg-purple-500/10 text-purple-100',
  decomposition: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-100',
  complexation: 'border-rose-400/25 bg-rose-500/10 text-rose-100',
  thermal: 'border-orange-400/25 bg-orange-500/10 text-orange-100',
  color: 'border-line bg-navy-950/50 text-slate-200',
};

/**
 * Displays live observations, balanced & net ionic KaTeX equations,
 * full stoichiometry/thermo/pH calculation breakdown, and the simplified-model disclaimer.
 */
export default function ResultsPanel({ simulation }) {
  return (
    <div className="space-y-4">
      {/* Main Results Card */}
      <div className="card space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <Sparkles size={17} className="text-accent-cyan" />
            ผลการสังเกตและสมการเคมี
          </h3>
          {simulation.hasReaction && (
            <span className="chip border-emerald-400/40 bg-emerald-500/15 text-emerald-200">
              <CheckCircle2 size={13} />
              เกิดปฏิกิริยา {simulation.reactionEvents.length} รายการ
            </span>
          )}
        </div>

        {simulation.isEmpty ? (
          <div className="rounded-xl border border-dashed border-line bg-navy-950/40 p-6 text-center text-sm text-slate-400">
            <Beaker size={26} className="mx-auto mb-2 text-slate-500" />
            เติมสารเคมีลงในภาชนะ หรือเลือก <strong className="text-cyan-200">ชุดทดลองแนะนำ</strong> เพื่อดูสมการเคมี การเปลี่ยนแปลงสี ตะกอน แก๊ส อุณหภูมิ และค่า pH
          </div>
        ) : (
          <>
            {/* 1. Observations List */}
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                สิ่งที่สังเกตได้ (Observations)
              </div>
              <div className="space-y-1.5">
                {simulation.observations.map((obs, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border px-3 py-2 text-xs leading-6 sm:text-sm ${OBS_STYLE[obs.kind] || OBS_STYLE.color}`}
                  >
                    • {obs.textTh}
                  </div>
                ))}
              </div>
            </div>

            {/* 2. No-reaction educational explanations (e.g. Cu + dilute HCl) */}
            {simulation.noReactionReasons.length > 0 && (
              <div className="space-y-2">
                {simulation.noReactionReasons.map((nr, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-500/35 bg-slate-800/40 p-3 text-sm"
                  >
                    <div className="mb-1 flex items-center gap-2 font-semibold text-amber-200">
                      <AlertCircle size={15} className="shrink-0" />
                      {nr.titleTh}
                    </div>
                    <p className="text-xs leading-6 text-slate-300">{nr.reasonTh}</p>
                  </div>
                ))}
              </div>
            )}

            {/* 3. Balanced & Net Ionic Equations */}
            {simulation.reactionEvents.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  สมการเคมีที่เกิดขึ้น (Balanced & Net Ionic Equations)
                </div>

                {simulation.reactionEvents.map((ev, idx) => (
                  <div key={`${ev.ruleId}-${idx}`} className="panel space-y-2.5 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-white">
                        {idx + 1}. {ev.nameTh}
                      </div>
                      <span className="chip text-[11px]">{ev.typeLabelTh}</span>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="rounded-lg bg-navy-950/70 p-2.5">
                        <div className="mb-1 text-[11px] text-slate-400">สมการโมเลกุลที่ดุลแล้ว</div>
                        <div className="overflow-x-auto text-sm">
                          <MathTex tex={ev.molecularTex} />
                        </div>
                      </div>
                      <div className="rounded-lg bg-navy-950/70 p-2.5">
                        <div className="mb-1 text-[11px] text-slate-400">สมการไอออนิกสุทธิ</div>
                        <div className="overflow-x-auto text-sm">
                          <MathTex tex={ev.netIonicTex} />
                        </div>
                      </div>
                    </div>

                    {/* Limiting reagent & enthalpy summary for this reaction */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
                      <span>
                        สารกำหนดปริมาณ (Limiting):{' '}
                        <strong className="text-accent-cyan">{ev.limitingFormula}</strong>
                      </span>
                      <span>
                        ปริมาณการเกิดปฏิกิริยา (ξ):{' '}
                        <strong className="text-white tabular-nums">{formatMoles(ev.extentMol)} mol</strong>
                      </span>
                      <span>
                        ΔH° ={' '}
                        <strong
                          className={ev.deltaH < 0 ? 'text-rose-300' : 'text-sky-300'}
                        >
                          {ev.deltaH > 0 ? '+' : ''}
                          {ev.deltaH.toFixed(1)} kJ/mol
                        </strong>{' '}
                        (ความร้อนสุทธิ{' '}
                        <span className="tabular-nums">
                          {ev.deltaHKJ > 0 ? '+' : ''}
                          {ev.deltaHKJ.toFixed(3)} kJ
                        </span>
                        )
                      </span>
                      {ev.catalysts.length > 0 && (
                        <span className="text-emerald-300">
                          ตัวเร่งปฏิกิริยา: {ev.catalysts.map((c) => SPECIES_INFO[c]?.formula || c).join(', ')} (ไม่ถูกใช้หมด)
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 4. Calculation Breakdown */}
            <div className="space-y-3 border-t border-line pt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                รายละเอียดการคำนวณปริมาณสารสัมพันธ์ อุณหภูมิ และ pH
              </div>

              {/* Initial moles added table */}
              <div className="panel overflow-x-auto p-3">
                <div className="mb-2 text-xs font-semibold text-slate-200">
                  1) โมลเริ่มต้นที่เติมลงภาชนะ (<MathTex tex="n = C \cdot V" /> หรือ <MathTex tex="n = m / M" />)
                </div>
                <table className="w-full min-w-[340px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-slate-400">
                      <th className="py-1.5 pr-2">ขั้น</th>
                      <th className="py-1.5 pr-2">สาร</th>
                      <th className="py-1.5 pr-2">ปริมาณที่เติม</th>
                      <th className="py-1.5 text-right">จำนวนโมล (mol)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60 text-slate-200">
                    {simulation.additionRecords.map((rec) => (
                      <tr key={rec.step}>
                        <td className="py-1.5 pr-2 text-slate-400">#{rec.step}</td>
                        <td className="py-1.5 pr-2 font-medium text-white">{rec.formula}</td>
                        <td className="py-1.5 pr-2 text-slate-300 tabular-nums">
                          {rec.state === 'aq' && `${rec.volumeMl} mL × ${rec.concentrationM} M`}
                          {rec.state === 's' && `${rec.massG} g`}
                          {(rec.state === 'l' || rec.state === 'indicator') && `${rec.volumeMl} mL`}
                        </td>
                        <td className="py-1.5 text-right font-mono text-accent-cyan tabular-nums">
                          {rec.state === 'indicator' ? '—' : formatMoles(rec.moles)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Precipitates & Gases cards */}
              {(simulation.precipitates.length > 0 || simulation.gases.length > 0) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {simulation.precipitates.length > 0 && (
                    <div className="panel p-3">
                      <div className="mb-2 text-xs font-semibold text-amber-200">
                        2) ตะกอนที่เกิดขึ้น (<MathTex tex="m = n \times M" />)
                      </div>
                      <div className="space-y-2 text-xs">
                        {simulation.precipitates.map((ppt) => (
                          <div key={ppt.id} className="rounded-lg bg-navy-950/60 p-2">
                            <div className="flex items-center justify-between">
                              <span className="flex items-center gap-1.5 font-semibold text-white">
                                <span
                                  className="h-2.5 w-2.5 rounded-full border border-white/30"
                                  style={{ background: ppt.color }}
                                />
                                {ppt.formula} ({ppt.colorNameTh})
                              </span>
                              <span className="font-mono font-bold text-amber-300 tabular-nums">
                                {ppt.massG.toFixed(3)} g
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                              {formatMoles(ppt.moles)} mol × {ppt.molarMass} g/mol = {ppt.massG.toFixed(4)} g
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {simulation.gases.length > 0 && (
                    <div className="panel p-3">
                      <div className="mb-2 text-xs font-semibold text-sky-200">
                        2) แก๊สที่เกิดขึ้น (ปริมาตรแก๊สอุดมคติ)
                      </div>
                      <div className="space-y-2 text-xs">
                        {simulation.gases.map((g) => (
                          <div key={g.id} className="rounded-lg bg-navy-950/60 p-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">
                                {g.formula} — {g.nameTh}
                              </span>
                              <span className="font-mono text-sky-300 tabular-nums">
                                {formatMoles(g.moles)} mol
                              </span>
                            </div>
                            <div className="mt-1 grid grid-cols-2 gap-1 text-[11px] text-slate-300 tabular-nums">
                              <div>
                                ที่ 25 °C, 1 atm (24.5 L/mol):{' '}
                                <strong className="text-white">
                                  {g.litersAt25C >= 1
                                    ? `${g.litersAt25C.toFixed(3)} L`
                                    : `${g.mlAt25C.toFixed(1)} mL`}
                                </strong>
                              </div>
                              <div>
                                ที่ STP (22.4 L/mol):{' '}
                                <strong className="text-white">
                                  {g.litersAtSTP >= 1
                                    ? `${g.litersAtSTP.toFixed(3)} L`
                                    : `${g.mlAtSTP.toFixed(1)} mL`}
                                </strong>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Thermodynamics & pH calculation cards */}
              <div className="grid gap-3 sm:grid-cols-2">
                {/* Thermo */}
                <div className="panel p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-orange-200">
                    <Flame size={14} /> การเปลี่ยนแปลงอุณหภูมิ (ΔT)
                  </div>
                  <div className="overflow-x-auto text-xs">
                    <MathTex
                      tex={`\\Delta T = \\frac{-\\Delta H \\cdot n}{m \\cdot c} = \\frac{${simulation.thermo.heatReleasedJ.toFixed(1)}\\;\\mathrm{J}}{${simulation.thermo.solutionMassG.toFixed(1)}\\;\\mathrm{g} \\times 4.18} = ${simulation.thermo.deltaT >= 0 ? '+' : ''}${simulation.thermo.deltaT.toFixed(2)}\\;\\mathrm{K}`}
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-400">
                    อุณหภูมิเริ่มต้น 25.0 °C → สุดท้าย{' '}
                    <strong className="text-white">{simulation.thermo.finalTempC.toFixed(2)} °C</strong>
                    {simulation.thermo.boilingCapped && (
                      <span className="ml-1 text-rose-300">(เกินจุดเดือดน้ำ 100 °C ในแบบจำลองเชิงอุดมคติ)</span>
                    )}
                  </div>
                </div>

                {/* pH */}
                <div className="panel p-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-cyan-200">
                    <span>การคำนวณค่า pH</span>
                    {simulation.ph.isApproximate && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                        ค่าประมาณ
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-200">{simulation.ph.labelTh}</div>
                  {simulation.ph.formulaTex && (
                    <div className="mt-1 overflow-x-auto text-xs">
                      <MathTex tex={simulation.ph.formulaTex} />
                    </div>
                  )}
                  {simulation.ph.noteTh && (
                    <div className="mt-1 text-[11px] text-amber-300/90">{simulation.ph.noteTh}</div>
                  )}
                </div>
              </div>

              {/* Final Molarities of remaining dissolved species */}
              {simulation.dissolvedSpecies.length > 0 && simulation.liquidVolumeMl > 0 && (
                <div className="panel overflow-x-auto p-3">
                  <div className="mb-2 text-xs font-semibold text-slate-200">
                    ความเข้มข้นสุดท้ายของไอออนและโมเลกุลที่ละลายอยู่ในสารละลาย (ปริมาตรรวม {simulation.liquidVolumeMl.toFixed(1)} mL)
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2 md:grid-cols-3">
                    {simulation.dissolvedSpecies.map((sp) => (
                      <div
                        key={sp.id}
                        className="flex items-center justify-between rounded-lg bg-navy-950/60 px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-medium text-white">[{sp.formula}]</span>
                        <span className="font-mono text-cyan-200 tabular-nums">
                          {sp.molarity >= 0.001
                            ? `${sp.molarity.toFixed(3)} M`
                            : `${sp.molarity.toExponential(2)} M`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Remaining unreacted / deposited solids */}
              {simulation.solids.length > 0 && (
                <div className="panel p-3">
                  <div className="mb-1.5 text-xs font-semibold text-slate-200">
                    ของแข็ง/โลหะคงเหลือและที่เกาะตกในภาชนะ
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {simulation.solids.map((s) => (
                      <span key={s.id} className="chip">
                        <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                        <strong className="text-white">{s.formula}</strong>
                        <span className="tabular-nums text-slate-300">
                          {s.massG.toFixed(3)} g ({formatMoles(s.moles)} mol)
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Simplified Model Disclaimer Box (Required) */}
      <div className="panel border-indigo-400/25 bg-indigo-950/20 p-4">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-indigo-200">
          <Info size={15} className="shrink-0 text-indigo-300" />
          หมายเหตุแบบจำลองอย่างง่าย (Simplified Model Assumptions)
        </div>
        <ul className="list-disc space-y-1 pl-5 text-xs leading-5 text-slate-300">
          <li>
            <strong>ความร้อนของปฏิกิริยา (Calorimetry):</strong> ใช้สมมติฐานภาชนะฉนวนสมบูรณ์ (ไม่สูญเสียความร้อนให้แก้วหรืออากาศ) มวลสารละลายประมาณ 1.0 g/mL และความจุความร้อนจำเพาะเท่ากับน้ำ (c = 4.18 J/g·K) อุณหภูมิเริ่มต้น 25.0 °C
          </li>
          <li>
            <strong>ค่า pH และสมดุลไอออน:</strong> คำนวณจากความเข้มข้นโดยไม่คิดสัมประสิทธิ์กัมมันตภาพ (Activity) ถือว่า H₂SO₄ แตกตัวสมบูรณ์เป็น 2 H⁺ (ไม่แยกค่า Ka₂) ไม่คิดการไฮโดรไลซิสของไอออนโลหะทรานซิชัน (เช่น Fe³⁺, Cu²⁺) และใช้ค่าประมาณสำหรับระบบคาร์บอเนต
          </li>
          <li>
            <strong>ปฏิกิริยาเคมีและแก๊ส:</strong> ถือว่าปฏิกิริยาที่กำหนดเกิดสมบูรณ์ตามปริมาณสารสัมพันธ์ (ไม่คิดอัตราเร็วหรือปฏิกิริยาข้างเคียง เช่น HNO₃ เข้มข้นกับ Cu) และคำนวณปริมาตรแก๊สด้วยกฎแก๊สอุดมคติ (24.5 L/mol ที่ 25 °C, 1 atm และ 22.4 L/mol ที่ STP)
          </li>
        </ul>
      </div>
    </div>
  );
}
