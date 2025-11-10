import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pino from 'pino';
import pinoHttp from 'pino-http';
import uploadsRouter from './routes/uploads.js';
import recordsRouter from './routes/records.js';
import { ensureBucketsExist } from './startup.js';

const app = express();
const logger = pino({ name: 'wedding-sign-backend', level: process.env.LOG_LEVEL || 'info' });
app.use(
	pinoHttp({
		logger,
		serializers: {
			req(req) {
				return { method: req.method, url: req.url };
			}
		}
	})
);
app.use(
	cors({
		origin: '*',
		allowedHeaders: ['Content-Type', 'Authorization']
	})
);
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/upload', uploadsRouter);
app.use('/', recordsRouter);

const port = Number(process.env.PORT || 8787);
app.listen(port, async () => {
	logger.info(`Server listening on http://localhost:${port}`);
	// 啟動後背景確保 Storage buckets 存在
	try {
		await ensureBucketsExist();
		logger.info('Storage buckets ensured');
	} catch (e: any) {
		logger.warn({ err: e?.message }, 'ensureBucketsExist failed (ignored)');
	}
});

