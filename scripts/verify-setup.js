#!/usr/bin/env node

/**
 * Verification Script - Checks if all dependencies and services are properly set up
 * Usage: node scripts/verify-setup.js
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';

const execAsync = promisify(exec);

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

const check = (condition, message) => {
  if (condition) {
    console.log(`${colors.green}✓${colors.reset} ${message}`);
    return true;
  } else {
    console.log(`${colors.red}✗${colors.reset} ${message}`);
    return false;
  }
};

const warn = (message) => {
  console.log(`${colors.yellow}⚠${colors.reset} ${message}`);
};

const info = (message) => {
  console.log(`${colors.blue}ℹ${colors.reset} ${message}`);
};

const section = (title) => {
  console.log(`\n${colors.blue}━━━ ${title} ━━━${colors.reset}`);
};

async function checkCommand(command, name) {
  try {
    await execAsync(`${command} --version`);
    return true;
  } catch {
    return false;
  }
}

async function checkPort(port) {
  return new Promise((resolve) => {
    const net = require('net');
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    server.listen(port);
  });
}

async function main() {
  console.log(`\n${colors.blue}${'═'.repeat(50)}${colors.reset}`);
  console.log(`${colors.blue}  Intuitive Setup Verification${colors.reset}`);
  console.log(`${colors.blue}${'═'.repeat(50)}${colors.reset}\n`);

  let allGood = true;

  // Check Node.js
  section('Node.js & Package Manager');
  const nodeVersion = await checkCommand('node', 'Node.js');
  const nodeGood = check(nodeVersion, 'Node.js installed');
  allGood = allGood && nodeGood;

  const pnpmVersion = await checkCommand('pnpm', 'pnpm');
  const pnpmGood = check(pnpmVersion, 'pnpm installed');
  if (!pnpmGood) {
    warn('pnpm not found. Install with: npm install -g pnpm');
  }
  allGood = allGood && pnpmGood;

  // Check environment file
  section('Configuration');
  const envExists = fs.existsSync('.env.local');
  check(envExists, '.env.local file exists');
  if (!envExists) {
    warn('Create .env.local by running: cp .env.example .env.local');
  }
  allGood = allGood && envExists;

  // Check node_modules
  section('Dependencies');
  const nodeModulesExists = fs.existsSync('node_modules');
  check(nodeModulesExists, 'node_modules installed');
  if (!nodeModulesExists) {
    warn('Install dependencies with: pnpm install');
  }
  allGood = allGood && nodeModulesExists;

  // Check required files
  section('Project Structure');
  const requiredFiles = [
    'package.json',
    'tsconfig.json',
    'next.config.mjs',
    'app/layout.tsx',
    'app/page.tsx',
    'prisma/schema.prisma',
  ];

  let filesGood = true;
  for (const file of requiredFiles) {
    const exists = fs.existsSync(file);
    check(exists, `${file}`);
    filesGood = filesGood && exists;
  }
  allGood = allGood && filesGood;

  // Check optional services
  section('Optional Services');
  const postgresAvailable = await checkCommand('psql', 'PostgreSQL');
  check(postgresAvailable, 'PostgreSQL CLI installed');

  const mongoAvailable = await checkCommand('mongosh', 'MongoDB Shell');
  check(mongoAvailable, 'MongoDB Shell installed');

  const ollamaAvailable = await checkCommand('ollama', 'Ollama');
  check(ollamaAvailable, 'Ollama installed');
  if (!ollamaAvailable) {
    info('Install Ollama from https://ollama.ai for AI features');
  }

  // Check ports
  section('Port Availability');
  const port3000Available = await checkPort(3000);
  if (port3000Available) {
    check(true, 'Port 3000 is available');
  } else {
    warn('Port 3000 is already in use. Use: pnpm dev -- -p 3001');
  }

  const port11434Available = await checkPort(11434);
  if (port11434Available) {
    info('Port 11434 (Ollama) is available');
  } else {
    info('Port 11434 (Ollama) may be in use');
  }

  // Summary
  section('Summary');
  if (allGood) {
    console.log(`\n${colors.green}✓ All checks passed! You're ready to start.${colors.reset}`);
    console.log(`\n${colors.green}Next steps:${colors.reset}`);
    console.log('  1. Start the development server: pnpm dev');
    console.log('  2. Open http://localhost:3000 in your browser');
    console.log('  3. Register an account');
    console.log('  4. Start building!\n');
  } else {
    console.log(
      `\n${colors.yellow}⚠ Some checks failed. Review the warnings above.${colors.reset}\n`
    );
    console.log('Read the documentation:');
    console.log('  • DOWNLOAD_SETUP.md - Step-by-step setup');
    console.log('  • QUICKSTART.md - Quick start guide');
    console.log('  • GETTING_STARTED.md - Detailed guide\n');
  }

  console.log(`${colors.blue}${'═'.repeat(50)}${colors.reset}\n`);

  process.exit(allGood ? 0 : 1);
}

main().catch((error) => {
  console.error(`${colors.red}Error:${colors.reset}`, error);
  process.exit(1);
});
