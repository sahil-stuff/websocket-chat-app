import { AGENT_DEFINITIONS } from './agents.js';
import { callModel, parseJsonResponse } from './llmClient.js';

/**
 * Dynamically computes wave execution levels using Kahn's algorithm (topological sort).
 * Groups agents with satisfied dependencies into concurrent execution waves.
 * 
 * @param {Array<Object>} agents - Array of agent definitions
 * @returns {Array<Array<Object>>} Array of waves, where each wave is an array of agent definitions
 */
export function computeWaves(agents = AGENT_DEFINITIONS) {
  const agentMap = new Map();
  const inDegree = new Map();
  const graph = new Map(); // dependency -> array of dependent agent IDs

  for (const agent of agents) {
    agentMap.set(agent.id, agent);
    inDegree.set(agent.id, 0);
    graph.set(agent.id, []);
  }

  // Calculate in-degrees and build adjacency list
  for (const agent of agents) {
    const deps = agent.dependsOn || [];
    for (const depId of deps) {
      if (!agentMap.has(depId)) {
        throw new Error(
          `Unresolvable dependency: Agent '${agent.id}' depends on non-existent agent '${depId}'.`
        );
      }
      graph.get(depId).push(agent.id);
    }
    inDegree.set(agent.id, deps.length);
  }

  const waves = [];
  let processedCount = 0;

  // Topological sort in waves
  while (processedCount < agents.length) {
    const currentWaveAgents = [];

    for (const [id, degree] of inDegree.entries()) {
      if (degree === 0) {
        currentWaveAgents.push(agentMap.get(id));
      }
    }

    if (currentWaveAgents.length === 0) {
      throw new Error(
        'Cyclic or unresolvable dependency detected in agent dependency graph.'
      );
    }

    // Mark current wave agents as processed (set degree to -1 so they aren't picked up again)
    for (const agent of currentWaveAgents) {
      inDegree.set(agent.id, -1);
      processedCount++;
    }

    // Decrement in-degree for downstream dependents
    for (const agent of currentWaveAgents) {
      const dependents = graph.get(agent.id) || [];
      for (const depId of dependents) {
        inDegree.set(depId, inDegree.get(depId) - 1);
      }
    }

    waves.push(currentWaveAgents);
  }

  return waves;
}

/**
 * Runs the full multi-agent orchestration pipeline.
 * Executes waves sequentially while running agents within a wave concurrently via Promise.all.
 * Includes a verification gate that re-runs the Tester agent if acceptance criteria coverage is incomplete.
 * 
 * @param {string} task - The feature request prompt
 * @param {Object} [opts={}] - Options (testerRetries, agents)
 * @returns {Promise<Object>} Orchestration results object
 */
export async function runOrchestration(task, opts = {}) {
  const testerRetries = opts.testerRetries ?? 1;
  const agentDefs = opts.agents || AGENT_DEFINITIONS;
  const waves = computeWaves(agentDefs);

  const context = {};
  const waveExecutions = [];
  const overallStartTime = Date.now();

  console.log(`\n🚀 Starting Orchestration Pipeline for Task: "${task}"`);
  console.log(`📊 Computed ${waves.length} Execution Wave(s) via Topological Sort:\n`);

  waves.forEach((wave, idx) => {
    console.log(`   Wave ${idx + 1}: [ ${wave.map((a) => a.name).join(', ')} ]`);
  });
  console.log('');

  // Execute Waves Sequentially
  for (let idx = 0; idx < waves.length; idx++) {
    const wave = waves[idx];
    const waveNum = idx + 1;
    const waveStartTime = Date.now();

    console.log(`\n=== 🌊 Wave ${waveNum} Start (${wave.length} agent(s) running concurrently) ===`);

    // Run all agents in the current wave concurrently
    const agentPromises = wave.map(async (agent) => {
      const agentStartTime = Date.now();
      console.log(` ⏳ [${agent.name}] Started...`);

      try {
        const prompt = agent.buildPrompt(task, context);
        const rawOutput = await callModel({
          system: agent.system,
          prompt,
          maxTokens: 4000
        });

        const parsedResult = parseJsonResponse(rawOutput);
        const elapsedMs = Date.now() - agentStartTime;

        console.log(` ✅ [${agent.name}] Finished in ${(elapsedMs / 1000).toFixed(2)}s`);

        return {
          id: agent.id,
          result: parsedResult,
          elapsedMs
        };
      } catch (err) {
        console.error(` ❌ [${agent.name}] Failed: ${err.message}`);
        throw err;
      }
    });

    const waveResults = await Promise.all(agentPromises);
    const waveWallClockMs = Date.now() - waveStartTime;

    // Merge wave outputs into global context
    for (const { id, result } of waveResults) {
      context[id] = result;
    }

    waveExecutions.push({
      wave: waveNum,
      agents: waveResults.map((r) => ({ id: r.id, elapsedMs: r.elapsedMs })),
      wallClockMs: waveWallClockMs
    });

    console.log(`=== 🌊 Wave ${waveNum} Completed in ${(waveWallClockMs / 1000).toFixed(2)}s ===`);
  }

  // --- Verification Gate ---
  let verification = evaluateVerification(context);

  if (verification.uncoveredCount > 0 && testerRetries > 0) {
    console.warn(`\n⚠️  Verification Gate: ${verification.uncoveredCount} criterion/criteria uncovered. Re-running Tester Agent (Attempt 1/${testerRetries})...`);

    const testerAgent = agentDefs.find((a) => a.id === 'tester');
    if (testerAgent) {
      for (let retry = 1; retry <= testerRetries; retry++) {
        const retryStartTime = Date.now();
        try {
          const prompt = testerAgent.buildPrompt(task, context);
          const rawOutput = await callModel({
            system: testerAgent.system,
            prompt,
            maxTokens: 4000
          });

          const parsedResult = parseJsonResponse(rawOutput);
          const elapsedMs = Date.now() - retryStartTime;
          context.tester = parsedResult;

          verification = evaluateVerification(context);
          console.log(` ✅ Tester Retry ${retry} finished in ${(elapsedMs / 1000).toFixed(2)}s. Remaining Uncovered: ${verification.uncoveredCount}`);

          if (verification.uncoveredCount === 0) break;
        } catch (err) {
          console.error(` ❌ Tester Retry ${retry} failed: ${err.message}`);
        }
      }
    }
  }

  const totalWallClockMs = Date.now() - overallStartTime;

  console.log(`\n🎉 Pipeline Completed in ${(totalWallClockMs / 1000).toFixed(2)}s`);
  console.log(`📋 Verification Status: ${verification.uncoveredCount === 0 ? '✅ 100% COVERED' : `⚠️ ${verification.uncoveredCount} UNCOVERED CRITERIA`}\n`);

  return {
    task,
    totalWallClockMs,
    waves: waveExecutions,
    context,
    verification
  };
}

/**
 * Evaluates acceptance criteria coverage from Tester context output.
 */
function evaluateVerification(context) {
  const analystCriteria = context.analyst?.deliverable?.acceptance_criteria || [];
  const coverageCheck = context.tester?.deliverable?.coverage_check || [];

  const uncovered = [];
  let totalAcceptanceCriteria = analystCriteria.length;

  for (const item of coverageCheck) {
    if (item.covered === false || item.covered === 'false') {
      uncovered.push(item.acceptance_criterion);
    }
  }

  return {
    totalAcceptanceCriteria,
    uncoveredCount: uncovered.length,
    uncovered
  };
}
