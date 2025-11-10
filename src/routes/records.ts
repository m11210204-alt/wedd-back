import express from 'express';
import { supabase } from '../supabase.js';
import type { CreatedRecord, ListResult } from '../types.js';

const CLAIM_STALE_AFTER_MS = Number(process.env.CLAIM_STALE_AFTER_MS || 2 * 60 * 1000);

async function releaseStaleClaims() {
	const cutoff = new Date(Date.now() - CLAIM_STALE_AFTER_MS).toISOString();
	const { error } = await supabase
		.from('photos')
		.update({ status: 'pending', claimed_by: null, claimed_at: null })
		.eq('status', 'claimed')
		.lt('claimed_at', cutoff);
	if (error) throw error;
}

async function claimNextPhoto(deviceId: string | null) {
	await releaseStaleClaims();
	for (let attempt = 0; attempt < 5; attempt++) {
		const { data: candidates, error } = await supabase
			.from('photos')
			.select('*')
			.or('status.is.null,status.eq.pending')
			.order('created_at', { ascending: true })
			.limit(1);
		if (error) throw error;
		if (!candidates || candidates.length === 0) return null;
		const candidate = candidates[0];
		const nowIso = new Date().toISOString();
		let query = supabase
			.from('photos')
			.update({ status: 'claimed', claimed_by: deviceId, claimed_at: nowIso })
			.eq('id', candidate.id);
		if (candidate.status === null) {
			query = query.is('status', null);
		} else {
			query = query.eq('status', candidate.status);
		}
		const { data: updated, error: updateError } = await query.select().single<CreatedRecord>();
		if (updateError) throw updateError;
		if (updated) {
			return updated;
		}
	}
	return null;
}

const router = express.Router();

router.get('/photos', async (_req, res) => {
	try {
		const { data, error } = await supabase.from('photos').select('*').order('created_at', { ascending: false });
		if (error) throw error;
		return res.json({ items: data } as ListResult<CreatedRecord>);
	} catch (e: any) {
		return res.status(500).json({ error: e.message || 'failed to list photos' });
	}
});

router.get('/cards', async (_req, res) => {
	try {
		const { data, error } = await supabase.from('cards').select('*').order('created_at', { ascending: false });
		if (error) throw error;
		return res.json({ items: data } as ListResult<CreatedRecord>);
	} catch (e: any) {
		return res.status(500).json({ error: e.message || 'failed to list cards' });
	}
});

router.post('/photos/claim', async (req, res) => {
	const deviceId = (req.body?.deviceId as string | undefined) || null;
	try {
		const claimed = await claimNextPhoto(deviceId);
		if (!claimed) return res.status(204).end();
		return res.json({ id: claimed.id, url: claimed.url, created_at: claimed.created_at });
	} catch (e: any) {
		return res.status(500).json({ error: e.message || 'failed to claim photo' });
	}
});

router.delete('/cards', async (req, res) => {
	const ids = req.body?.ids as string[] | undefined;
	if (!Array.isArray(ids) || ids.length === 0) {
		return res.status(400).json({ error: 'ids array is required' });
	}
	try {
		const { error } = await supabase.from('cards').delete().in('id', ids);
		if (error) throw error;
		return res.json({ deleted: ids.length });
	} catch (e: any) {
		return res.status(500).json({ error: e.message || 'failed to delete cards' });
	}
});

export default router;
