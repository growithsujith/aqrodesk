# Aqro Desk

Small business desk for quotes, invoices, client projects, tasks, leads, and monthly revenue charts—with Google Sign-In and shared live team data for up to 6 users.

## Setup (Supabase + Google Login + Vercel)

### 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor**, paste the contents of `supabase-setup.sql`, and click **Run**.
3. Add your team's Google emails (up to 6) into `public.allowed_users`:
   ```sql
   insert into public.allowed_users (email, name) values
     ('you@gmail.com', 'Owner'),
     ('teammate@gmail.com', 'Teammate');
   ```

### 2. Enable Google Sign-In
1. In **Google Cloud Console** → **APIs & Services** → **Credentials**, create an **OAuth 2.0 Client ID** (Web application).
   - Add your Supabase callback URL (`https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`) under **Authorized redirect URIs**.
2. In **Supabase Dashboard** → **Authentication** → **Providers** → **Google**, enable Google and paste your Client ID and Client Secret.
3. In **Supabase Dashboard** → **Authentication** → **URL Configuration**:
   - Set **Site URL** to your Vercel URL (e.g. `https://aqrodesk.vercel.app`).
   - Add your Vercel URL (and `http://localhost:*` if testing locally) to **Redirect URLs**.

### 3. Add your Supabase keys to `config.js`
Open `config.js` and replace `YOUR_SUPABASE_URL` and `YOUR_SUPABASE_ANON_KEY` with your values from **Supabase Dashboard → Project Settings → API**, then push to `main`.

### 4. Deploy on Vercel
1. Import `growithsujith/aqrodesk` in Vercel.
2. Set **Framework Preset** to **Other**, leave **Build Command** empty, and leave **Output Directory** empty.
3. Click **Deploy**.
