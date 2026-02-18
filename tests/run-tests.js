/**
 * run-tests.js — ShortBlock test runner
 *
 * Usage: node tests/run-tests.js
 */

const { getResults, resetResults } = require("./test-helpers");

const testFiles = [
  "./test-selectors.js",
  "./test-storage.js",
  "./test-blocker-logic.js",
  "./test-background.js",
  "./test-hardening-regressions.js",
];

console.log("━".repeat(60));
console.log("  🛡️  ShortBlock — Unit Test Suite");
console.log("━".repeat(60));

let totalPassed = 0;
let totalFailed = 0;
let totalSuites = 0;
const allFailures = [];

for (const file of testFiles) {
  resetResults();
  console.log(`\n${"─".repeat(60)}`);
  console.log(`  📂 ${file}`);
  console.log("─".repeat(60));

  try {
    require(file);
  } catch (err) {
    console.log(`\n  💥 FATAL ERROR in ${file}:`);
    console.log(`     ${err.message}`);
    console.log(err.stack);
    totalFailed++;
    continue;
  }

  const { suites, passed, failed, failures } = getResults();
  totalSuites += suites;
  totalPassed += passed;
  totalFailed += failed;
  allFailures.push(...failures);
}

// ── Summary ──────────────────────────────────────────────────────────────────
console.log(`\n${"━".repeat(60)}`);
console.log("  📊 RESULTS");
console.log("━".repeat(60));
console.log(`  Suites:  ${totalSuites}`);
console.log(`  Passed:  ${totalPassed} ✅`);
console.log(`  Failed:  ${totalFailed} ❌`);
console.log(`  Total:   ${totalPassed + totalFailed}`);

if (allFailures.length > 0) {
  console.log(`\n  ── FAILURES ──`);
  for (const f of allFailures) {
    console.log(`  ❌ [${f.suite}] ${f.test}`);
    console.log(`     ${f.error}`);
  }
}

console.log("━".repeat(60));

if (totalFailed > 0) {
  console.log(`\n  ⚠️  ${totalFailed} test(s) FAILED\n`);
  process.exit(1);
} else {
  console.log(`\n  🎉 All ${totalPassed} tests PASSED\n`);
  process.exit(0);
}
