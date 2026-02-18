#!/usr/bin/env node

// Simple test runner wrapper to run tests with explicit exit
const cp = require('child_process');
const path = require('path');

const result = cp.spawnSync('node', ['tests/run-tests.js'], {
  cwd: __dirname,
  stdio: 'inherit',
  timeout: 60000
});

process.exit(result.status || 0);
