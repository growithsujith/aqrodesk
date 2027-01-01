// Vercel Serverless Function: Sync published posts from Aqro's official Instagram & LinkedIn handles
// Required Vercel Environment Variables:
// - SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// Optional (for automatic handle tracking):
// - IG_USER_ID, IG_ACCESS_TOKEN (Meta Graph API)
// - LINKEDIN_ORG_URN (e.g. urn:li:organization:123456), LINKEDIN_ACCESS_TOKEN

export default async function handler(req, res) {
  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!sbUrl || !sbKey) {
    return res.status(200).json({ ok: false, message: 'Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables.' });
  }

  const igUser = process.env.IG_USER_ID;
  const igTok = process.env.IG_ACCESS_TOKEN;
  const liOrg = process.env.LINKEDIN_ORG_URN;
  const liTok = process.env.LINKEDIN_ACCESS_TOKEN;

  if ((!igUser || !igTok) && (!liOrg || !liTok)) {
    return res.status(200).json({
      ok: false,
      message: 'Add IG_USER_ID + IG_ACCESS_TOKEN or LINKEDIN_ORG_URN + LINKEDIN_ACCESS_TOKEN in Vercel Environment Variables to auto-sync.'
    });
  }

  const sbHeaders = {
    apikey: sbKey,
    Authorization: `Bearer ${sbKey}`,
    'Content-Type': 'application/json'
  };

  const r = await fetch(`${sbUrl}/rest/v1/desk_state?id=eq.main&select=data`, { headers: sbHeaders });
  if (!r.ok) return res.status(500).json({ ok: false, message: 'Failed to read desk_state' });
  const rows = await r.json();
  const data = rows?.[0]?.data || {};
  data.posts = Array.isArray(data.posts) ? data.posts : [];

  const seen = new Set(data.posts.map(p => p.extId || p.link).filter(Boolean));
  let added = 0;

  if (igUser && igTok) {
    try {
      const igRes = await fetch(`https://graph.facebook.com/v21.0/${igUser}/media?fields=id,caption,timestamp,permalink&limit=50&access_token=${encodeURIComponent(igTok)}`);
      const igJson = await igRes.json();
      for (const m of igJson.data || []) {
        const key = 'ig:' + m.id;
        if (seen.has(key) || (m.permalink && seen.has(m.permalink))) continue;
        data.posts.push({
          id: crypto.randomUUID(),
          extId: key,
          platform: 'Instagram',
          title: (m.caption || 'Instagram Post').slice(0, 140),
          postedAt: m.timestamp || new Date().toISOString(),
          link: m.permalink || ''
        });
        seen.add(key);
        added++;
      }
    } catch {}
  }

  if (liOrg && liTok) {
    try {
      const liRes = await fetch(`https://api.linkedin.com/v2/ugcPosts?q=authors&authors=List(${encodeURIComponent(liOrg)})&count=50`, {
        headers: { Authorization: `Bearer ${liTok}`, 'X-Restli-Protocol-Version': '2.0.0' }
      });
      const liJson = await liRes.json();
      for (const p of liJson.elements || []) {
        const key = 'li:' + p.id;
        if (seen.has(key)) continue;
        const text = p.specificContent?.['com.linkedin.ugc.ShareContent']?.shareCommentary?.text || 'LinkedIn Post';
        const ts = p.created?.time ? new Date(p.created.time).toISOString() : new Date().toISOString();
        data.posts.push({
          id: crypto.randomUUID(),
          extId: key,
          platform: 'LinkedIn',
          title: text.slice(0, 140),
          postedAt: ts,
          link: `https://www.linkedin.com/feed/update/${encodeURIComponent(p.id)}/`
        });
        seen.add(key);
        added++;
      }
    } catch {}
  }

  if (added > 0) {
    await fetch(`${sbUrl}/rest/v1/desk_state?id=eq.main`, {
      method: 'PATCH',
      headers: sbHeaders,
      body: JSON.stringify({ data, updated_at: new Date().toISOString(), updated_by: 'social-sync' })
    });
  }

  return res.status(200).json({ ok: true, added, posts: data.posts, message: `Synced ${added} new post${added === 1 ? '' : 's'}.` });
}
