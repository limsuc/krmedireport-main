import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import axios from 'axios';
import drugClassificationData from './data/drug-classifications.json' with { type: 'json' };

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

interface MedicalDeviceReportItem {
  id: number;
  name: string;
  company: string;
  permitNo: string;
  grade: string;
  date: string;
  hira: string;
  price: string;
  category: string;
}

interface MedicalDeviceDetail {
  name: string;
  company: string;
  permitNo: string;
  permitType: string;
  permitDate: string;
  manufacturer: string;
  itemSerialNo: string;
  trackingManaged: string;
  cancellationType: string;
  cancellationDate: string;
  changedDate: string;
}

interface DrugRecallItem {
  id: number;
  detailPage: number;
  category: string;
  name: string;
  company: string;
  reason: string;
  enforced: string;
  recallCommandDate: string;
  itemSeq: string;
  businessNo: string;
  standardCode: string;
  classification: string;
}

interface DrugRecallDetail extends DrugRecallItem {
  companyAddress: string;
  companyPhone: string;
  manufactureNo: string;
  manufactureDate: string;
  expiry: string;
  packageUnit: string;
  recallStartDate: string;
  openEndDate: string;
  remark: string;
}

const MFDS_MEDICAL_DEVICE_API =
  'https://apis.data.go.kr/1471000/MdlpPrdlstPrmisnInfoService05/getMdlpPrdlstPrmisnList04';
const MFDS_DRUG_RECALL_SERVICE = 'https://apis.data.go.kr/1471000/MdcinRtrvlSleStpgeInfoService04';
const DRUG_CLASSIFICATIONS = drugClassificationData as Record<string, string>;
const DRUG_RECALL_ENDPOINTS = {
  medicine: {
    list: 'getMdcinRtrvlSleStpgelList03',
    detail: 'getMdcinRtrvlSleStpgeItem03',
    label: '의약품',
  },
  etc: {
    list: 'getMdcinRtrvlSleStpgelEtcList02',
    detail: 'getMdcinRtrvlSleStpgeEtcItem03',
    label: '의약품외',
  },
} as const;

function normalizeRequestedMonth(value: unknown) {
  const month = typeof value === 'string' ? value : '2026-05';
  return /^\d{4}-\d{2}$/.test(month) ? month : '2026-05';
}

function normalizePage(value: unknown) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

function formatPermitDate(value?: string) {
  if (!value || !/^\d{8}$/.test(value)) {
    return '-';
  }

  return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
}

function normalizeDateParam(value: unknown) {
  const date = typeof value === 'string' ? value : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '';
}

function toApiDate(value: string) {
  return value.replaceAll('-', '');
}

function extractApiItems(data: any) {
  const items = data?.body?.items || data?.response?.body?.items?.item || [];
  const list = Array.isArray(items) ? items : [items];

  return list
    .map((entry: any) => entry?.item || entry)
    .filter(Boolean);
}

function getTopCategory(items: MedicalDeviceReportItem[]) {
  const counts = new Map<string, number>();

  for (const item of items) {
    counts.set(item.category, (counts.get(item.category) || 0) + 1);
  }

  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
}

function getApiKey() {
  return (
    process.env.DATA_GO_KR_API_KEY ||
    '66bfc7330264f0b01afabc18e779c90b0c6b01912edd24abb1b64001546dfac4'
  );
}

function getServiceKey(apiKey: string) {
  return apiKey.includes('%') ? apiKey.trim() : encodeURIComponent(apiKey.trim());
}

