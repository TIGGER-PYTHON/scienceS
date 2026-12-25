import { lusolve } from 'mathjs';

/**
 * DC Circuit Solver using Modified Nodal Analysis (MNA) via mathjs `lusolve`.
 *
 * Supports:
 *  - General netlist solver `solveMNA({ numNodes, resistors, voltageSources })`
 *  - High-level topology builder `solveCircuitTopology(...)` for:
 *      1. 'series'      : all components in series
 *      2. 'parallel'    : all components in parallel
 *      3. 'combination' : main series branch in series with (branchA || branchB)
 *  - Battery EMF (0–24 V), internal resistance r (>= 0), open/closed switch,
 *    optional short-circuit bypass test, resistors & light bulbs (up to 6 components).
 *  - Ohm's law V-I comparison model (ohmic resistor vs simplified non-ohmic filament bulb).
 */

/**
 * Solve a linear resistive + DC voltage source circuit using Modified Nodal Analysis.
 * Node 0 is reference ground (V_0 = 0).
 * Non-ground nodes are numbered 1 .. numNodes.
 *
 * @param {object} netlist
 * @param {number} netlist.numNodes - Count of non-ground nodes (1..numNodes)
 * @param {Array<{id: string, n1: number, n2: number, R: number}>} netlist.resistors
 * @param {Array<{id: string, nPos: number, nNeg: number, V: number}>} netlist.voltageSources
 * @returns {{ nodeVoltages: number[], sourceCurrents: Record<string, number>, resistorResults: Record<string, {V:number, I:number, P:number}> }}
 */
export function solveMNA({ numNodes, resistors = [], voltageSources = [] }) {
  const N = numNodes;
  const M = voltageSources.length;
  const dim = N + M;

  if (dim === 0) {
    return { nodeVoltages: [0], sourceCurrents: {}, resistorResults: {} };
  }

  // Initialize A (dim x dim) and b (dim)
  const A = Array.from({ length: dim }, () => Array(dim).fill(0));
  const b = Array(dim).fill(0);

  // Stamp resistors into conductance matrix G (top-left N x N)
  for (const res of resistors) {
    const R = Math.max(1e-9, Number(res.R));
    const g = 1 / R;
    const { n1, n2 } = res;
    if (n1 > 0) A[n1 - 1][n1 - 1] += g;
    if (n2 > 0) A[n2 - 1][n2 - 1] += g;
    if (n1 > 0 && n2 > 0) {
      A[n1 - 1][n2 - 1] -= g;
      A[n2 - 1][n1 - 1] -= g;
    }
  }

  // Stamp ideal voltage sources: V(nPos) - V(nNeg) = V_k
  // Unknown I_k is current entering nPos from outside (so current delivered out of nPos is -I_k).
  voltageSources.forEach((vs, k) => {
    const row = N + k;
    if (vs.nPos > 0) {
      A[vs.nPos - 1][row] += 1;
      A[row][vs.nPos - 1] += 1;
    }
    if (vs.nNeg > 0) {
      A[vs.nNeg - 1][row] -= 1;
      A[row][vs.nNeg - 1] -= 1;
    }
    b[row] = Number(vs.V) || 0;
  });

  // Solve A * x = b using mathjs lusolve
  const raw = lusolve(A, b);
  const x = raw.map((row) => (Array.isArray(row) ? Number(row[0]) : Number(row)));

  const nodeVoltages = [0];
  for (let i = 0; i < N; i += 1) {
    nodeVoltages.push(Number.isFinite(x[i]) ? x[i] : 0);
  }

  const sourceCurrents = {};
  voltageSources.forEach((vs, k) => {
    // Current delivered OUT of positive terminal is -x[N + k]
    const delivered = -x[N + k];
    sourceCurrents[vs.id] = Number.isFinite(delivered) ? delivered : 0;
  });

  const resistorResults = {};
  for (const res of resistors) {
    const V = nodeVoltages[res.n1] - nodeVoltages[res.n2];
    const I = V / Math.max(1e-9, Number(res.R));
    const P = V * I;
    resistorResults[res.id] = { V, I, P };
  }

  return { nodeVoltages, sourceCurrents, resistorResults };
}

/**
 * Build a netlist for the load network between `inNode` and ground (node 0).
 * Returns { maxNode, resistors, branchMeta }.
 */
