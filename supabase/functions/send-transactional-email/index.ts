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
        .select('id,order_number,customer_name,customer_phone,customer_email,total,order_items(product_name,quantity,size,color)');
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
      subject = `Order ${order.order_number} confirmed | Outfit Reload`;
      heading = 'Thank you! Your order is confirmed.';
      const itemLines = (order.order_items || []).map((item: any) =>
        `${item.product_name} × ${item.quantity}${item.size ? ` · Size ${item.size}` : ''}${item.color ? ` · ${item.color}` : ''}`
      ).join('\n');
      message = `Hello ${order.customer_name || 'Customer'},\n\nWe have received your Outfit Reload order ${order.order_number}. Our team will process it shortly.\n\n${itemLines ? `Items:\n${itemLines}\n\n` : ''}Order total: ৳${Number(order.total || 0).toLocaleString('en-BD')}\n\nThank you for shopping with Outfit Reload.`;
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
      if (!orderId || !statusNames[status]) return json({ error: 'Invalid order or status.' }, 400);

      const { data: order, error: orderError } = await admin
        .from('orders')
        .select('id,order_number,customer_name,customer_email,status,total,order_items(product_name,quantity,size,color)')
        .eq('id', orderId).single();
      if (orderError || !order) return json({ error: 'Order not found.' }, 404);
      if (!order.customer_email) return json({ success: true, skipped: true, reason: 'No customer email on this order.' });

      recipient = String(order.customer_email).trim();
      subject = `Order ${order.order_number}: ${statusNames[status]} | Outfit Reload`;
      heading = `Your order is ${statusNames[status]}`;
      const itemLines = (order.order_items || []).map((item: any) =>
        `${item.product_name} × ${item.quantity}${item.size ? ` · Size ${item.size}` : ''}${item.color ? ` · ${item.color}` : ''}`
      ).join('\n');
      message = `Hello ${order.customer_name || 'Customer'},\n\nThe status of your Outfit Reload order ${order.order_number} has been updated to ${statusNames[status]}.\n\n${itemLines ? `Items:\n${itemLines}\n\n` : ''}Order total: ৳${Number(order.total || 0).toLocaleString('en-BD')}\n\nThank you for shopping with Outfit Reload.`;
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

    const isOrderEmail = type === 'order_confirmation' || type === 'order_status';
    const orderMatch = message.match(/order (OR-[A-Z0-9]+)/i);
    const orderNumberDisplay = orderMatch ? esc(orderMatch[1]) : '';
    const itemLines = isOrderEmail ? (message.match(/^Items:\n([\s\S]*?)(?=\n\nOrder total:|$)/m)?.[1] || '') : '';
    const itemRows = itemLines.split('\n').filter(Boolean).map(line => {
      const match = line.match(/^(.*?) × (\d+)(?: · Size (.*?))?(?: · (.*))?$/);
      const name = esc(match?.[1] || line);
      const qty = esc(match?.[2] || '');
      const options = [match?.[3], match?.[4]].filter(Boolean).map(esc).join(' · ');
      return `<tr><td style="padding:13px 0;border-bottom:1px solid #eee8e2;color:#30241d;font-size:14px;line-height:1.5"><strong>${name}</strong>${options ? `<div style="margin-top:3px;color:#85786d;font-size:12px">${options}</div>` : ''}</td><td align="right" valign="top" style="padding:13px 0;border-bottom:1px solid #eee8e2;color:#6f6258;font-size:13px;white-space:nowrap">Qty ${qty}</td></tr>`;
    }).join('');
    const totalMatch = message.match(/Order total:\s*(৳[\d,]+(?:\.\d{1,2})?)/);
    const totalBlock = totalMatch ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px;background:#f7f3ef;border-radius:10px"><tr><td style="padding:16px 18px;color:#6f6258;font-size:13px">ORDER TOTAL</td><td align="right" style="padding:16px 18px;color:#30241d;font-size:20px;font-weight:800">${esc(totalMatch[1])}</td></tr></table>` : '';
    const intro = isOrderEmail
      ? (type === 'order_confirmation' ? 'We have received your order. Our team will process it shortly.' : `Your order status has been updated to ${esc(statusNames[String(body.status || '')] || 'updated')}.`)
      : esc(message);
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:30px 12px;background:#f2efeb;font-family:Arial,Helvetica,sans-serif;color:#30241d">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e9e1d9;border-radius:16px;overflow:hidden">
<tr><td style="padding:25px 30px;background:#211f20"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td width="66" valign="middle">${logoBlock}</td><td valign="middle" style="padding-left:14px;color:#f7eee8"><div style="font-size:18px;font-weight:800;letter-spacing:2px;line-height:1.3">${safeBrandName.toUpperCase()}</div><div style="margin-top:5px;color:#c7a486;font-size:10px;letter-spacing:2px">STYLE. CONFIDENCE. EVERY DAY.</div></td></tr></table></td></tr>
<tr><td style="padding:34px 32px 12px"><div style="font-size:10px;letter-spacing:2.4px;color:#a87955;font-weight:700;margin-bottom:13px">${isOrderEmail ? 'ORDER NOTIFICATION' : 'ACCOUNT UPDATE'}</div>
<h1 style="font-size:29px;line-height:1.25;margin:0;color:#211f20;font-weight:750">${safeHeading}</h1>
${orderNumberDisplay ? `<div style="display:inline-block;margin-top:17px;padding:8px 12px;background:#f6f1ec;border:1px solid #e9ded4;border-radius:6px;color:#6f5746;font-size:12px;font-weight:700;letter-spacing:.5px">ORDER ${orderNumberDisplay}</div>` : ''}
<div style="margin-top:22px;color:#625a54;font-size:15px;line-height:1.75">${type === 'welcome' ? `<p style="margin:0 0 12px">${esc(message)}</p>` : `<p style="margin:0 0 12px">Hello ${esc((message.match(/^Hello ([^,]+),/) || [,'there'])[1])},</p><p style="margin:0">${intro}</p>`}</div></td></tr>
${isOrderEmail && itemRows ? `<tr><td style="padding:18px 32px 4px"><div style="font-size:10px;letter-spacing:2px;color:#a87955;font-weight:700;margin-bottom:5px">YOUR ITEMS</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${itemRows}</table>${totalBlock}</td></tr>` : ''}
<tr><td style="padding:26px 32px 32px;color:#766b62;font-size:13px;line-height:1.7">${isOrderEmail ? 'Thank you for choosing us. We appreciate your order and look forward to serving you.' : 'Thank you for being part of our community.'}${type === 'welcome' ? '<p style="margin:22px 0 0"><a href="https://mehediuae0615.github.io/outfit-reload-3.0/account.html" style="display:inline-block;background:#211f20;color:#fff;text-decoration:none;padding:13px 22px;border-radius:6px;font-size:12px;font-weight:700;letter-spacing:1px">VISIT MY ACCOUNT</a></p>' : ''}</td></tr>
<tr><td style="padding:21px 28px;background:#f8f6f3;border-top:1px solid #eee8e2;text-align:center;color:#897f76;font-size:11px;line-height:1.7"><strong style="color:#514840;letter-spacing:1px">${safeBrandName.toUpperCase()}</strong><br>This is an account or order service email. It is not a marketing subscription.<br>© ${new Date().getFullYear()} ${safeBrandName}. All rights reserved.</td></tr>
</table><div style="padding:15px 8px;color:#a0978f;text-align:center;font-size:10px;line-height:1.5">You received this message because of an account or order activity.</div>
</td></tr></table></body></html>`;

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': brevoKey, 'accept': 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: recipient }],
        subject,
        htmlContent: html,
        textContent: `${heading}\n\n${message}\n\nOutfit Reload`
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
