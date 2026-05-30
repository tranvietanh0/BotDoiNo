import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const DATA_DIR = path.resolve('data');
const DATA_FILE = path.join(DATA_DIR, 'debts.json');

async function ensureDataFile() {
  await mkdir(DATA_DIR, { recursive: true });

  try {
    await readFile(DATA_FILE, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(DATA_FILE, JSON.stringify({ debts: [] }, null, 2));
  }
}

export async function loadDebts() {
  await ensureDataFile();

  const raw = await readFile(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed.debts)) {
    throw new Error('data/debts.json is invalid: expected a debts array.');
  }

  return parsed.debts;
}

export async function saveDebts(debts) {
  await mkdir(DATA_DIR, { recursive: true });

  const tempFile = `${DATA_FILE}.${process.pid}.tmp`;
  await writeFile(tempFile, JSON.stringify({ debts }, null, 2));
  await rename(tempFile, DATA_FILE);
}

export function createDebtId(existingDebts) {
  const existingIds = new Set(existingDebts.map((debt) => debt.id));

  for (let i = 0; i < 10; i += 1) {
    const id = randomUUID().slice(0, 8);
    if (!existingIds.has(id)) return id;
  }

  throw new Error('Could not generate a unique debt id.');
}
