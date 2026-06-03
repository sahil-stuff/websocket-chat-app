const report = require('./reports/detailed-report.json');
const failures = [];
report.agentResults.forEach(a => {
  if (a.results) {
    a.results.filter(r => !r.passed).forEach(r => {
      failures.push({ agent: a.agent, test: r.test, error: r.error });
    });
  }
});
console.log('\n=== FAILURES (' + failures.length + ') ===');
failures.forEach(f => {
  console.log('\n[' + f.agent + '] FAIL: ' + f.test);
  if (f.error) console.log('  Error: ' + f.error.substring(0, 120));
});

console.log('\n=== SUMMARY ===');
report.agentResults.forEach(a => {
  const icon = a.failed === 0 ? '✅' : '⚠️';
  console.log(icon + ' ' + a.agent + ': ' + a.passed + '/' + a.total + ' (' + a.passRate + '%)');
});
console.log('\nTotal: ' + report.totalPassed + '/' + report.totalTests + ' passed (' + report.passRate + '%)');
