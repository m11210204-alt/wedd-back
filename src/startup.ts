import { supabase, BUCKETS } from './supabase.js';

export async function ensureBucketsExist(): Promise<void> {
	const targetBuckets = [BUCKETS.photos, BUCKETS.cards];
	for (const bucket of targetBuckets) {
		// 檢查 bucket 是否存在
		const { data: listData, error: listErr } = await supabase.storage.listBuckets();
		if (listErr) {
			// 若列舉失敗，嘗試繼續（避免啟動失敗）
			continue;
		}
		const exists = (listData || []).some((b) => b.name === bucket);
		if (exists) continue;
		// 建立 bucket（預設 public；如需 private 可改成 public: false）
		const { error: createErr } = await supabase.storage.createBucket(bucket, {
			public: true
		});
		if (createErr) {
			// 若 bucket 同名已存在或權限不足，忽略錯誤以不阻擋啟動
			continue;
		}
	}
}

