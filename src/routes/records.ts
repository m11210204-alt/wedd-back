import express from 'express';
import { supabase } from '../supabase.js';
import type { CreatedRecord, ListResult } from '../types.js';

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

export default router;

