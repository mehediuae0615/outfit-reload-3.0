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

const statusNames: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled'
};

type OrderItem = {
  product_id?: string | null;
  product_name?: string | null;
  quantity?: number | string | null;
  size?: string | null;
  color?: string | null;
  line_total?: number | string | null;
};
type OrderNotice = {
  number: string;
  name: string;
  total: number | string | null;
  status: string;
  items: OrderItem[];
};

const storeUrl = 'https://mehediuae0615.github.io/outfit-reload-3.0/';
const trackingUrl = storeUrl + 'index.html#track-order';
const contactUrl = storeUrl + 'contact.html';
const orderStages = [
  ['confirmed', 'Confirmed'],
  ['processing', 'Processing'],
  ['shipped', 'Shipped'],
  ['delivered', 'Delivered']
];

const orderMessages: Record<string, {
  label: string; heading: string; intro: string; note: string;
  color: string; pale: string; glyph: string; stage: number;
}> = {
  received: {
    label: 'ORDER RECEIVED', heading: 'Thank you for your order!',
    intro: 'We have received your order and saved your items. Thank you for choosing us.',
    note: 'Check your order details for the latest status. We will keep you updated as it progresses.',
    color: '#72521A', pale: '#FFF4D8', glyph: '✓', stage: -1
  },
  pending: {
    label: 'AWAITING CONFIRMATION', heading: 'Your order is pending',
    intro: 'Your order is awaiting confirmation by our team.',
    note: 'You can check the latest status at any time using your order number and checkout phone number.',
    color: '#72521A', pale: '#FFF4D8', glyph: '…', stage: -1
  },
  confirmed: {
    label: 'ORDER CONFIRMED', heading: 'Your order is confirmed!',
    intro: 'Good news! Your order has been confirmed. We will keep you updated as it moves through the next steps.',
    note: 'Next step: preparing your items for shipment.',
    color: '#245C78', pale: '#EAF4FB', glyph: '✓', stage: 0
  },
  processing: {
    label: 'ORDER PROCESSING', heading: 'We are preparing your order',
    intro: 'Your order is being processed and prepared for shipment.',
    note: 'Next step: shipment. We will notify you when your order status changes.',
    color: '#805015', pale: '#FFF2DE', glyph: '2', stage: 1
  },
  shipped: {
    label: 'ORDER SHIPPED', heading: 'Your order is on its way!',
    intro: 'Your order has been marked as shipped. We hope you are excited to receive your new items.',
    note: 'Use the order tracking page to check the latest delivery status.',
    color: '#315B79', pale: '#EAF3FA', glyph: '↗', stage: 2
  },
  delivered: {
    label: 'DELIVERED SUCCESSFULLY', heading: 'Your order has arrived!',
    intro: 'Your order has been marked as delivered. We hope you love your new items!',
    note: 'If you have not received your order or need help, please contact us.',
    color: '#17613D', pale: '#E8F5EC', glyph: '✓', stage: 3
  },
  cancelled: {
    label: 'ORDER CANCELLED', heading: 'Your order has been cancelled',
    intro: 'Your order has been marked as cancelled.',
    note: 'If you have questions about this cancellation or any payment, please contact us for assistance.',
    color: '#9A302C', pale: '#FDEDEB', glyph: '×', stage: -1
  }
};