function mapDetail(item: any): MedicalDeviceDetail {
  const permitTypeCode = item.PRMISN_STTEMNT ? String(item.PRMISN_STTEMNT) : '';

  return {
    name: item.PRDUCT || item.PRDLST_NM || item.ITEM_NM || '정보 없음',
    company: item.ENTRPS || item.ENTP_NM || '정보 없음',
    permitNo: item.PRDUCT_PRMISN_NO || '-',
    permitType: permitTypeCode ? `허가구분 ${permitTypeCode}` : '허가구분 정보 없음',
    permitDate: formatPermitDate(item.PRMISN_DT),
    manufacturer: item.MANUF_NM || '-',
    itemSerialNo: item.MDEQ_PRDLST_SN || '-',
    trackingManaged: item.TRCK_MNG_TRGT_YN === 'Y' ? '대상' : '비대상',
    cancellationType: item.RTRCN_DSCTN_DIVS_CD || '없음',
    cancellationDate: formatPermitDate(item.RTRCN_DSCTN_DT),
    changedDate: item.CHG_DT || '-',
  };
}

function getDrugRecallConfig(value: unknown) {
  return value === 'etc' ? DRUG_RECALL_ENDPOINTS.etc : DRUG_RECALL_ENDPOINTS.medicine;
}

function mapDrugRecall(item: any, id: number, detailPage: number, category: string): DrugRecallItem {
  const itemSeq = item.ITEM_SEQ ? String(item.ITEM_SEQ) : '-';

  return {
    id,
    detailPage,
    category,
    name: item.PRDUCT || '정보 없음',
    company: item.ENTRPS || '정보 없음',
    reason: item.RTRVL_RESN || '-',
    enforced: item.ENFRC_YN === 'Y' ? '강제' : '자율',
    recallCommandDate: formatPermitDate(item.RECALL_COMMAND_DATE || item.RTRVL_CMMND_DT),
    itemSeq,
    businessNo: item.BIZRNO || '-',
    standardCode: item.STD_CD || '-',
    classification: category === '의약품' ? DRUG_CLASSIFICATIONS[itemSeq] || '미분류' : '-',
  };
}

function mapDrugRecallDetail(item: any, id: number, detailPage: number, category: string): DrugRecallDetail {
  return {
    ...mapDrugRecall(item, id, detailPage, category),
    companyAddress: item.ENTRPS_ADRES || '-',
    companyPhone: item.ENTRPS_TELNO || '-',
    manufactureNo: item.MNFCTUR_NO || '-',
    manufactureDate: formatPermitDate(item.MNFCTUR_DT),
    expiry: item.USGPD || '-',
    packageUnit: item.PACKNG_UNIT || '-',
    recallStartDate: formatPermitDate(item.RTRVL_CMMND_DT),
    openEndDate: formatPermitDate(item.OPEN_END_DATE),
    remark: item.RM || '-',
  };
}

// API Routes
app.get('/api/v1/monthly-report', async (req, res) => {
  const requestedMonth = normalizeRequestedMonth(req.query.month);
  const pageNo = normalizePage(req.query.page);
  const pageSize = 100;
  const prmisnDt = requestedMonth.replace('-', '');
  const apiKey = getApiKey();

  if (!apiKey || apiKey.trim().length < 20) {
    return res.status(500).json({
      status: 'error',
      message: 'DATA_GO_KR_API_KEY is not configured.',
    });
  }

  try {
    console.log(`[API] Fetching MFDS medical device approvals for ${requestedMonth}...`);

    const serviceKey = getServiceKey(apiKey);
    const query = new URLSearchParams({
      type: 'json',
      pageNo: String(pageNo),
      numOfRows: String(pageSize),
      prmisnDt,
    });
    const response = await axios.get(`${MFDS_MEDICAL_DEVICE_API}?serviceKey=${serviceKey}&${query}`, {
      timeout: 10000,
    });

    const resultCode = response.data?.header?.resultCode || response.data?.response?.header?.resultCode;
    if (resultCode && resultCode !== '00') {
      return res.status(502).json({
        status: 'error',
        message: response.data?.header?.resultMsg || 'MFDS API returned an error.',
        raw: response.data?.header,
      });
    }

    const rawItems = extractApiItems(response.data);
    const data: MedicalDeviceReportItem[] = rawItems.map((item: any, index: number) => {
      const permitTypeCode = item.PRMISN_STTEMNT ? String(item.PRMISN_STTEMNT) : '';
      const productName = item.PRDUCT || item.PRDLST_NM || item.ITEM_NM || '정보 없음';

      return {
        id: (pageNo - 1) * pageSize + index + 1,
        name: productName,
        company: item.ENTRPS || item.ENTP_NM || '정보 없음',
        permitNo: item.PRDUCT_PRMISN_NO || '',
        grade: permitTypeCode ? `허가구분 ${permitTypeCode}` : '허가구분 정보 없음',
        date: formatPermitDate(item.PRMISN_DT),
        hira: '미연계',
        price: '-',
        category: productName,
      };
    });

    res.json({
      status: 'success',
      data,
      pagination: {
        page: pageNo,
        pageSize,
        total: response.data?.body?.totalCount || data.length,
        totalPages: Math.max(1, Math.ceil((response.data?.body?.totalCount || data.length) / pageSize)),
      },
      summary: {
        total: response.data?.body?.totalCount || data.length,
        topCategory: getTopCategory(data),
        highRisk: rawItems.filter((item: any) => String(item.PRMISN_STTEMNT) === '4').length,
        insuranceRate: 0,
      },
    });
  } catch (error: any) {
    console.error('[MFDS API ERROR]:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch data from MFDS API.',
      error: error.message,
    });
  }
});

