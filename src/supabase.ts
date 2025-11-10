import { createClient } from '@supabase/supabase-js';

const requiredEnv = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'] as const;
for (const key of requiredEnv) {
	if (!process.env[key]) {
		throw new Error(`Missing environment variable: ${key}`);
	}
}

export const supabase = createClient(
	process.env.SUPABASE_URL as string,
	process.env.SUPABASE_SERVICE_ROLE_KEY as string,
	{
		auth: { persistSession: false, autoRefreshToken: false }
	}
);

export const BUCKETS = {
	photos: process.env.PHOTOS_BUCKET || 'photos',
	cards: process.env.CARDS_BUCKET || 'cards'
};

