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
      if (!orderNumber) return json({ error: 'Order number is missing.' }, 400);

      // Resolve by the RPC UUID when present, otherwise use the unique public order number.
      let orderQuery = admin
        .from('orders')
        .select('id,order_number,customer_id,customer_name,customer_phone,customer_email,total,order_items(product_name,quantity,size,color)');
      // Use the public order number from the successful checkout response as the stable lookup key.
      orderQuery = orderQuery.eq('order_number', orderNumber);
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
      let authDataForOrder: { user: { id: string; email?: string } | null } = { user: null };
      if (accessToken) {
        const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
        if (!authError && authData.user) {
          authDataForOrder = { user: { id: authData.user.id, email: authData.user.email || '' } };
          authenticatedEmail = String(authData.user.email || '').trim().toLowerCase();
        }
      }
      const storedEmail = String(order.customer_email).trim().toLowerCase();
      const accountVerified = !!accessToken && !!authDataForOrder?.user && (
        (!!order.customer_id && authDataForOrder.user.id === order.customer_id) ||
        (!!authenticatedEmail && authenticatedEmail === storedEmail)
      );
      const normalizeBdPhone = (value: unknown) => {
        const digits = String(value || '').replace(/\D/g, '');
        return digits.startsWith('880') && digits.length === 13 ? `0${digits.slice(3)}` : digits;
      };
      const storedPhone = normalizeBdPhone(order.customer_phone);
      const normalizedSuppliedPhone = normalizeBdPhone(suppliedPhone);
      const guestVerified = normalizedSuppliedPhone.length >= 10 && storedPhone.length >= 10 && normalizedSuppliedPhone === storedPhone;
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
        .from('admin_users').select('user_id')
        .eq('user_id', authData.user.id).maybeSingle();
      if (adminError || !adminRow) return json({ error: 'Admin access required.' }, 403);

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

    const safeHeading = esc(heading);
    const safeMessage = esc(message).replace(/\n/g, '<br>');
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:28px 12px;background:#f5f2ee;font-family:Arial,Helvetica,sans-serif;color:#30241d">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border-radius:14px;overflow:hidden">
<tr><td align="center" style="padding:25px 18px;background:#30241d;color:#fff;font-size:23px;font-weight:800;letter-spacing:2px">OUTFIT RELOAD</td></tr>
<tr><td style="padding:32px 28px"><div style="font-size:11px;letter-spacing:2px;color:#a16b43;font-weight:bold;margin-bottom:12px">ACCOUNT & ORDER UPDATE</div>
<h1 style="font-size:26px;line-height:1.3;margin:0 0 18px;color:#30241d">${safeHeading}</h1>
<div style="font-size:15px;line-height:1.8;color:#5b514a">${safeMessage}</div>
${type === 'welcome' ? '<p style="margin:26px 0 0"><a href="https://mehediuae0615.github.io/outfit-reload-3.0/account.html" style="display:inline-block;background:#30241d;color:#fff;text-decoration:none;padding:14px 24px;border-radius:5px;font-weight:bold">MY ACCOUNT</a></p>' : ''}
</td></tr>
<tr><td style="padding:20px 24px;background:#faf8f5;text-align:center;color:#81766d;font-size:12px;line-height:1.6">This is an account or order service email from Outfit Reload. It is not a marketing subscription.<br>© Outfit Reload</td></tr>
</table></td></tr></table></body></html>`;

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