app.get('/api/v1/device-detail', async (req, res) => {
  const permitNo = typeof req.query.permitNo === 'string' ? req.query.permitNo.trim() : '';
  const apiKey = getApiKey();

  if (!permitNo) {
    return res.status(400).json({
      status: 'error',
      message: 'permitNo query parameter is required.',
    });
  }

  if (!apiKey || apiKey.trim().length < 20) {
    return res.status(500).json({
      status: 'error',
      message: 'DATA_GO_KR_API_KEY is not configured.',
    });
  }

  try {
    console.log(`[API] Fetching MFDS medical device detail for ${permitNo}...`);

    const serviceKey = getServiceKey(apiKey);
    const query = new URLSearchParams({
      type: 'json',
      pageNo: '1',
      numOfRows: '1',
      prductPrmisnNo: permitNo,
    });
    const response = await axios.get(`${MFDS_MEDICAL_DEVICE_API}?serviceKey=${serviceKey}&${query}`, {
      timeout: 10000,
    });

    const resultCode = response.data?.header?.resultCode || response.data?.response?.header?.resultCode;
    if (resultCode && resultCode !== '00') {
      return res.status(502).json({
        status: 'error',
        message: response.data?.header?.resultMsg || 'MFDS API returned an error.',
        raw: response.data?.header,
      });
    }

    const [item] = extractApiItems(response.data);
    if (!item) {
      return res.status(404).json({
        status: 'error',
        message: 'No medical device approval was found for the permit number.',
      });
    }

    res.json({
      status: 'success',
      data: mapDetail(item),
    });
  } catch (error: any) {
    console.error('[MFDS DETAIL API ERROR]:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch detail data from MFDS API.',
      error: error.message,
    });
  }
});