function buildLoadNetlist(topology, components, inNode) {
  const resistors = [];
  let nextNode = inNode + 1;

  if (topology === 'series') {
    if (components.length === 0) {
      return { maxNode: inNode, resistors, isOpenLoad: true, branchMeta: {} };
    }
    let cur = inNode;
    components.forEach((c, idx) => {
      const target = idx === components.length - 1 ? 0 : nextNode++;
      resistors.push({ id: c.id, n1: cur, n2: target, R: Math.max(0.1, Number(c.resistance) || 1) });
      cur = target;
    });
    return { maxNode: nextNode - 1, resistors, isOpenLoad: false, branchMeta: {} };
  }

  if (topology === 'parallel') {
    if (components.length === 0) {
      return { maxNode: inNode, resistors, isOpenLoad: true, branchMeta: {} };
    }
    components.forEach((c) => {
      resistors.push({ id: c.id, n1: inNode, n2: 0, R: Math.max(0.1, Number(c.resistance) || 1) });
    });
    return { maxNode: inNode, resistors, isOpenLoad: false, branchMeta: {} };
  }

  // topology === 'combination':
  // Main series chain (branch === 'main') -> junctionNode -> (branch 'A' || branch 'B') -> ground (0)
  const mainComps = components.filter((c) => c.branch === 'main');
  const branchA = components.filter((c) => c.branch === 'A');
  const branchB = components.filter((c) => c.branch === 'B');

  // If neither parallel branch has any component, the parallel section is open unless main connects directly?
  // In a series-parallel circuit, if both A and B are empty, circuit is open.
  if (branchA.length === 0 && branchB.length === 0) {
    if (mainComps.length === 0) {
      return { maxNode: inNode, resistors, isOpenLoad: true, branchMeta: { junctionNode: inNode } };
    }
    // If user removed both parallel branches, treat parallel block as open circuit
    return { maxNode: inNode, resistors, isOpenLoad: true, branchMeta: { junctionNode: inNode } };
  }

  let junctionNode = inNode;
  if (mainComps.length > 0) {
    let cur = inNode;
    mainComps.forEach((c) => {
      const target = nextNode++;
      resistors.push({ id: c.id, n1: cur, n2: target, R: Math.max(0.1, Number(c.resistance) || 1) });
      cur = target;
    });
    junctionNode = cur;
  }

  const addChain = (chain) => {
    if (chain.length === 0) return;
    let cur = junctionNode;
    chain.forEach((c, idx) => {
      const target = idx === chain.length - 1 ? 0 : nextNode++;
      resistors.push({ id: c.id, n1: cur, n2: target, R: Math.max(0.1, Number(c.resistance) || 1) });
      cur = target;
    });
  };

  addChain(branchA);
  addChain(branchB);

  return {
    maxNode: nextNode - 1,
    resistors,
    isOpenLoad: false,
    branchMeta: {
      junctionNode,
      mainIds: mainComps.map((c) => c.id),
      branchAIds: branchA.map((c) => c.id),
      branchBIds: branchB.map((c) => c.id),
    },
  };
}

/**
 * Compute equivalent resistance of the load network alone by applying a 1V test source via MNA.
 */
function computeLoadReq(topology, components) {
  const { maxNode, resistors, isOpenLoad } = buildLoadNetlist(topology, components, 1);
  if (isOpenLoad || resistors.length === 0) return Infinity;
  const sol = solveMNA({
    numNodes: maxNode,
    resistors,
    voltageSources: [{ id: 'test', nPos: 1, nNeg: 0, V: 1 }],
  });
  const iTest = sol.sourceCurrents.test;
  if (!Number.isFinite(iTest) || iTest <= 1e-12) return Infinity;
  return 1 / iTest;
}

/**
 * Solve the complete DC circuit for the interactive CircuitBuilder.
 *
 * @param {object} config
 * @param {'series'|'parallel'|'combination'} config.topology
 * @param {number} config.emf - Battery EMF in volts (0–24)
 * @param {number} config.internalR - Battery internal resistance r in ohms (>= 0)
 * @param {boolean} config.switchClosed - Whether the main switch is closed
 * @param {boolean} [config.shortCircuitBypass=false] - Optional short-circuit wire bypassing external load
 * @param {Array<{id: string, type: 'resistor'|'bulb', resistance: number, branch?: 'main'|'A'|'B', label?: string}>} config.components
 */
