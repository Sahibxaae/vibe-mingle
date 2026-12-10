# VibeMingle

Instant 1-on-1 chat with End-to-End Encryption (ECDH + AES-256-GCM), country geolocation, and anti-duplicate-tab protection.

---

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start both the signaling server and frontend:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173`. To test matching locally as a second user, open a second **Incognito** window (normal tabs in the same browser share a `clientId` so one user cannot hold duplicate sessions).

---

## Deploy Frontend & Backend on Separate Platforms (Free)

### Step 1: Deploy Backend on Render (Free)

1. Push this repo to **GitHub**.
2. Go to [render.com](https://render.com) -> **New +** -> **Web Service** -> select your repo.
3. Configure:
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
4. Click **Create Web Service** and copy your backend URL (e.g. `https://vibemingle-api.onrender.com`).

---

### Step 2: Deploy Frontend on Vercel or Cloudflare Pages (Free)

#### Option A: Vercel
1. Go to [vercel.com](https://vercel.com) -> **Add New Project** -> import the same GitHub repo.
2. **Framework Preset:** `Vite`
3. **Build Command:** `npm run build`
4. **Output Directory:** `dist`
5. Add **Environment Variable**:
   - **Name:** `VITE_SIGNALING_URL`
   - **Value:** `https://vibemingle-api.onrender.com` *(your Render URL from Step 1, no trailing slash)*
6. Click **Deploy** and copy your frontend URL (e.g. `https://vibemingle.vercel.app`).

#### Option B: Cloudflare Pages
1. Go to **Cloudflare Dashboard** -> **Workers & Pages** -> **Create** -> **Pages** -> connect GitHub repo.
2. **Build command:** `npm run build`
3. **Build output directory:** `dist`
4. Add **Environment Variable**:
   - `VITE_SIGNALING_URL` = `https://vibemingle-api.onrender.com`

---

### Step 3: Lock Backend CORS to Your Frontend URL

1. Go back to your **Render** Web Service -> **Environment**.
2. Add **Environment Variable**:
   - **Key:** `CLIENT_ORIGIN`
   - **Value:** `https://vibemingle.vercel.app` *(comma-separated if you have multiple domains)*
3. Save — Render will restart automatically.