app.get('/api/v1/drug-recalls', async (req, res) => {
  const categoryKey = req.query.category === 'etc' ? 'etc' : 'medicine';
  const config = getDrugRecallConfig(categoryKey);
  const pageNo = normalizePage(req.query.page);
  const requestedDate = normalizeDateParam(req.query.date);
  const apiDate = requestedDate ? toApiDate(requestedDate) : '';
  const pageSize = 100;
  const apiKey = getApiKey();

  if (!apiKey || apiKey.trim().length < 20) {
    return res.status(500).json({
      status: 'error',
      message: 'DATA_GO_KR_API_KEY is not configured.',
    });
  }

  try {
    console.log(`[API] Fetching MFDS drug recalls (${categoryKey}) page ${pageNo}...`);

    const serviceKey = getServiceKey(apiKey);
    const endpoint = `${MFDS_DRUG_RECALL_SERVICE}/${config.list}`;

    if (apiDate) {
      const scanPageSize = 100;
      const maxScanPages = 20;
      const matches: DrugRecallItem[] = [];
      let scannedTotal = 0;
      let latestDate = '-';

      for (let scanPage = 1; scanPage <= maxScanPages; scanPage += 1) {
        const query = new URLSearchParams({
          type: 'json',
          pageNo: String(scanPage),
          numOfRows: String(scanPageSize),
        });
        const response = await axios.get(`${endpoint}?serviceKey=${serviceKey}&${query}`, {
          timeout: 10000,
        });

        const resultCode = response.data?.header?.resultCode || response.data?.response?.header?.resultCode;
        if (resultCode && resultCode !== '00') {
          return res.status(502).json({
            status: 'error',
            message: response.data?.header?.resultMsg || 'MFDS API returned an error.',
            raw: response.data?.header,
          });
        }

        const rawItems = extractApiItems(response.data);
        if (scanPage === 1 && rawItems[0]) {
          latestDate = formatPermitDate(rawItems[0].RECALL_COMMAND_DATE || rawItems[0].RTRVL_CMMND_DT);
        }

        rawItems.forEach((item: any, index: number) => {
          const sourceDate = item.RECALL_COMMAND_DATE || item.RTRVL_CMMND_DT || '';
          if (sourceDate === apiDate) {
            const detailPage = (scanPage - 1) * scanPageSize + index + 1;
            matches.push(mapDrugRecall(item, detailPage, detailPage, config.label));
          }
        });

        scannedTotal = response.data?.body?.totalCount || response.data?.response?.body?.totalCount || scannedTotal;
        if (rawItems.length < scanPageSize || (scannedTotal && scanPage * scanPageSize >= scannedTotal)) {
          break;
        }
      }

      const start = (pageNo - 1) * pageSize;
      const data = matches.slice(start, start + pageSize);

      return res.json({
        status: 'success',
        data,
        pagination: {
          page: pageNo,
          pageSize,
          total: matches.length,
          totalPages: Math.max(1, Math.ceil(matches.length / pageSize)),
        },
        summary: {
          total: matches.length,
          latestDate,
          enforced: matches.filter((item) => item.enforced === '강제').length,
          category: config.label,
          filteredDate: requestedDate,
        },
      });
    }

    const query = new URLSearchParams({
      type: 'json',
      pageNo: String(pageNo),
      numOfRows: String(pageSize),
    });
    const response = await axios.get(`${endpoint}?serviceKey=${serviceKey}&${query}`, {
      timeout: 10000,
    });

    const resultCode = response.data?.header?.resultCode || response.data?.response?.header?.resultCode;
    if (resultCode && resultCode !== '00') {
      return res.status(502).json({
        status: 'error',
        message: response.data?.header?.resultMsg || 'MFDS API returned an error.',
        raw: response.data?.header,
      });
    }

    const rawItems = extractApiItems(response.data);
    const data: DrugRecallItem[] = rawItems.map((item: any, index: number) => {
      const detailPage = (pageNo - 1) * pageSize + index + 1;
      return mapDrugRecall(item, detailPage, detailPage, config.label);
    });
    const total = response.data?.body?.totalCount || response.data?.response?.body?.totalCount || data.length;

    res.json({
      status: 'success',
      data,
      pagination: {
        page: pageNo,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      summary: {
        total,
        latestDate: data[0]?.recallCommandDate || '-',
        enforced: data.filter((item) => item.enforced === '강제').length,
        category: config.label,
        filteredDate: '',
      },
    });
  } catch (error: any) {
    console.error('[MFDS DRUG RECALL API ERROR]:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch drug recall data from MFDS API.',
      error: error.message,
    });
  }
});