export function solveCircuitTopology({
  topology = 'series',
  emf = 12,
  internalR = 0.5,
  switchClosed = true,
  shortCircuitBypass = false,
  components = [],
}) {
  const E = Math.max(0, Number(emf) || 0);
  const r = Math.max(0, Number(internalR) || 0);

  // Equivalent resistance of the external load (excluding bypass)
  const loadReq = computeLoadReq(topology, components);

  // Effective external resistance if short-circuit wire bypasses load (tiny 0.05 ohm copper wire)
  const SHORT_WIRE_R = 0.05;
  const effectiveLoadReq = shortCircuitBypass
    ? (Number.isFinite(loadReq) ? (loadReq * SHORT_WIRE_R) / (loadReq + SHORT_WIRE_R) : SHORT_WIRE_R)
    : loadReq;

  const emptyComponentResults = {};
  components.forEach((c) => {
    emptyComponentResults[c.id] = {
      id: c.id,
      type: c.type,
      resistance: c.resistance,
      branch: c.branch || 'main',
      V: 0,
      I: 0,
      P: 0,
    };
  });

  // If switch is open or load is open (and not shorted)
  if (!switchClosed || (!shortCircuitBypass && !Number.isFinite(loadReq))) {
    return {
      switchClosed,
      shortCircuitBypass,
      emf: E,
      internalR: r,
      totalCurrent: 0,
      terminalVoltage: E,
      internalDrop: 0,
      req: effectiveLoadReq,
      totalCircuitR: Number.isFinite(effectiveLoadReq) ? effectiveLoadReq + r : Infinity,
      totalPower: 0,
      loadPower: 0,
      internalPower: 0,
      branchACurrent: 0,
      branchBCurrent: 0,
      junctionVoltage: 0,
      isShortCircuit: false,
      isOpenCircuit: true,
      componentResults: emptyComponentResults,
    };
  }

  // Build full MNA circuit:
  // Node 1 = ideal EMF positive terminal (node 0 = negative terminal)
  // If r > 0: node 2 = battery positive terminal (after internal resistor r); load connects to node 2.
  // If r === 0: node 1 IS battery positive terminal; load connects to node 1.
  const termNode = r > 0 ? 2 : 1;
  const loadNet = buildLoadNetlist(topology, components, termNode);

  const allResistors = [...loadNet.resistors];
  if (r > 0) {
    allResistors.push({ id: '__r_int', n1: 1, n2: 2, R: r });
  }
  if (shortCircuitBypass) {
    allResistors.push({ id: '__short_wire', n1: termNode, n2: 0, R: SHORT_WIRE_R });
  }

  const numNodes = Math.max(termNode, loadNet.maxNode);
  const sol = solveMNA({
    numNodes,
    resistors: allResistors,
    voltageSources: [{ id: '__emf', nPos: 1, nNeg: 0, V: E }],
  });

  const totalCurrent = sol.sourceCurrents.__emf;
  const terminalVoltage = sol.nodeVoltages[termNode];
  const internalDrop = E - terminalVoltage;
  const totalPower = E * totalCurrent;
  const internalPower = totalCurrent * totalCurrent * r;

  const componentResults = {};
  let loadPower = 0;
  components.forEach((c) => {
    const res = sol.resistorResults[c.id] || { V: 0, I: 0, P: 0 };
    loadPower += res.P;
    componentResults[c.id] = {
      id: c.id,
      type: c.type,
      resistance: c.resistance,
      branch: c.branch || 'main',
      V: Math.abs(res.V),
      I: Math.abs(res.I),
      P: Math.max(0, res.P),
    };
  });

  // Compute branch A & B currents for combination mode visualization
  let branchACurrent = 0;
  let branchBCurrent = 0;
  let junctionVoltage = terminalVoltage;
  if (topology === 'combination') {
    const firstA = components.find((c) => c.branch === 'A');
    const firstB = components.find((c) => c.branch === 'B');
    if (firstA) branchACurrent = componentResults[firstA.id]?.I || 0;
    if (firstB) branchBCurrent = componentResults[firstB.id]?.I || 0;
    if (loadNet.branchMeta.junctionNode) {
      junctionVoltage = sol.nodeVoltages[loadNet.branchMeta.junctionNode] || 0;
    }
  }

  // Trigger short-circuit / overcurrent warning when bypass is active or load resistance is dangerously tiny / I > 12 A
  const isShortCircuit =
    E > 0 && (shortCircuitBypass || effectiveLoadReq < 0.4 || totalCurrent > 12);

  return {
    switchClosed,
    shortCircuitBypass,
    emf: E,
    internalR: r,
    totalCurrent,
    terminalVoltage,
    internalDrop,
    req: effectiveLoadReq,
    totalCircuitR: effectiveLoadReq + r,
    totalPower,
    loadPower,
    internalPower,
    branchACurrent,
    branchBCurrent,
    junctionVoltage,
    isShortCircuit,
    isOpenCircuit: false,
    componentResults,
  };
}

/**
 * Generate V-I curve data comparing an ohmic resistor with a simplified non-ohmic filament bulb.
 * Non-ohmic filament simplified model: R_bulb(V) = R0 * (1 + alpha * V^0.75)
 * (resistance rises with Joule heating temperature, so slope dI/dV decreases at higher V).
 */
export function generateOhmsLawCurves({ ohmicR = 10, bulbR0 = 4, alpha = 0.38, maxV = 24, steps = 48 }) {
  const ohmicPoints = [];
  const bulbPoints = [];
  const R = Math.max(0.5, Number(ohmicR) || 10);
  const R0 = Math.max(0.5, Number(bulbR0) || 4);

  for (let i = 0; i <= steps; i += 1) {
    const V = (i / steps) * maxV;
    const iOhmic = V / R;
    const rBulb = R0 * (1 + alpha * Math.pow(V, 0.75));
    const iBulb = V / rBulb;
    ohmicPoints.push({ x: V, y: iOhmic });
    bulbPoints.push({ x: V, y: iBulb });
  }

  return { ohmicPoints, bulbPoints };
}
