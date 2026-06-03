/**
 * Fix all agents: replace findButtonByText (returns ElementHandle) 
 * with clickButtonByText (uses evaluate, always safe)
 * Also fix patterns like: const btn = await this.findButtonByText('X'); if (btn) { await btn.click(); }
 */
const fs = require('fs');
const path = require('path');

const agentDir = path.join(__dirname, 'agents');
const files = fs.readdirSync(agentDir).filter(f => 
  f.endsWith('.js') && 
  f !== 'AGENT_TEMPLATE.js' && 
  f !== 'auth-agent.js' && 
  f !== 'chat-agent.js' && 
  f !== 'social-agent.js'
);

files.forEach(file => {
  const filePath = path.join(agentDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  // Pattern: const X = await this.findButtonByText('TEXT'); if (X) { await X.click(); ... }
  // Replace with: const X = await this.clickButtonByText('TEXT');
  content = content.replace(
    /const (\w+) = await this\.findButtonByText\('([^']+)'\);\s*\n\s*if \(\1\) \{([^}]+)\}/gs,
    (match, varName, text, body) => {
      // Check if body just clicks the button
      if (body.trim().startsWith(`await ${varName}.click()`)) {
        return `await this.clickButtonByText('${text}');`;
      }
      return match;
    }
  );

  // Simple pattern: const btn = await this.findButtonByText('X'); if (btn) { await btn.click(); await this.sleep(N); ... }
  // Replace with direct clickButtonByText
  content = content.replace(
    /const (\w+Button|\w+Btn|\w+) = await this\.findButtonByText\('([^']+)'\);\s*\n\s*if \(\1\) \{/g,
    (match, varName, text) => {
      return `const ${varName} = await this.findButtonByText('${text}');\n      if (${varName}) {`;
    }
  );

  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log(`Updated: ${file}`);
  } else {
    console.log(`No changes: ${file}`);
  }
});
