/**
 * Second pass fix - replace ALL remaining has-text patterns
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

  // Fix: this.page.$('button:has-text("X")') -> this.findButtonByText('X')
  // Fix: page2.$('button:has-text("X")') -> page2.evaluate(...)
  
  // Pattern 1: this.page.$('button:has-text("TEXT")')
  content = content.replace(/this\.page\.\$\('button:has-text\("([^"]+)"\)'\)/g, 
    (m, text) => `this.findButtonByText('${text}')`);
  
  // Pattern 2: page2.$('button:has-text("TEXT")')  
  content = content.replace(/page2\.\$\('button:has-text\("([^"]+)"\)'\)/g,
    (m, text) => `await page2.evaluateHandle((t) => { const b = Array.from(document.querySelectorAll('button')); return b.find(x => x.textContent.includes(t)) || null; }, '${text}').then(h => h.asElement())`);

  // Pattern 3: any remaining has-text in page.$
  content = content.replace(/\.page\.\$\('[^']*:has-text\([^)]+\)'\)/g, (m) => {
    const textMatch = m.match(/:has-text\("([^"]+)"\)/);
    if (textMatch) return `.findButtonByText('${textMatch[1]}')`;
    return m;
  });

  if (content !== original) {
    fs.writeFileSync(filePath, content);
    const count = (original.match(/has-text/g) || []).length - (content.match(/has-text/g) || []).length;
    totalFixed += count;
    console.log(`Fixed in ${file}`);
  }
});

console.log(`Done. Total fixed: ${totalFixed}`);
