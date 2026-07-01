# MediReport

Monthly medical device approval dashboard using MFDS public data.

Production: https://krmedireport.vercel.app

## Features

- Monthly medical device approval list
- Month selector from January to the current month
- 100-row pagination using the MFDS API `pageNo`
- Basic approval detail page by product permit number
- Search by product name or company name within the loaded page

## Data Source

This project uses the Korean public data API:

- MFDS medical device product approval information
- Endpoint: `MdlpPrdlstPrmisnInfoService05/getMdlpPrdlstPrmisnList04`

The current detail page shows only basic approval information available from this API. HIRA insurance status and price data are not integrated yet.

## Environment

Create a local `.env` file if needed:

```env
DATA_GO_KR_API_KEY="YOUR_DATA_GO_KR_API_KEY"
```

The server has a fallback key for current development, but production should use the Vercel environment variable.

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Verification

```bash
npm run lint
npm run build
```

## API Routes

- `GET /api/v1/monthly-report?month=2026-05&page=1`
- `GET /api/v1/device-detail?permitNo=수신%2026-951%20호`
