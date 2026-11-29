# VibeMingle

Instant 1-on-1 video and text chat built with **React, TypeScript, Tailwind CSS, Socket.IO, and WebRTC**.

- **100% Free Stack:** Uses free Google STUN servers (`stun.l.google.com:19302`) and a Node.js + Socket.IO signaling server — no paid APIs or subscriptions required.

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
3. Open **two browser tabs** at `http://localhost:5173` and click **Start Video Chat** or **Start Text Chat** in both tabs to match and test live chat/video!

---

## Deploy for Free (No Experience Needed)

The easiest free way to deploy **both** the frontend and backend together in one place is **Render** (free tier):

1. Push this folder to a **GitHub** repository.
2. Go to [render.com](https://render.com) and sign in with GitHub.
3. Click **New +** -> **Web Service** and select your repository.
4. Use these settings:
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
5. Click **Create Web Service**. Render will give you a live `https://...onrender.com` URL (HTTPS is automatic, which is required for camera/mic access in browsers!).

> **Note on Render Free Tier:** Free services spin down after 15 minutes of inactivity, so the first visit after a break may take ~30 seconds to wake up. Also, some strict corporate/mobile networks require a TURN server for WebRTC; standard home Wi-Fi and most mobile networks work directly with the included free Google STUN servers.