function formatOrderMoney(value: number | string | null | undefined): string {
  const amount = typeof value === 'number' ? value : Number(value);
  return value == null || value === '' || !Number.isFinite(amount)
    ? '—'
    : '৳' + amount.toLocaleString('en-BD', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function publicImage(value: unknown): string {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    // Only display HTTPS image URLs. Don't embed signed/private storage links or credentials.
    if (url.protocol !== 'https:' || url.username || url.password ||
        url.pathname.includes('/storage/v1/object/sign/') ||
        url.searchParams.has('token') || url.searchParams.has('signature')) return '';
    return url.href;
  } catch (_) { return ''; }
}

function orderText(order: OrderNotice, brandName: string): string {
  const info = orderMessages[order.status];
  const items = order.items.map(item =>
    [String(item.product_name || 'Item') + ' × ' + String(item.quantity ?? '—'),
      item.size ? 'Size: ' + item.size : '', item.color ? 'Color: ' + item.color : '',
      item.line_total == null ? '' : formatOrderMoney(item.line_total)].filter(Boolean).join(' · ')
  ).join('\n');
  return [
    info.heading,
    'Order: ' + order.number,
    'Status: ' + info.label,
    'Hello ' + order.name + ',',
    info.intro,
    info.note,
    items ? 'YOUR ITEMS\n' + items : '',
    'Order total: ' + formatOrderMoney(order.total),
    'View order details: ' + trackingUrl,
    'Enter the order number and phone number used at checkout.',
    'Need help? ' + contactUrl,
    brandName
  ].filter(Boolean).join('\n\n');
}

function renderOrderEmail(
  order: OrderNotice, brandName: string, brandMark: string, brandLogoUrl: string,
  products: Record<string, { image: string }>, subject: string
): string {
  const info = orderMessages[order.status];
  const safeBrand = esc(brandName);
  const safeLogo = publicImage(brandLogoUrl);
  const logo = safeLogo
    ? `<img src="${esc(safeLogo)}" width="48" height="48" alt="${safeBrand}" style="display:block;width:48px;height:48px;border-radius:9px;background:#fff;object-fit:contain">`
    : `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#302923" align="center" valign="middle" width="48" height="48" style="width:48px;height:48px;border:1px solid #BFA481;border-radius:9px;color:#fff;font-size:18px;font-weight:bold">${esc(brandMark || 'OR')}</td></tr></table>`;

  // Use a table instead of CSS grid or SVG so progress works in mobile Gmail and Outlook.
  const progress = order.status === 'cancelled' ? '' :
    `<tr><td class="pad" style="padding:0 32px 24px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#F6F4F0" style="background:#F6F4F0;border:1px solid #E7E2DB;border-radius:12px"><tr><td style="padding:16px 7px">
        <div style="padding:0 8px 14px;font-size:11px;letter-spacing:1.3px;color:#655E55;font-weight:bold">ORDER PROGRESS</div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><tr>${orderStages.map(([,label], index) => {
          const done = index < info.stage || (order.status === 'delivered' && index === info.stage);
          const current = index === info.stage && order.status !== 'delivered';
          const reached = done || current;
          const fill = done ? '#17613D' : current ? info.color : '#E4E0DA';
          const fg = reached ? '#FFFFFF' : '#69645D';
          const left = index === 0 ? '#F6F4F0' : reached ? '#17613D' : '#D9D5CF';
          const right = index === orderStages.length - 1 ? '#F6F4F0' : index < info.stage ? '#17613D' : '#D9D5CF';
          return `<td width="25%" align="center" valign="top" style="width:25%;padding:0">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
              <td width="50%"><div style="height:2px;background:${left};font-size:1px;line-height:2px">&nbsp;</div></td>
              <td width="28" height="28" align="center" valign="middle" bgcolor="${fill}" style="width:28px;height:28px;background:${fill};border-radius:28px;color:${fg};font-size:13px;font-weight:bold;line-height:28px">${done ? '✓' : index + 1}</td>
              <td width="50%"><div style="height:2px;background:${right};font-size:1px;line-height:2px">&nbsp;</div></td>
            </tr></table>
            <div style="margin-top:8px;font-size:11px;line-height:1.3;color:${reached ? '#263B2C' : '#69645D'};font-weight:${current || done ? 'bold' : 'normal'}">${label}</div>
            ${current ? '<div style="color:#625B52;font-size:9px;line-height:1.4;margin-top:2px">Current</div>' : ''}
          </td>`;
        }).join('')}</tr></table>
        ${info.stage < 0 ? '<div style="padding:13px 8px 0;text-align:center;font-size:11px;line-height:1.5;color:#72521A">Waiting for confirmation</div>' : ''}
      </td></tr></table>
    </td></tr>`;

  const itemRows = order.items.map(item => {
    const image = item.product_id ? products[item.product_id]?.image : '';
    const options = [item.size ? 'Size: ' + item.size : '', item.color ? 'Color: ' + item.color : ''].filter(Boolean);
    return `<tr>
      ${image ? `<td width="70" valign="top" style="width:70px;padding:13px 12px 13px 0;border-bottom:1px solid #E8E4DE"><img src="${esc(image)}" width="58" alt="" style="display:block;width:58px;max-width:58px;height:auto;border-radius:7px;background:#F6F4F0"></td>` : ''}
      <td ${image ? '' : 'colspan="2"'} valign="top" style="padding:13px 0;border-bottom:1px solid #E8E4DE">
        <div style="color:#211F1E;font-size:15px;font-weight:bold;line-height:1.45">${esc(item.product_name || 'Item')}</div>
        ${options.length ? `<div style="margin-top:5px;font-size:13px;color:#5F5A54;line-height:1.5">${esc(options.join(' · '))}</div>` : ''}
        <div style="margin-top:5px;font-size:13px;color:#5F5A54;line-height:1.4">Qty ${esc(item.quantity ?? '—')}${item.line_total != null ? ` &nbsp;·&nbsp; <strong style="color:#292622">${esc(formatOrderMoney(item.line_total))}</strong>` : ''}</div>
      </td>
    </tr>`;
  }).join('');
  const reviewItem = order.status === 'delivered'
    ? order.items.find(item => item.product_id && products[item.product_id]) : undefined;
  const reviewUrl = reviewItem?.product_id
    ? storeUrl + 'product.html?id=' + encodeURIComponent(reviewItem.product_id) + '#reviewForm' : '';

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title>
<style>@media only screen and (max-width:480px){.pad{padding-left:18px!important;padding-right:18px!important}.outer{padding:9px 5px!important}.headline{font-size:27px!important}.brand{font-size:15px!important}}</style></head>
<body bgcolor="#F1EFEB" style="margin:0;padding:0;background:#F1EFEB;font-family:Arial,Helvetica,sans-serif;color:#211F1E;-webkit-text-size-adjust:100%;word-wrap:break-word">
<div style="display:none;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F1EFEB">${esc(info.label)} · ${esc(order.number)} · ${esc(info.heading)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F1EFEB" style="background:#F1EFEB"><tr><td align="center" class="outer" style="padding:24px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid #E3DDD5;border-radius:14px;overflow:hidden">
<tr><td bgcolor="#211F20" class="pad" style="background:#211F20;padding:20px 32px;border-bottom:3px solid #BE926A">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td width="48" valign="middle">${logo}</td>
<td valign="middle" style="padding-left:12px"><div class="brand" style="font-size:18px;color:#FFFFFF;letter-spacing:1.3px;line-height:1.3;font-weight:bold">${safeBrand.toUpperCase()}</div><div style="margin-top:4px;font-size:11px;color:#E0C4AA;line-height:1.4">We focus quality, not quantity.</div></td>
</tr></table></td></tr>
<tr><td align="center" class="pad" style="padding:27px 32px 20px">
<table role="presentation" cellspacing="0" cellpadding="0" align="center"><tr><td width="58" height="58" bgcolor="${info.pale}" align="center" valign="middle" style="width:58px;height:58px;border-radius:58px;background:${info.pale};border:1px solid ${info.color};color:${info.color};font-size:31px;line-height:58px;font-weight:bold">${info.glyph}</td></tr></table>
<table role="presentation" cellspacing="0" cellpadding="0" align="center" style="margin:13px auto 0"><tr><td bgcolor="${info.pale}" style="background:${info.pale};border-radius:5px;padding:7px 11px;color:${info.color};font-size:11px;font-weight:bold;letter-spacing:.8px;text-align:center">${esc(info.label)}</td></tr></table>
<h1 class="headline" style="font-size:32px;line-height:1.18;font-weight:bold;margin:14px 0 10px;color:#211F1E;text-align:center">${esc(info.heading)}</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#514C46;text-align:center">Hello ${esc(order.name)}, ${esc(info.intro)}</p>
</td></tr>
<tr><td class="pad" style="padding:0 32px 15px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E7E2DB;border-radius:9px"><tr><td style="padding:12px;color:#655F58;font-size:12px;line-height:1.4">ORDER NUMBER</td><td align="right" style="padding:12px;font-size:14px;color:#211F1E;font-weight:bold;line-height:1.4;word-break:break-word">${esc(order.number)}</td></tr></table>
</td></tr>
${progress}
<tr><td class="pad" style="padding:4px 32px 0">
<h2 style="font-size:17px;font-weight:bold;margin:0 0 4px;line-height:1.4;color:#211F1E">${order.status === 'delivered' ? 'Your delivered items' : 'Your order items'}</h2>
${itemRows ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${itemRows}</table>` : ''}
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#F6F4F0" style="margin-top:14px;background:#F6F4F0;border-radius:9px"><tr><td style="padding:14px 12px;color:#514C46;font-size:13px;font-weight:bold">ORDER TOTAL</td><td align="right" style="padding:14px 12px;font-weight:bold;font-size:22px;color:#292622;white-space:nowrap">${esc(formatOrderMoney(order.total))}</td></tr></table>
</td></tr>
<tr><td class="pad" style="padding:21px 32px 24px">
<p style="margin:0 0 15px;font-size:14px;color:#514C46;line-height:1.6">${esc(info.note)}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" bgcolor="#211F20" style="background:#211F20;border:1px solid #211F20;border-radius:7px"><a href="${trackingUrl}" style="display:block;padding:14px 16px;font-size:14px;line-height:1.4;font-weight:bold;color:#FFFFFF;text-decoration:none;text-align:center">${order.status === 'delivered' || order.status === 'cancelled' ? 'View order details' : 'Track your order'} &nbsp;→</a></td></tr></table>
<p style="margin:9px 0 0;color:#6B645D;font-size:11px;line-height:1.5;text-align:center">Use your order number and the phone number used at checkout.</p>
</td></tr>
${reviewUrl ? `<tr><td class="pad" style="padding:0 32px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E5DED4;border-radius:9px"><tr><td style="padding:15px" align="center"><div style="color:#A97826;font-size:22px;letter-spacing:3px;line-height:1.4" aria-hidden="true">★★★★★</div><h2 style="margin:5px 0 5px;font-size:16px;color:#211F1E">How was your experience?</h2><p style="margin:0 0 11px;font-size:13px;color:#5F5A54;line-height:1.55">Share your feedback with us and other shoppers.</p><a href="${esc(reviewUrl)}" style="display:inline-block;padding:10px 17px;border:1px solid #BBAF9E;border-radius:6px;color:#302923;font-size:13px;font-weight:bold;text-decoration:none">Write a review</a></td></tr></table></td></tr>` : ''}
<tr><td align="center" bgcolor="#F6F4F0" class="pad" style="padding:19px 32px;background:#F6F4F0;border-top:1px solid #E7E2DB;color:#5F5A54;font-size:12px;line-height:1.7">
<strong style="color:#211F1E;font-size:14px">Need help with your order?</strong><br><a href="${contactUrl}" style="color:#59452E;font-weight:bold;text-decoration:underline">Contact support</a> &nbsp;·&nbsp; <a href="${storeUrl}" style="color:#59452E;text-decoration:underline">Visit our store</a><br>
<span style="display:block;margin-top:12px;font-size:11px;color:#6E675F">This is an order service email, not a marketing subscription.<br>© ${new Date().getFullYear()} ${safeBrand}. All rights reserved.</span></td></tr>
</table></td></tr></table></body></html>`;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const brevoKey = Deno.env.get('BREVO_API_KEY')!;
    const senderEmail = Deno.env.get('BREVO_SENDER_EMAIL')!;
    const senderName = Deno.env.get('BREVO_SENDER_NAME') || 'Outfit Reload';
    if (!url || !serviceKey || !brevoKey || !senderEmail) {
      throw new Error('Missing Supabase or Brevo function secrets.');
    }

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const body = await req.json();
    const type = String(body.type || '');
    let recipient = '';
    let subject = '';
    let heading = '';
    let message = '';
    let emailKey = '';
    let userId: string | null = null;
    let orderId: string | null = null;
    let notice: OrderNotice | null = null;

    if (type === 'welcome') {
      userId = String(body.user_id || '');
      const requestedEmail = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.full_name || '').trim().slice(0, 100);
      if (!userId || !requestedEmail) return json({ error: 'Missing signup details.' }, 400);

      // Require the just-verified customer session and only allow it to send its own welcome email.
      const auth = req.headers.get('Authorization') || '';
      const token = auth.replace(/^Bearer\s+/i, '');
      if (!token) return json({ error: 'Customer sign-in required.' }, 401);
      const { data: authData, error: authError } = await admin.auth.getUser(token);
      if (authError || !authData.user || authData.user.id !== userId ||
          String(authData.user.email || '').toLowerCase() !== requestedEmail) {
        return json({ error: 'Signup session could not be verified.' }, 403);
      }
      const { data, error } = await admin.auth.admin.getUserById(userId);
      const user = data?.user;
      if (error || !user || String(user.email || '').toLowerCase() !== requestedEmail) {
        return json({ error: 'Signup could not be verified.' }, 403);
      }
      const created = new Date(user.created_at).getTime();
      if (!Number.isFinite(created) || Date.now() - created > 30 * 60 * 1000 || created > Date.now() + 60000) {
        return json({ error: 'Welcome email is only available shortly after signup.' }, 403);
      }

      recipient = requestedEmail;
      subject = 'Welcome to Outfit Reload';
      heading = `Welcome${fullName ? `, ${fullName}` : ''}!`;
      message = 'Your Outfit Reload account has been created. You can now sign in to view your orders, manage your account and explore the latest styles.';
      emailKey = `welcome:${userId}`;

    } else if (type === 'order_confirmation') {
      orderId = String(body.order_id || '').trim() || null;
      const orderNumber = String(body.order_number || '').trim();
      const suppliedPhone = String(body.customer_phone || '').replace(/\D/g, '');
      if (!orderId && !orderNumber) return json({ error: 'Order reference is missing.' }, 400);

      // Resolve by the RPC UUID when present, otherwise use the unique public order number.
      let orderQuery = admin
        .from('orders')
        .select('id,order_number,customer_name,customer_phone,customer_email,total,order_items(product_id,product_name,quantity,size,color,line_total)');
      orderQuery = orderId ? orderQuery.eq('id', orderId) : orderQuery.eq('order_number', orderNumber);
      const { data: order, error: orderError } = await orderQuery.single();
      if (orderError || !order) {
        console.error('Order confirmation: order lookup failed', { orderId, orderNumber, error: orderError?.message });
        return json({ error: 'Order not found.' }, 404);
      }
      orderId = order.id;
      if (!order.customer_email) return json({ success: true, skipped: true, reason: 'No email address was saved for this order.' });

      // Signed-in customers are verified against their own Supabase email. Guests must verify the order phone.
      const authHeader = req.headers.get('Authorization') || '';
      const accessToken = authHeader.replace(/^Bearer\s+/i, '');
      let authenticatedEmail = '';
      if (accessToken) {
        const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
        if (!authError && authData.user?.email) authenticatedEmail = String(authData.user.email).trim().toLowerCase();
      }
      const storedEmail = String(order.customer_email).trim().toLowerCase();
      const accountVerified = !!authenticatedEmail && authenticatedEmail === storedEmail;
      const storedPhone = String(order.customer_phone || '').replace(/\D/g, '');
      const guestVerified = suppliedPhone.length >= 10 && storedPhone.length >= 10 && suppliedPhone === storedPhone;
      if (!accountVerified && !guestVerified) {
        console.error('Order confirmation: customer verification failed', { order_number: order.order_number, hasAuth: !!authenticatedEmail, phoneProvided: suppliedPhone.length >= 10 });
        return json({ error: 'Customer verification failed for this order.' }, 403);
      }

      recipient = storedEmail;
      notice = { number: String(order.order_number), name: String(order.customer_name || 'Customer'),
        total: order.total, status: 'received', items: order.order_items || [] };
      subject = `Order received: ${notice.number} | Outfit Reload`;
      heading = orderMessages[notice.status].heading;
      message = orderText(notice, 'Outfit Reload');
      emailKey = `order_confirmation:${orderId}`;
    } else if (type === 'order_status') {
      const auth = req.headers.get('Authorization') || '';
      const token = auth.replace(/^Bearer\s+/i, '');
      if (!token) return json({ error: 'Admin sign-in required.' }, 401);

      const { data: authData, error: authError } = await admin.auth.getUser(token);
      if (authError || !authData.user) return json({ error: 'Invalid admin session.' }, 401);

      const { data: adminRow, error: adminError } = await admin
        .from('admin_users').select('user_id,role,is_active,permissions')
        .eq('user_id', authData.user.id).maybeSingle();
      const allowed = !!adminRow && adminRow.is_active !== false &&
        ((adminRow.role === 'owner' && adminRow.user_id === '21ec9ed4-6bbf-4306-b46d-d69881a93f4b') || (adminRow.role === 'staff' && adminRow.permissions?.update_orders === true));
      if (adminError || !allowed) return json({ error: 'Order update permission required.' }, 403);

      orderId = String(body.order_id || '');
      const status = String(body.status || '');
      if (!orderId || !Object.hasOwn(statusNames, status)) return json({ error: 'Invalid order or status.' }, 400);

      const { data: order, error: orderError } = await admin
        .from('orders')
        .select('id,order_number,customer_name,customer_email,status,total,order_items(product_id,product_name,quantity,size,color,line_total)')
        .eq('id', orderId).single();
      if (orderError || !order) return json({ error: 'Order not found.' }, 404);
      if (!order.customer_email) return json({ success: true, skipped: true, reason: 'No customer email on this order.' });

      recipient = String(order.customer_email).trim();
      notice = { number: String(order.order_number), name: String(order.customer_name || 'Customer'),
        total: order.total, status, items: order.order_items || [] };
      subject = `${statusNames[status]}: order ${notice.number} | Outfit Reload`;
      heading = orderMessages[notice.status].heading;
      message = orderText(notice, 'Outfit Reload');
      emailKey = `order:${orderId}:${status}`;
    } else {
      return json({ error: 'Unsupported email type.' }, 400);
    }

    const { data: previous, error: lookupError } = await admin
      .from('or_transactional_email_log').select('status')
      .eq('email_key', emailKey).maybeSingle();
    if (lookupError) throw lookupError;
    if (previous?.status === 'sent') return json({ success: true, duplicate: true });

    const { error: logError } = await admin.from('or_transactional_email_log').upsert({
      email_key: emailKey,
      user_id: userId,
      order_id: orderId,
      recipient_email: recipient,
      email_type: type,
      status: 'sending',
      updated_at: new Date().toISOString()
    }, { onConflict: 'email_key' });
    if (logError) throw logError;

    // Pull the current store identity so transactional emails match the storefront branding.
    let brandName = 'Outfit Reload';
    let brandMark = 'OR';
    let brandLogoUrl = '';
    try {
      const { data: brandingRow } = await admin.from('store_settings').select('value').eq('key', 'site_branding').maybeSingle();
      const branding = JSON.parse(String(brandingRow?.value || '{}'));
      brandName = String(branding.name || brandName).slice(0, 60);
      brandMark = String(branding.logoText || 'OR').slice(0, 6);
      brandLogoUrl = String(branding.logoUrl || '').trim();
    } catch (_) { /* Keep the safe built-in brand fallback. */ }

    const safeHeading = esc(heading);
    const safeBrandName = esc(brandName);
    const safeBrandMark = esc(brandMark || 'OR');
    const logoBlock = brandLogoUrl && /^https:\/\//i.test(brandLogoUrl)
      ? `<img src="${esc(brandLogoUrl)}" alt="${safeBrandName}" width="54" height="54" style="display:block;width:54px;height:54px;object-fit:contain;border-radius:12px;background:#fff;padding:5px">`
      : `<table role="presentation" cellspacing="0" cellpadding="0"><tr><td width="54" height="54" align="center" valign="middle" style="width:54px;height:54px;border:1px solid #c9a98d;border-radius:12px;color:#f1dfd1;font-size:19px;font-weight:800;letter-spacing:-1px">${safeBrandMark}</td></tr></table>`;

    const welcomeHtml = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:30px 12px;background:#f2efeb;font-family:Arial,Helvetica,sans-serif;color:#30241d">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e9e1d9;border-radius:16px;overflow:hidden">
<tr><td style="padding:25px 30px;background:#211f20"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td width="66" valign="middle">${logoBlock}</td><td valign="middle" style="padding-left:14px;color:#f7eee8"><div style="font-size:18px;font-weight:800;letter-spacing:2px;line-height:1.3">${safeBrandName.toUpperCase()}</div><div style="margin-top:5px;color:#c7a486;font-size:10px;letter-spacing:2px">STYLE. CONFIDENCE. EVERY DAY.</div></td></tr></table></td></tr>
<tr><td style="padding:34px 32px 12px"><div style="font-size:10px;letter-spacing:2.4px;color:#a87955;font-weight:700;margin-bottom:13px">ACCOUNT UPDATE</div>
<h1 style="font-size:29px;line-height:1.25;margin:0;color:#211f20;font-weight:750">${safeHeading}</h1>
<div style="margin-top:22px;color:#625a54;font-size:15px;line-height:1.75"><p style="margin:0 0 12px">${esc(message)}</p></div></td></tr>
<tr><td style="padding:26px 32px 32px;color:#766b62;font-size:13px;line-height:1.7">Thank you for being part of our community.${type === 'welcome' ? '<p style="margin:22px 0 0"><a href="https://mehediuae0615.github.io/outfit-reload-3.0/account.html" style="display:inline-block;background:#211f20;color:#fff;text-decoration:none;padding:13px 22px;border-radius:6px;font-size:12px;font-weight:700;letter-spacing:1px">VISIT MY ACCOUNT</a></p>' : ''}</td></tr>
<tr><td style="padding:21px 28px;background:#f8f6f3;border-top:1px solid #eee8e2;text-align:center;color:#897f76;font-size:11px;line-height:1.7"><strong style="color:#514840;letter-spacing:1px">${safeBrandName.toUpperCase()}</strong><br>This is an account or order service email. It is not a marketing subscription.<br>© ${new Date().getFullYear()} ${safeBrandName}. All rights reserved.</td></tr>
</table><div style="padding:15px 8px;color:#a0978f;text-align:center;font-size:10px;line-height:1.5">You received this message because of an account or order activity.</div>
</td></tr></table></body></html>`;

    // Product thumbnails are optional. Missing/deleted/private products must not prevent order email delivery.
    const products: Record<string, { image: string }> = Object.create(null);
    if (notice) {
      try {
        const ids = [...new Set(notice.items.map(item => item.product_id).filter(Boolean))];
        if (ids.length) {
          const { data: rows, error } = await admin.from('products')
            .select('id,image_urls').eq('is_active', true).in('id', ids);
          if (!error) for (const row of rows || []) {
            const image = Array.isArray(row.image_urls) ? row.image_urls.map(publicImage).find(Boolean) || '' : '';
            products[String(row.id)] = { image };
          }
        }
      } catch (_) { /* A missing thumbnail or review link is safe. */ }
    }
    const html = notice
      ? renderOrderEmail(notice, brandName, brandMark, brandLogoUrl, products, subject)
      : welcomeHtml;
    const textContent = notice ? orderText(notice, brandName) : `${heading}\n\n${message}\n\nOutfit Reload`;

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': brevoKey, 'accept': 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: recipient }],
        subject,
        htmlContent: html,
        textContent
      })
    });

    if (!response.ok) {
      const detail = await response.text();
      await admin.from('or_transactional_email_log')
        .update({ status: 'failed', updated_at: new Date().toISOString() }).eq('email_key', emailKey);
      console.error('Brevo transactional email failed:', response.status, detail);
      return json({ error: 'Email provider rejected the message.', provider_status: response.status }, 502);
    }

    await admin.from('or_transactional_email_log').update({
      status: 'sent', sent_at: new Date().toISOString(), updated_at: new Date().toISOString()
    }).eq('email_key', emailKey);

    return json({ success: true, sent: true });
  } catch (error) {
    console.error(error);
    return json({ error: error instanceof Error ? error.message : 'Unexpected error.' }, 500);
  }
});
