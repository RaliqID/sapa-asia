import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCKS, RULES, evaluateCountry, summarize } from '../landing/profile/parity.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const jsonOnly = args.includes('--json');
const countryIndex = args.indexOf('--country');
const targetCountry = countryIndex > -1 ? String(args[countryIndex + 1] ?? '').toUpperCase() : null;
const ruleMeta = new Map(RULES.map(rule => [rule.id, rule]));

async function readText(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function countStatus(results) {
  const counts = { LENGKAP: 0, PARSIAL: 0, KOSONG: 0 };
  for (const result of results) counts[result.status] = (counts[result.status] ?? 0) + 1;
  return counts;
}

function weakestRules(block, results) {
  return block.rules
    .map(ruleId => ({
      ruleId,
      failed: results.filter(result => result.failed.some(item => item.ruleId === ruleId)).length,
    }))
    .sort((left, right) => right.failed - left.failed);
}

function printSummary(report, results) {
  const counts = countStatus(results);
  const total = report.total;
  const lines = [];
  lines.push(`Audit Paritas Konten P0 · ${total} negara`);
  lines.push(`Status: LENGKAP ${counts.LENGKAP} · PARSIAL ${counts.PARSIAL} · KOSONG ${counts.KOSONG}`);
  lines.push(`parityScore: ${report.parityScore.toFixed(4)} (${(report.parityScore * 100).toFixed(1)}%)`);
  lines.push('Laporan: assets/reports/profile-parity.json');
  lines.push('');
  const ranked = BLOCKS
    .map(block => ({ block, ...report.perBlock[block.id] }))
    .sort((left, right) => left.score - right.score)
    .slice(0, 10);
  lines.push(`Blok terlemah (${ranked.length} dari ${BLOCKS.length}):`);
  lines.push(`${'blok'.padEnd(12)}${'lulus'.padEnd(10)}${'skor'.padEnd(9)}aturan gagal (negara)`);
  for (const entry of ranked) {
    const rules = weakestRules(entry.block, results)
      .filter(rule => rule.failed > 0)
      .map(rule => `${rule.ruleId}:${rule.failed}`)
      .join(' ');
    lines.push(
      `${entry.block.id.padEnd(12)}${`${entry.passed}/${entry.total}`.padEnd(10)}${`${(entry.score * 100).toFixed(1)}%`.padEnd(9)}${rules || '-'}`,
    );
  }
  lines.push('');
  lines.push('Aturan P0:');
  for (const rule of RULES) {
    if (rule.evaluated === false) {
      lines.push(`  ${rule.id} [${rule.tier}] ${rule.title}`);
      continue;
    }
    const failed = results.filter(result => result.failed.some(item => item.ruleId === rule.id)).length;
    lines.push(`  ${rule.id} ${String(total - failed).padStart(2)}/${total} lulus · ${rule.title}`);
  }
  process.stdout.write(lines.join('\n') + '\n');
}

function printCountryDetail(results, countryId) {
  const result = results.find(entry => entry.countryId === countryId);
  if (!result) {
    process.stdout.write(`\nNegara "${countryId}" tidak ada di katalog.\n`);
    return;
  }
  const lines = ['', `Detail ${result.countryId} · status ${result.status} · ${result.failed.length} pelanggaran`];
  const byRule = new Map();
  for (const item of result.failed) {
    if (!byRule.has(item.ruleId)) byRule.set(item.ruleId, []);
    byRule.get(item.ruleId).push(item);
  }
  for (const [ruleId, items] of byRule) {
    const meta = ruleMeta.get(ruleId);
    lines.push(`  ${ruleId} ${meta ? meta.title : ''} (${items.length})`);
    for (const item of items) lines.push(`    - ${item.path}: ${item.message}`);
  }
  if (!result.failed.length) lines.push('  Tidak ada pelanggaran P0.');
  process.stdout.write(lines.join('\n') + '\n');
}

async function main() {
  const catalog = JSON.parse(await readFile(join(root, 'assets', 'geo', 'country-catalog.json'), 'utf8'));
  const results = await Promise.all(catalog.countries.map(async country => {
    const [profileText, dossierText] = await Promise.all([
      readText(join(root, 'assets', 'profiles', `${country.id}.json`)),
      readText(join(root, 'assets', 'dossiers', `${country.id}.json`)),
    ]);
    return evaluateCountry(country.id, profileText, dossierText);
  }));
  const summary = summarize(results);
  const report = {
    generatedAt: new Date().toISOString(),
    parityScore: summary.parityScore,
    perBlock: summary.perBlock,
    perCountry: summary.perCountry,
    total: summary.total,
  };
  const reportPath = join(root, 'assets', 'reports', 'profile-parity.json');
  await mkdir(dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');

  if (jsonOnly) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    printSummary(report, results);
    if (targetCountry) printCountryDetail(results, targetCountry);
  }
  return results.length === 48 && results.every(result => result.status === 'LENGKAP') ? 0 : 1;
}

process.exitCode = await main();
