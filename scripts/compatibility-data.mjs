import fs from 'node:fs';
import path from 'node:path';
import { platforms } from '../src/shared.mjs';

export const statuses = ['works', 'partial', 'broken', 'unverified'];
export const systems = { windows: 'Windows', linux: 'Linux', mac: 'macOS' };
const validDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
};

export function readCompatibility(root, plugins) {
  const dir = path.join(root, 'data', 'compatibility');
  const files = new Set(fs.readdirSync(dir));
  const records = new Map();
  for (const plugin of plugins) {
    const filename = plugin.slug + '.json';
    files.delete(filename);
    const record = JSON.parse(fs.readFileSync(path.join(dir, filename), 'utf8'));
    if (record.slug !== plugin.slug || record.upstream !== plugin.url || !Array.isArray(record.tested) ||
        !Array.isArray(record.knownIssues) || record.knownIssues.some(issue => typeof issue !== 'string' || !issue.trim()) ||
        JSON.stringify(record.catalog?.gimp) !== JSON.stringify(plugin.v) ||
        JSON.stringify(record.catalog?.os) !== JSON.stringify(plugin.os.map(os => platforms[os]))) {
      throw new Error(`Invalid compatibility record for ${plugin.slug}`);
    }
    const keys = new Set();
    for (const test of record.tested) {
      const key = [test.gimp, test.os, test.date].join('/');
      if (!/^\d+\.\d+\.\d+$/.test(test.gimp) || !Object.hasOwn(systems, test.os) ||
          !validDate(test.date) || !statuses.includes(test.status) || typeof test.notes !== 'string' ||
          !test.notes.trim() || keys.has(key)) {
        throw new Error(`Invalid or duplicate compatibility test for ${plugin.slug}: ${key}`);
      }
      keys.add(key);
    }
    const latest = record.tested.filter(test => test.status !== 'unverified').map(test => test.date).sort().at(-1) ?? null;
    if (record.lastVerified !== latest) throw new Error(`lastVerified must match the most recent dated result for ${plugin.slug}`);
    records.set(plugin.slug, record);
  }
  if (files.size) throw new Error(`Unexpected compatibility files: ${[...files].join(', ')}`);
  return records;
}
