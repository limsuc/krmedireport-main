import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const API_URL =
  'https://apis.data.go.kr/1471000/DrugPrdtPrmsnInfoService07/getDrugPrdtPrmsnInq07';
const PAGE_SIZE = 500;
const CONCURRENCY = 4;
const apiKey = process.env.DATA_GO_KR_API_KEY;

if (!apiKey) {
  throw new Error('DATA_GO_KR_API_KEY is required.');
}

function getItems(data) {
  const items = data?.body?.items || data?.response?.body?.items?.item || [];
  return (Array.isArray(items) ? items : [items])
    .map((entry) => entry?.item || entry)
    .filter(Boolean);
}

async function fetchPage(pageNo) {
  const query = new URLSearchParams({
    serviceKey: apiKey,
    type: 'json',
    pageNo: String(pageNo),
    numOfRows: String(PAGE_SIZE),
  });
  const response = await fetch(`${API_URL}?${query}`);

  if (!response.ok) {
    throw new Error(`Page ${pageNo} failed with HTTP ${response.status}.`);
  }

  const data = await response.json();
  if (data?.header?.resultCode !== '00') {
    throw new Error(`Page ${pageNo} failed: ${data?.header?.resultMsg || 'Unknown API error'}`);
  }

  return data;
}

const firstPage = await fetchPage(1);
const totalCount = Number(firstPage?.body?.totalCount || 0);
const totalPages = Math.ceil(totalCount / PAGE_SIZE);
const pages = Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => index + 2);
const allItems = [...getItems(firstPage)];

async function worker() {
  while (pages.length > 0) {
    const pageNo = pages.shift();
    if (!pageNo) {
      return;
    }

    const data = await fetchPage(pageNo);
    allItems.push(...getItems(data));
    console.log(`Loaded ${pageNo}/${totalPages}`);
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pages.length) }, () => worker()));

const classifications = Object.fromEntries(
  allItems
    .filter((item) => item.ITEM_SEQ)
    .map((item) => [
      String(item.ITEM_SEQ),
      String(item.SPCLTY_PBLC || '').includes('전문')
        ? '전문의약품'
        : String(item.SPCLTY_PBLC || '').includes('일반')
          ? '일반의약품'
          : '미분류',
    ])
    .sort(([left], [right]) => left.localeCompare(right)),
);

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const outputPath = path.resolve(currentDir, '../data/drug-classifications.json');
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, `${JSON.stringify(classifications)}\n`, 'utf8');

console.log(`Saved ${Object.keys(classifications).length} classifications to ${outputPath}`);