app.get('/api/v1/drug-recall-detail', async (req, res) => {
  const categoryKey = req.query.category === 'etc' ? 'etc' : 'medicine';
  const config = getDrugRecallConfig(categoryKey);
  const detailPage = normalizePage(req.query.detailPage);
  const apiKey = getApiKey();

  if (!apiKey || apiKey.trim().length < 20) {
    return res.status(500).json({
      status: 'error',
      message: 'DATA_GO_KR_API_KEY is not configured.',
    });
  }

  try {
    console.log(`[API] Fetching MFDS drug recall detail (${categoryKey}) row ${detailPage}...`);

    const serviceKey = getServiceKey(apiKey);
    const detailEndpoint = `${MFDS_DRUG_RECALL_SERVICE}/${config.detail}`;
    const listEndpoint = `${MFDS_DRUG_RECALL_SERVICE}/${config.list}`;
    const query = new URLSearchParams({
      type: 'json',
      pageNo: String(detailPage),
      numOfRows: '1',
    });
    const listPageSize = 100;
    const listPage = Math.max(1, Math.ceil(detailPage / listPageSize));
    const listIndex = (detailPage - 1) % listPageSize;
    const listQuery = new URLSearchParams({
      type: 'json',
      pageNo: String(listPage),
      numOfRows: String(listPageSize),
    });
    const [response, listResponse] = await Promise.all([
      axios.get(`${detailEndpoint}?serviceKey=${serviceKey}&${query}`, {
        timeout: 10000,
      }),
      axios.get(`${listEndpoint}?serviceKey=${serviceKey}&${listQuery}`, {
        timeout: 10000,
      }),
    ]);

    const listResultCode = listResponse.data?.header?.resultCode || listResponse.data?.response?.header?.resultCode;
    if (listResultCode && listResultCode !== '00') {
      return res.status(502).json({
        status: 'error',
        message: listResponse.data?.header?.resultMsg || 'MFDS API returned an error.',
        raw: listResponse.data?.header,
      });
    }

    const resultCode = response.data?.header?.resultCode || response.data?.response?.header?.resultCode;
    if (resultCode && resultCode !== '00') {
      return res.status(502).json({
        status: 'error',
        message: response.data?.header?.resultMsg || 'MFDS API returned an error.',
        raw: response.data?.header,
      });
    }

    const [item] = extractApiItems(response.data);
    const listItem = extractApiItems(listResponse.data)[listIndex];
    if (!item) {
      return res.status(404).json({
        status: 'error',
        message: 'No drug recall detail was found for the selected record.',
      });
    }

    res.json({
      status: 'success',
      data: mapDrugRecallDetail({ ...listItem, ...item, ENFRC_YN: listItem?.ENFRC_YN }, detailPage, detailPage, config.label),
    });
  } catch (error: any) {
    console.error('[MFDS DRUG RECALL DETAIL API ERROR]:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch drug recall detail data from MFDS API.',
      error: error.message,
    });
  }
});

app.get('/api/v1/drug-classification', (req, res) => {
  const itemSeq = typeof req.query.itemSeq === 'string' ? req.query.itemSeq.trim() : '';

  if (!/^\d+$/.test(itemSeq)) {
    return res.status(400).json({
      status: 'error',
      message: 'A valid itemSeq query parameter is required.',
    });
  }

  res.setHeader('Cache-Control', 'public, s-maxage=31536000, stale-while-revalidate=604800');
  res.json({
    status: 'success',
    data: {
      itemSeq,
      classification: DRUG_CLASSIFICATIONS[itemSeq] || '미분류',
    },
  });
});

app.get('/api/v1/drug-classifications', (req, res) => {
  const rawItemSeqs = typeof req.query.itemSeqs === 'string' ? req.query.itemSeqs : '';
  const itemSeqs = [...new Set(rawItemSeqs.split(',').map((value) => value.trim()).filter((value) => /^\d+$/.test(value)))]
    .sort()
    .slice(0, 100);

  if (itemSeqs.length === 0) {
    return res.status(400).json({
      status: 'error',
      message: 'At least one valid itemSeq is required.',
    });
  }

  const classifications = Object.fromEntries(
    itemSeqs.map((itemSeq) => [itemSeq, DRUG_CLASSIFICATIONS[itemSeq] || '미분류']),
  );

  res.setHeader('Cache-Control', 'public, s-maxage=31536000, stale-while-revalidate=604800');
  res.json({
    status: 'success',
    data: classifications,
  });
});

// Vite middleware flow
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Start local server if not running in Vercel
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

export default app;
