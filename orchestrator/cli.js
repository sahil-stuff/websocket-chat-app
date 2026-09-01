#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { runOrchestration } from './src/orchestrator.js';

dotenv.config();

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log(`
Usage:
  node cli.js "<feature request string>"

Example:
  node cli.js "Add push notifications for new chat messages"
`);
    process.exit(0);
  }

  const task = args[0].trim();

  // Environmental pre-flight check
  if (!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    console.error(`
❌ FATAL ERROR: No API Key configured.
Please create a .env file or set GEMINI_API_KEY / ANTHROPIC_API_KEY in your environment.
Example:
  echo "GEMINI_API_KEY=your_key_here" > .env
`);
    process.exit(1);
  }

  try {
    const result = await runOrchestration(task);

    // Prepare Output Directory: output/<timestamp>/
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputDir = path.join(process.cwd(), 'output', timestamp);
    fs.mkdirSync(outputDir, { recursive: true });

    // 1. Write individual JSON files per agent
    for (const [agentId, agentData] of Object.entries(result.context)) {
      const filePath = path.join(outputDir, `${agentId}.json`);
      fs.writeFileSync(filePath, JSON.stringify(agentData, null, 2), 'utf-8');
    }

    // 2. Generate Human-Readable Markdown Report
    const reportMarkdown = generateReportMarkdown(result);
    const reportPath = path.join(outputDir, 'report.md');
    fs.writeFileSync(reportPath, reportMarkdown, 'utf-8');

    console.log(`📁 Saved Execution Deliverables to: ${outputDir}`);
    console.log(`📄 Markdown Summary Report: ${reportPath}\n`);

    // CI-pipeline friendly non-zero exit if uncovered criteria remain
    if (result.verification.uncoveredCount > 0) {
      console.error(`❌ Verification Gate Failed: ${result.verification.uncoveredCount} acceptance criteria uncovered.`);
      process.exit(1);
    } else {
      console.log(`✨ Orchestration Completed Successfully!`);
      process.exit(0);
    }
  } catch (err) {
    console.error(`\n💥 Orchestration Execution Error: ${err.message}`);
    process.exit(1);
  }
}

/**
 * Generates human-readable Markdown summary report for stakeholders.
 */
function generateReportMarkdown(result) {
  const { task, totalWallClockMs, waves, context, verification } = result;

  // Calculate sum of individual agent execution times to demonstrate parallelism payoff
  let sumAgentTimesMs = 0;
  for (const wave of waves) {
    for (const agent of wave.agents) {
      sumAgentTimesMs += agent.elapsedMs;
    }
  }

  const timeSavedMs = Math.max(0, sumAgentTimesMs - totalWallClockMs);
  const parallelismSavingsPct = sumAgentTimesMs > 0 ? ((timeSavedMs / sumAgentTimesMs) * 100).toFixed(1) : '0.0';

  let md = `# Multi-Agent Orchestration Executive Report

**Feature Request:** "${task}"  
**Execution Timestamp:** ${new Date().toISOString()}  
**Overall Status:** ${verification.uncoveredCount === 0 ? '🟢 PASSED (100% Verified)' : '🔴 UNCOVERED CRITERIA REMAIN'}

---

## ⚡ Parallel Performance Payoff Summary

- **Total Pipeline Wall-Clock Time:** ${(totalWallClockMs / 1000).toFixed(2)}s
- **Sum of Individual Agent Execution Times:** ${(sumAgentTimesMs / 1000).toFixed(2)}s
- **Parallel Execution Savings:** ${(timeSavedMs / 1000).toFixed(2)}s (**${parallelismSavingsPct}% faster** than sequential execution)

### Execution Waves Breakdown:
`;

  waves.forEach((w) => {
    md += `- **Wave ${w.wave}:** ${w.agents.map((a) => a.id).join(', ')} — Wall Clock: ${(w.wallClockMs / 1000).toFixed(2)}s\n`;
  });

  md += `\n---\n\n## 📋 Agent Summaries\n\n`;

  const agentTitles = {
    analyst: '🔍 Analyst Agent',
    uiux: '🎨 UI/UX Expert Agent',
    developer: '⚡ Developer Agent (Backend)',
    mobileDeveloper: '📱 Mobile Developer Agent (React Native/Expo)',
    tester: '🧪 Tester Agent'
  };

  for (const [id, title] of Object.entries(agentTitles)) {
    const agentData = context[id];
    if (agentData) {
      md += `### ${title}\n`;
      md += `**Summary:** ${agentData.summary || 'No summary provided.'}\n\n`;
      if (agentData.open_questions && agentData.open_questions.length > 0) {
        md += `**Open Questions / Ambiguities:**\n`;
        agentData.open_questions.forEach((q) => (md += `- ${q}\n`));
        md += `\n`;
      }
    }
  }

  md += `---\n\n## 🛡️ Verification & Acceptance Criteria Audit\n\n`;
  md += `- **Total Acceptance Criteria Evaluated:** ${verification.totalAcceptanceCriteria}\n`;
  md += `- **Uncovered Criteria Count:** ${verification.uncoveredCount}\n\n`;

  if (verification.uncoveredCount > 0) {
    md += `### ⚠️ Uncovered Criteria Details:\n`;
    verification.uncovered.forEach((item) => (md += `- ❌ ${item}\n`));
  } else {
    md += `✅ **All acceptance criteria were verified and mapped to test cases!**\n`;
  }

  return md;
}

main();
