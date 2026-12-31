# Aqro Desk

Small business desk for quotes, invoices, client projects, tasks, leads, and monthly revenue charts—with Username & Password login and shared live team data for up to 6 users.

## Setup (Supabase + Username/Password + Vercel)

### 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor**, paste the contents of `supabase-setup.sql`, and click **Run**.

### 2. Create up to 6 team user accounts
1. In **Supabase Dashboard** → **Authentication** → **Users** → **Add user** → **Create new user**:
   - Use `<username>@aqro.local` as the email (for example, `sujith@aqro.local` so they can sign in by typing just `sujith`) and set their password.
   - Make sure **Auto Confirm User** is checked.
2. Add those same entries (up to 6) to `public.allowed_users` in the **SQL Editor**:
   ```sql
   insert into public.allowed_users (email, name) values
     ('sujith@aqro.local', 'Sujith'),
     ('member2@aqro.local', 'Member 2');
   ```
   *(If you prefer disabling public signups, turn off **Enable email signups** under **Authentication → Providers → Email** so only accounts you create in the dashboard can sign in.)*

### 3. Add your Supabase keys to `config.js`
Open `config.js` and replace `YOUR_SUPABASE_URL` and `YOUR_SUPABASE_ANON_KEY` with your values from **Supabase Dashboard → Project Settings → API**, then push to `main`.

### 4. Deploy on Vercel
1. Import `growithsujith/aqrodesk` in Vercel.
2. Set **Framework Preset** to **Other**, leave **Build Command** empty, and leave **Output Directory** empty.
3. Click **Deploy**.
