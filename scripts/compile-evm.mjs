// Compiles contracts/MemeToken.sol and writes src/chains/evm/artifact.json (abi + bytecode).
// Run with: npm run compile:evm. The output is committed so the app build does not need solc.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const solc = require('solc');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const source = readFileSync(resolve(root, 'contracts/MemeToken.sol'), 'utf8');
const input = {
  language: 'Solidity',
  sources: { 'MemeToken.sol': { content: source } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: 'paris', // no PUSH0, so it also deploys on chains that have not enabled it
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
  },
};

const findImports = (path) => {
  try {
    return { contents: readFileSync(resolve(root, 'node_modules', path), 'utf8') };
  } catch {
    return { error: `not found: ${path}` };
  }
};

const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
const errors = (output.errors ?? []).filter((e) => e.severity === 'error');
if (errors.length) {
  console.error(errors.map((e) => e.formattedMessage).join('\n'));
  process.exit(1);
}
const contract = output.contracts['MemeToken.sol'].MemeToken;
writeFileSync(
  resolve(root, 'src/chains/evm/artifact.json'),
  JSON.stringify({ contract: 'MemeToken', solc: solc.version(), abi: contract.abi, bytecode: `0x${contract.evm.bytecode.object}` }, null, 2) + '\n'
);
console.log('compiled MemeToken with', solc.version(), `(${contract.evm.bytecode.object.length / 2} bytes)`);
