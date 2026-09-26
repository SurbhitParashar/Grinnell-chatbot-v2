import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';

const require = createRequire(new URL('../mobile/package.json', import.meta.url));
const { toQR } = require('toqr');
const address = process.argv[2];
if (!address?.startsWith('exp://')) throw new Error('Pass the exp:// address printed by Expo.');
const cells = toQR(address);
const size = Math.sqrt(cells.length);
const border = 4;
let blocks = '';
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
  if (cells[y * size + x]) blocks += `<rect x="${x + border}" y="${y + border}" width="1" height="1"/>`;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="396" height="396" viewBox="0 0 ${size + border * 2} ${size + border * 2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><g fill="black">${blocks}</g></svg>`;
await mkdir(new URL('../test-results/', import.meta.url), { recursive: true });
await writeFile(new URL('../test-results/expo-go.svg', import.meta.url), svg);
console.log(`Saved Expo Go QR code for ${address} to test-results/expo-go.svg`);
