import express from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { supabase, BUCKETS } from '../supabase.js';
import type { CreatedRecord } from '../types.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

function buildObjectPath(filename: string) {
	const ext = path.extname(filename) || '.jpg';
	const now = new Date();
	const y = now.getUTCFullYear();
	const m = String(now.getUTCMonth() + 1).padStart(2, '0');
	const d = String(now.getUTCDate()).padStart(2, '0');
	return `${y}/${m}/${d}/${randomUUID()}${ext.toLowerCase()}`;
}

async function storeToBucket(bucket: string, file: Express.Multer.File) {
	const objectPath = buildObjectPath(file.originalname);
	const { error } = await supabase.storage.from(bucket).upload(objectPath, file.buffer, {
		contentType: file.mimetype,
		cacheControl: '31536000',
		upsert: false
	});
	if (error) throw error;
	const { data: publicUrl } = supabase.storage.from(bucket).getPublicUrl(objectPath);
	return { objectPath, publicUrl: publicUrl.publicUrl };
}

router.post('/photo', upload.single('file'), async (req, res) => {
	try {
		if (!req.file) return res.status(400).json({ error: 'file is required' });
		const { publicUrl } = await storeToBucket(BUCKETS.photos, req.file);
		const { data, error } = await supabase
			.from('photos')
			.insert({ url: publicUrl, status: 'pending' })
			.select()
			.single<CreatedRecord>();
		if (error) throw error;
		return res.status(201).json({ url: data.url, id: data.id, created_at: data.created_at });
	} catch (e: any) {
		return res.status(500).json({ error: e.message || 'upload failed' });
	}
});

router.post('/card', upload.single('file'), async (req, res) => {
	try {
		if (!req.file) return res.status(400).json({ error: 'file is required' });
		const guestName = (req.body?.guestName as string | undefined) || null;
		const sourcePhotoUrl = (req.body?.sourcePhotoUrl as string | undefined) || null;
		const photoId = (req.body?.photoId as string | undefined) || null;
		const { publicUrl } = await storeToBucket(BUCKETS.cards, req.file);
		const { data, error } = await supabase
			.from('cards')
			.insert({ url: publicUrl, guest_name: guestName, source_photo_url: sourcePhotoUrl })
			.select()
			.single<CreatedRecord>();
		if (error) throw error;
		if (photoId) {
			await supabase
				.from('photos')
				.update({ status: 'signed', claimed_by: null, claimed_at: null, signed_at: new Date().toISOString() })
				.eq('id', photoId);
		}
		return res
			.status(201)
			.json({ url: data.url, id: data.id, created_at: data.created_at, guest_name: data.guest_name });
	} catch (e: any) {
		return res.status(500).json({ error: e.message || 'upload failed' });
	}
});

export default router;
