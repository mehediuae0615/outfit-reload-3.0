-- Outfit Reload 3.0: verified photo reviews and merchant-managed shipment details.
-- Photo is optional, JPEG ≤ 160 KiB; existing verified-order RPC and moderation are preserved.
alter table public.orders add column if not exists courier_name text, add column if not exists courier_tracking_number text, add column if not exists courier_tracking_url text, add column if not exists estimated_delivery_date date;

create or replace function public.submit_verified_product_review_photo(p_order_number text,p_phone text,p_product_id uuid,p_rating integer,p_review_text text,p_image_data text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_result jsonb; v_id uuid; v_bytes bytea; v_base64 text;
begin
  if p_image_data is null or length(p_image_data)>218500 or p_image_data !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' then
    raise exception 'Please attach a valid compressed JPEG photo.';
  end if;
  v_base64:=substring(p_image_data from 24);
  v_bytes:=decode(v_base64,'base64');
  if octet_length(v_bytes)<64 or octet_length(v_bytes)>163840 or substring(v_bytes from 1 for 3)<>decode('ffd8ff','hex') or substring(v_bytes from octet_length(v_bytes)-1 for 2)<>decode('ffd9','hex') then
    raise exception 'Photo must be a JPEG of at most 160 KB.';
  end if;
  -- Same delivered-order and item verification, and same unique review constraint as before.
  v_result:=public.submit_verified_product_review(p_order_number,p_phone,p_product_id,p_rating,p_review_text);
  select o.id into v_id from public.orders o
    where upper(o.order_number)=upper(trim(p_order_number))
    and regexp_replace(coalesce(o.customer_phone,''),'[^0-9]','','g')=regexp_replace(coalesce(p_phone,''),'[^0-9]','','g') and o.status='delivered' limit 1;
  update public.product_reviews set image_url=p_image_data where order_id=v_id and product_id=p_product_id and verified_purchase=true and is_approved=false;
  if not found then raise exception 'Unable to attach the photo. Please try again.'; end if;
  return v_result;
end;
$$;
revoke all on function public.submit_verified_product_review_photo(text,text,uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.submit_verified_product_review_photo(text,text,uuid,integer,text,text) to anon,authenticated;

create or replace function public.admin_update_shipment(p_order_id uuid,p_courier_name text,p_tracking_number text,p_tracking_url text,p_estimated_delivery_date date)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_name text:=nullif(trim(coalesce(p_courier_name,'')),''); v_number text:=nullif(trim(coalesce(p_tracking_number,'')),''); v_link text:=nullif(trim(coalesce(p_tracking_url,'')),'');
begin
  if auth.uid() is null or not public.current_admin_has_permission('update_orders') then raise exception 'Order update permission required.' using errcode='42501'; end if;
  if length(v_name)>80 or length(v_number)>100 or length(v_link)>1000 then raise exception 'Shipment information is too long.'; end if;
  if v_link is not null and v_link !~ '^https://[A-Za-z0-9.-]+([/:?#][^[:space:]]*)?$' then raise exception 'Enter a valid HTTPS courier tracking link.'; end if;
  if (v_number is not null or v_link is not null) and v_name is null then raise exception 'Enter the courier name first.'; end if;
  update public.orders set courier_name=v_name,courier_tracking_number=v_number,courier_tracking_url=v_link,estimated_delivery_date=p_estimated_delivery_date,updated_at=now() where id=p_order_id and status<>'cancelled';
  if not found then raise exception 'Active order not found.';end if;
end;
$$;
revoke all on function public.admin_update_shipment(uuid,text,text,text,date) from public,anon,authenticated;
grant execute on function public.admin_update_shipment(uuid,text,text,text,date) to authenticated;

-- Preserve the existing credential checks and lookup rate limiter; return only shipment metadata additionally.
CREATE OR REPLACE FUNCTION public.track_customer_order(p_order_number text, p_phone text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_order public.orders%rowtype;
  v_phone text;
  v_order_number text;
  v_items jsonb;
BEGIN
  v_phone := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_order_number := upper(trim(coalesce(p_order_number, '')));

  IF length(v_phone) < 10 OR length(v_phone) > 15
     OR length(v_order_number) < 5 THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  IF public.or_order_lookup_is_limited(
    'track_order', v_order_number, v_phone
  ) THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  SELECT o.* INTO v_order
  FROM public.orders o
  WHERE upper(o.order_number) = v_order_number
    AND regexp_replace(
      coalesce(o.customer_phone, ''),
      '[^0-9]', '', 'g'
    ) = v_phone
  LIMIT 1;

  IF NOT FOUND THEN
    PERFORM public.or_record_order_lookup_failure(
      'track_order', v_order_number, v_phone
    );
    RETURN jsonb_build_object('found', false);
  END IF;

  PERFORM public.or_clear_order_lookup_failures(
    'track_order', v_order_number, v_phone
  );

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'product_name', oi.product_name,
        'size', oi.size,
        'color', oi.color,
        'quantity', oi.quantity,
        'line_total', oi.line_total
      ) ORDER BY oi.id
    ),
    '[]'::jsonb
  )
  INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  RETURN jsonb_build_object(
    'found', true,
    'order_number', v_order.order_number,
    'status', v_order.status,
    'created_at', v_order.created_at,
    'delivery_area', v_order.delivery_area,
    'courier_name', v_order.courier_name,
    'courier_tracking_number', v_order.courier_tracking_number,
    'courier_tracking_url', v_order.courier_tracking_url,
    'estimated_delivery_date', v_order.estimated_delivery_date,
    'subtotal', v_order.subtotal,
    'delivery_fee', v_order.delivery_fee,
    'total', v_order.total,
    'items', v_items
  );
END;
$function$;
revoke all on function public.track_customer_order(text,text) from public;
grant execute on function public.track_customer_order(text,text) to anon,authenticated;

