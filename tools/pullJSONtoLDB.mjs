import { compilePack } from '@foundryvtt/foundryvtt-cli';
import { promises as fs } from 'fs';

const MODULE_ID = process.cwd();
const yaml = false;

const packs = await fs.readdir('./src/packs');
// Optional: pass a pack name to compile a single pack only, e.g. npm run pullJSONtoLDB -- buildings
const only = process.argv[2];
for (const pack of packs) {
	if (pack === '.gitattributes') continue;
	if (only && pack !== only) continue;
	console.log('Packing ' + pack);
	await compilePack(`${MODULE_ID}/src/packs/${pack}`, `${MODULE_ID}/packs/${pack}`, { yaml });
}
