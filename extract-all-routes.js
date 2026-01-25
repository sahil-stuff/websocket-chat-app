/**
 * Extract all routes from backend route files
 */

const fs = require('fs');
const path = require('path');

const routesDir = './src/routes';
const routes = [];

// Read all route files
const routeFiles = fs.readdirSync(routesDir).filter(f => f.endsWith('.js') && f !== 'index.js');

console.log('📋 Extracting all backend routes...\n');

routeFiles.forEach(file => {
  const filePath = path.join(routesDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  
  const routeName = file.replace('.routes.js', '').replace('.js', '');
  console.log(`\n## ${routeName.toUpperCase()} ROUTES (${file})`);
  
  // Extract router.get, router.post, router.put, router.patch, router.delete
  const routeRegex = /router\.(get|post|put|patch|delete)\(['"]([^'"]+)['"]/g;
  let match;
  
  const fileRoutes = [];
  while ((match = routeRegex.exec(content)) !== null) {
    const method = match[1].toUpperCase();
    const endpoint = match[2];
    fileRoutes.push({ method, endpoint, file: routeName });
    console.log(`  ${method.padEnd(7)} ${endpoint}`);
  }
  
  routes.push(...fileRoutes);
});

console.log(`\n\n📊 Total routes found: ${routes.length}`);

// Group by method
const byMethod = routes.reduce((acc, r) => {
  acc[r.method] = (acc[r.method] || 0) + 1;
  return acc;
}, {});

console.log('\n📈 Routes by method:');
Object.entries(byMethod).forEach(([method, count]) => {
  console.log(`  ${method}: ${count}`);
});

// Save to JSON
fs.writeFileSync('backend-routes-extracted.json', JSON.stringify(routes, null, 2));
console.log('\n💾 Saved to backend-routes-extracted.json');
