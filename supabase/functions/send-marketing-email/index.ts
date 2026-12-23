import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' }
  });
const esc = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]!));

const SITE_URL = 'https://mehediuae0615.github.io/outfit-reload-3.0';
const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(base64);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
async function signingKey(secret: string, usage: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, usage);
}
async function makeUnsubscribeToken(email: string, secret: string): Promise<string> {
  const payload = toBase64Url(encoder.encode(JSON.stringify({ email })));
  const key = await signingKey(secret, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
  return `${payload}.${toBase64Url(signature)}`;
}
async function readUnsubscribeToken(token: string, secret: string): Promise<string | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const key = await signingKey(secret, ['verify']);
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(parts[1]), encoder.encode(parts[0]));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0])));
    const email = String(payload.email || '').trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  } catch {
    return null;
  }
}
function safeWebUrl(value: unknown): string {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw, SITE_URL);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}
function imageFromProduct(value: unknown): string {
  if (Array.isArray(value)) return safeWebUrl(value[0]);
  if (typeof value !== 'string') return '';
  const raw = value.trim();
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return safeWebUrl(parsed[0]);
    if (typeof parsed === 'string') return safeWebUrl(parsed);
  } catch { /* image_urls may contain one plain URL */ }
  return safeWebUrl(raw);
}
function money(value: unknown): string {
  const amount = Number(value || 0);
  return `৳${Number.isFinite(amount) ? amount.toLocaleString('en-BD') : '0'}`;
}
function emailHtml(subject: string, heading: string, message: string, unsubscribeUrl: string, button?: { label: string; url: string }, imageUrl = ''): string {
  const image = imageUrl
    ? `<tr><td><img src="${esc(imageUrl)}" alt="" style="display:block;width:100%;max-height:300px;object-fit:cover"></td></tr>`
    : '';
  const action = button?.url
    ? `<p style="margin:26px 0 0"><a href="${esc(button.url)}" style="display:inline-block;background:#30241d;color:#fff;text-decoration:none;padding:14px 24px;border-radius:5px;font-weight:bold">${esc(button.label)}</a></p>`
    : '';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:28px 12px;background:#f5f2ee;font-family:Arial,Helvetica,sans-serif;color:#30241d">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border-radius:14px;overflow:hidden">
<tr><td align="center" style="padding:25px 18px;background:#30241d;color:#fff;font-size:23px;font-weight:800;letter-spacing:2px">OUTFIT RELOAD</td></tr>
${image}
<tr><td style="padding:32px 28px"><div style="font-size:11px;letter-spacing:2px;color:#a16b43;font-weight:bold;margin-bottom:12px">NEW STYLES · SELECTED OFFERS</div>
<h1 style="font-size:26px;line-height:1.3;margin:0 0 18px;color:#30241d">${esc(heading)}</h1>
<div style="font-size:15px;line-height:1.8;color:#5b514a">${esc(message).replace(/\n/g, '<br>')}</div>
${action}
</td></tr>
<tr><td style="padding:20px 24px;background:#faf8f5;text-align:center;color:#81766d;font-size:12px;line-height:1.7">
You are receiving this email because you agreed to receive product updates and offers from Outfit Reload.<br>
<a href="${esc(unsubscribeUrl)}" style="color:#6f5848;text-decoration:underline">Unsubscribe from marketing emails</a><br>
© Outfit Reload
</td></tr></table></td></tr></table></body></html>`;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const brevoKey = Deno.env.get('BREVO_API_KEY') || '';
    const senderEmail = Deno.env.get('BREVO_SENDER_EMAIL') || '';
    const senderName = Deno.env.get('BREVO_SENDER_NAME') || 'Outfit Reload 3.0';
    const unsubscribeSecret = Deno.env.get('UNSUBSCRIBE_SECRET') || '';
    if (!supabaseUrl || !serviceKey) throw new Error('Missing Supabase function secrets.');

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const body = await req.json();
    const type = String(body.type || '');

    // Public, signed unsubscribe action. It changes only the matching subscriber's marketing status.
    if (type === 'unsubscribe') {
      if (!unsubscribeSecret) throw new Error('Unsubscribe service is not configured.');
      const email = await readUnsubscribeToken(String(body.token || ''), unsubscribeSecret);
      if (!email) return json({ error: 'This unsubscribe link is invalid.' }, 400);
      const { error } = await admin.from('or_email_subscribers')
        .update({ consent: false, status: 'unsubscribed' })
        .eq('email', email);
      if (error) throw error;
      return json({ success: true, unsubscribed: true });
    }

    if (!['offer', 'new_product'].includes(type)) {
      return json({ error: 'Unsupported email type.' }, 400);
    }
    if (!brevoKey || !senderEmail || !unsubscribeSecret) {
      throw new Error('Missing Brevo sender or unsubscribe secrets.');
    }

    // Every send action requires a valid signed-in admin session.
    const authHeader = req.headers.get('Authorization') || '';
    const accessToken = authHeader.replace(/^Bearer\s+/i, '');
    if (!accessToken) return json({ error: 'Admin sign-in required.' }, 401);
    const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
    if (authError || !authData.user) return json({ error: 'Invalid admin session.' }, 401);
    const { data: adminRow, error: adminError } = await admin
      .from('admin_users').select('user_id')
      .eq('user_id', authData.user.id).maybeSingle();
    if (adminError || !adminRow) return json({ error: 'Admin access required.' }, 403);

    // Read the current admin switches on the server; client-side toggles are not trusted.
    const settingKeys = type === 'offer'
      ? ['email_marketing_enabled', 'email_offer_enabled']
      : ['email_marketing_enabled', 'email_new_product_enabled'];
    const { data: settingRows, error: settingsError } = await admin
      .from('store_settings').select('key,value').in('key', settingKeys);
    if (settingsError) throw settingsError;
    const settings = Object.fromEntries((settingRows || []).map(row => [row.key, row.value]));
    if (settings.email_marketing_enabled !== 'true' ||
        (type === 'offer' && settings.email_offer_enabled !== 'true') ||
        (type === 'new_product' && settings.email_new_product_enabled !== 'true')) {
      return json({ error: 'This email campaign is disabled in Admin settings.' }, 403);
    }

    let subject = '';
    let heading = '';
    let message = '';
    let button: { label: string; url: string } | undefined;
    let imageUrl = '';

    if (type === 'offer') {
      subject = String(body.subject || '').trim().slice(0, 180);
      message = String(body.message || '').trim().slice(0, 5000);
      const link = safeWebUrl(body.link);
      if (!subject || !message) return json({ error: 'Enter an offer subject and message.' }, 400);
      heading = subject;
      if (link) button = { label: 'VIEW OFFER', url: link };
    } else {
      const productId = String(body.product_id || '').trim();
      if (!productId) return json({ error: 'Missing product details.' }, 400);
      const { data: product, error: productError } = await admin.from('products')
        .select('id,name,sku,price,sale_price,image_urls')
        .eq('id', productId).eq('is_active', true).maybeSingle();
      if (productError || !product) return json({ error: 'Active product not found.' }, 404);
      const productName = String(product.name || 'A new product');
      const regularPrice = Number(product.price || 0);
      const salePrice = Number(product.sale_price || 0);
      subject = `New arrival: ${productName} | Outfit Reload`;
      heading = `Just arrived: ${productName}`;
      message = salePrice > 0 && salePrice < regularPrice
        ? `A new style has just been added to Outfit Reload. Special price: ${money(salePrice)} (regular ${money(regularPrice)}).`
        : `A new style has just been added to Outfit Reload. Price: ${money(regularPrice)}.`;
      button = { label: 'SHOP NEW ARRIVAL', url: `${SITE_URL}/product.html?id=${encodeURIComponent(String(product.id))}` };
      imageUrl = imageFromProduct(product.image_urls);
    }

    // Read every consenting, currently subscribed address in pages.
    const recipients: string[] = [];
    const pageSize = 500;
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await admin.from('or_email_subscribers')
        .select('email').eq('consent', true).eq('status', 'subscribed')
        .order('email', { ascending: true }).range(from, from + pageSize - 1);
      if (error) throw error;
      const rows = data || [];
      rows.forEach(row => {
        const email = String(row.email || '').trim().toLowerCase();
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !recipients.includes(email)) recipients.push(email);
      });
      if (rows.length < pageSize) break;
      if (recipients.length >= 5000) break;
    }

    if (!recipients.length) return json({ success: true, sent: 0, failed: 0, total: 0, message: 'No subscribed customers to email.' });

    let sent = 0;
    let failed = 0;
    const campaignId = String(body.campaign_id || crypto.randomUUID());
    // Small batches avoid provider bursts while keeping campaigns responsive.
    for (let i = 0; i < recipients.length; i += 5) {
      const batch = recipients.slice(i, i + 5);
      const outcomes = await Promise.all(batch.map(async recipient => {
        try {
          const unsubscribeToken = await makeUnsubscribeToken(recipient, unsubscribeSecret);
          const unsubscribeUrl = `${SITE_URL}/unsubscribe.html?t=${encodeURIComponent(unsubscribeToken)}`;
          const htmlContent = emailHtml(subject, heading, message, unsubscribeUrl, button, imageUrl);
          const response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
              'api-key': brevoKey,
              'accept': 'application/json',
              'content-type': 'application/json'
            },
            body: JSON.stringify({
              sender: { name: senderName, email: senderEmail },
              to: [{ email: recipient }],
              subject,
              htmlContent,
              textContent: `${heading}\n\n${message}${button?.url ? `\n\n${button.label}: ${button.url}` : ''}\n\nUnsubscribe: ${unsubscribeUrl}`,
              headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` },
              tags: ['outfit-reload-marketing', type, campaignId.slice(0, 40)]
            })
          });
          if (!response.ok) {
            const detail = await response.text();
            console.error('Brevo marketing email rejected:', response.status, detail);
            return false;
          }
          return true;
        } catch (error) {
          console.error('Marketing email send failed:', error);
          return false;
        }
      }));
      outcomes.forEach(ok => { if (ok) sent++; else failed++; });
    }

    return json({ success: true, sent, failed, total: recipients.length, campaign_id: campaignId });
  } catch (error) {
    console.error('Marketing email function failed:', error);
    return json({ error: error instanceof Error ? error.message : 'Unexpected error.' }, 500);
  }
});
