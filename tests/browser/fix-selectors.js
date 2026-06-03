/**
 * Fix all invalid CSS selectors in agent files
 * Replaces Playwright-style button:has-text() with Puppeteer-compatible approach
 */

const fs = require('fs');
const path = require('path');

const agentDir = path.join(__dirname, 'agents');
const files = fs.readdirSync(agentDir).filter(f => f.endsWith('.js') && f !== 'AGENT_TEMPLATE.js');

let totalFixed = 0;

files.forEach(file => {
  const filePath = path.join(agentDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  // Replace: await this.page.$('button:has-text("X")') 
  // With:    await this.findButtonByText('X')
  content = content.replace(
    /await this\.page\.\$\('button:has-text\("([^"]+)"\)'\)/g,
    (match, text) => `await this.findButtonByText('${text}')`
  );

  // Replace: await this.page.$('button:has-text(\'X\')')
  content = content.replace(
    /await this\.page\.\$\('button:has-text\('([^']+)'\)'\)/g,
    (match, text) => `await this.findButtonByText('${text}')`
  );

  // Replace inside || chains: await this.page.$('button:has-text("X")') ||
  content = content.replace(
    /this\.page\.\$\('button:has-text\("([^"]+)"\)'\)/g,
    (match, text) => `this.findButtonByText('${text}')`
  );

  if (content !== original) {
    fs.writeFileSync(filePath, content);
    const count = (original.match(/has-text/g) || []).length;
    totalFixed += count;
    console.log(`Fixed ${count} selectors in ${file}`);
  }
});

console.log(`\nTotal fixed: ${totalFixed} selectors across ${files.length} files`);
