# Aqro Desk

Small business desk for quotes, invoices, client projects, tasks, leads, and monthly revenue charts—with Google Sign-In and shared live team data for up to 6 users.

## Allowed Team Emails (currently configured)
- `growwithsujith@gmail.com`
- `aqroindia@gmail.com`
- `nambuharisaran123@gmail.com`

## Setup (Supabase + Google Login + Vercel)

### 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor**, paste the contents of `supabase-setup.sql`, and click **Run**. This sets up `desk_state`, `allowed_users` (with the 3 emails above and a 6-user cap), Row Level Security, and Realtime sync.

### 2. Enable Google Sign-In
1. In **Google Cloud Console** → **APIs & Services** → **Credentials**, create an **OAuth 2.0 Client ID** (Web application) with Authorized redirect URI:
   `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`
2. In **Supabase Dashboard** → **Authentication** → **Providers** → **Google**, enable Google and paste your Client ID and Client Secret.
3. In **Supabase Dashboard** → **Authentication** → **URL Configuration**, set **Site URL** to your Vercel URL (e.g. `https://aqrodesk.vercel.app`) and add it to **Redirect URLs**.

### 3. Add your Supabase keys to `config.js`
Open `config.js` and replace `YOUR_SUPABASE_URL` and `YOUR_SUPABASE_ANON_KEY` with your values from **Supabase Dashboard → Project Settings → API**, then push to `main`.

### 4. Deploy on Vercel
1. Import `growithsujith/aqrodesk` in Vercel.
2. Set **Framework Preset** to **Other**, leave **Build Command** empty, and leave **Output Directory** empty.
3. Click **Deploy**.
