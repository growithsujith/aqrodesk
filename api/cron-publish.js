// Vercel Serverless Function: Auto-publish due Instagram & LinkedIn posts
// Required Vercel Environment Variables:
// - SUPABASE_URL (e.g. https://goiyeexmzzyfweynykqp.supabase.co)
// - SUPABASE_SERVICE_ROLE_KEY (Supabase -> Project Settings -> API Keys -> service_role)
// Optional (for auto-posting):
// - IG_USER_ID, IG_ACCESS_TOKEN (Meta Graph API for Instagram Business account)
// - LINKEDIN_ORG_URN (e.g. urn:li:organization:123456), LINKEDIN_ACCESS_TOKEN
// - CRON_SECRET (to protect manual/external cron triggers)

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.authorization || '';
    const qSecret = req.query?.secret;
    if (auth !== `Bearer ${secret}` && qSecret !== secret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!sbUrl || !sbKey) {
    return res.status(200).json({ ok: false, message: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' });
  }

  const sbHeaders = {
    apikey: sbKey,
    Authorization: `Bearer ${sbKey}`,
    'Content-Type': 'application/json'
  };

  const r = await fetch(`${sbUrl}/rest/v1/desk_state?id=eq.main&select=data`, { headers: sbHeaders });
  if (!r.ok) return res.status(500).json({ error: 'Failed to read desk_state' });
  const rows = await r.json();
  const data = rows?.[0]?.data;
  if (!data || !Array.isArray(data.posts)) {
    return res.status(200).json({ ok: true, processed: 0 });
  }

  const now = Date.now();
  let changed = 0;

  for (const post of data.posts) {
    if (post.status !== 'Scheduled' || !post.when) continue;
    const ts = Date.parse(post.when);
    if (Number.isNaN(ts) || ts > now) continue;

    const wantIG = post.platform === 'Instagram' || post.platform === 'Both';
    const wantLI = post.platform === 'LinkedIn' || post.platform === 'Both';
    const errors = [];

    if (wantIG) {
      const igUser = process.env.IG_USER_ID;
      const igTok = process.env.IG_ACCESS_TOKEN;
      if (!igUser || !igTok) {
        errors.push('Missing IG_USER_ID / IG_ACCESS_TOKEN');
      } else if (!post.media) {
        errors.push('Instagram requires a public Image URL');
      } else {
        try {
          const cRes = await fetch(`https://graph.facebook.com/v21.0/${igUser}/media`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image_url: post.media, caption: post.caption || post.title, access_token: igTok })
          });
          const cJson = await cRes.json();
          if (!cRes.ok || !cJson.id) throw new Error(cJson.error?.message || 'IG container failed');
          const pRes = await fetch(`https://graph.facebook.com/v21.0/${igUser}/media_publish`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ creation_id: cJson.id, access_token: igTok })
          });
          const pJson = await pRes.json();
          if (!pRes.ok || !pJson.id) throw new Error(pJson.error?.message || 'IG publish failed');
        } catch (e) {
          errors.push('IG: ' + e.message);
        }
      }
    }

    if (wantLI) {
      const liOrg = process.env.LINKEDIN_ORG_URN;
      const liTok = process.env.LINKEDIN_ACCESS_TOKEN;
      if (!liOrg || !liTok) {
        errors.push('Missing LINKEDIN_ORG_URN / LINKEDIN_ACCESS_TOKEN');
      } else {
        try {
          const liRes = await fetch('https://api.linkedin.com/v2/ugcPosts', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${liTok}`,
              'Content-Type': 'application/json',
              'X-Restli-Protocol-Version': '2.0.0'
            },
            body: JSON.stringify({
              author: liOrg,
              lifecycleState: 'PUBLISHED',
              specificContent: {
                'com.linkedin.ugc.ShareContent': {
                  shareCommentary: { text: post.caption || post.title || '' },
                  shareMediaCategory: 'NONE'
                }
              },
              visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' }
            })
          });
          if (!liRes.ok) {
            const txt = await liRes.text();
            throw new Error(txt.slice(0, 120));
          }
        } catch (e) {
          errors.push('LI: ' + e.message);
        }
      }
    }

    post.status = errors.length ? 'Failed' : 'Posted';
    post.error = errors.join(' | ');
    changed++;
  }

  if (changed > 0) {
    await fetch(`${sbUrl}/rest/v1/desk_state?id=eq.main`, {
      method: 'PATCH',
      headers: sbHeaders,
      body: JSON.stringify({ data, updated_at: new Date().toISOString(), updated_by: 'auto-publisher' })
    });
  }

  return res.status(200).json({ ok: true, processed: changed });
}
