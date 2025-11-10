## Wedding Sign 後端（Supabase 版本）

這個後端提供：
- 圖片上傳到 Supabase Storage（`photos` 與 `cards` bucket）
- 於 Postgres 表 `photos`、`cards` 建立紀錄（供 Realtime 推播）
- API 讀取已上傳的照片與卡片

### 為什麼選 Supabase
- Storage：可存照片與合成卡片
- Realtime：前端平板直接訂閱資料表變更即可即時收到「有新照片」
- Postgres：持久化作品清單，重啟後仍在

---

### 環境變數
請建立 `.env`（可參考 `env.example`）：

```
PORT=8787
SUPABASE_URL=你的 Supabase 專案 URL
SUPABASE_SERVICE_ROLE_KEY=你的 Service Role Key
PHOTOS_BUCKET=photos
CARDS_BUCKET=cards
```

> 注意：`SERVICE_ROLE_KEY` 必須妥善保管，只能在後端使用。

---

### 安裝與啟動
```
cd backend
pnpm i   # 或 npm i / yarn
pnpm dev # 啟動開發伺服器（預設 http://localhost:8787）
```

---

### 建立 Storage Bucket 與資料表
1) 在 Supabase Storage 建立 bucket：
- `photos`（可設 public）
- `cards`（可設 public）

2) 在 SQL Editor 建立資料表（可直接貼上以下）：

```sql
-- 照片：工作人員上傳的原始照片
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  created_at timestamptz not null default now()
);
alter table public.photos enable row level security;
create policy "read photos" on public.photos for select using (true);
create publication if not exists supabase_realtime;
alter publication supabase_realtime add table public.photos;

-- 卡片：賓客簽完合成的作品
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  guest_name text,
  source_photo_url text,
  created_at timestamptz not null default now()
);
alter table public.cards enable row level security;
create policy "read cards" on public.cards for select using (true);
alter publication supabase_realtime add table public.cards;
```

> 若你希望匿名前端可讀取全部卡片清單，上述 RLS policy 已開放 select。
> 若需更嚴格權限，可改用 Key Auth 或 JWT。

---

### API 一覽
- `POST /upload/photo`
  - multipart/form-data，欄位：`file`
  - 上傳到 `photos` bucket，並在 `photos` 表插入一筆（觸發 Realtime）
  - 回應：`{ id, url, created_at }`

- `POST /upload/card`
  - multipart/form-data，欄位：`file`
  - 選填欄位：`guestName`, `sourcePhotoUrl`
  - 上傳到 `cards` bucket，並在 `cards` 表插入一筆
  - 回應：`{ id, url, created_at, guest_name }`

- `GET /photos`
  - 取得已上傳照片清單（新到舊）

- `GET /cards`
  - 取得已上傳卡片清單（新到舊）

---

### 前端即時同步（範例）
平板（或瀏覽器）可直接使用 Supabase JS 訂閱 `photos`：

```ts
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);

supabase
  .channel('photos-realtime')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'photos' }, (payload) => {
    // payload.new.url 就是新的照片網址
    console.log('New photo:', (payload.new as any).url);
  })
  .subscribe();
```

同理，簽到牆可訂閱 `cards` 表的 INSERT 事件以即時顯示新成品。

---

### 與現有前端整合建議
- 工作人員端：拍照後呼叫 `POST /upload/photo`
- 賓客簽名完成後：將合成圖檔呼叫 `POST /upload/card`
- 平板：用 Supabase Realtime 訂閱 `photos` ；收到新照片後抓取 URL 顯示
- 簽到牆：頁面載入時 `GET /cards`，並訂閱 `cards` 的 INSERT 事件追加渲染

---

### 部署
- 可跑在任何 Node 環境（Vercel/Render/Fly/自架），只需設定環境變數
- 若 bucket 設為 private，請把 `getPublicUrl` 改為 `createSignedUrl` 並回傳簽名連結


