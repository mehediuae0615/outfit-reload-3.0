-- Only a preference lives on the public product. Keep publication history private.
alter table public.products add column facebook_autopost boolean not null default true;

create function or_social.facebook_wait_reason(p public.products)
returns text language sql stable security invoker set search_path = '' as $$
 select case
   when not p.facebook_autopost then 'off'
   when not coalesce(p.is_active,false) then 'hidden'
   when coalesce(p.stock,0)<=0 or (exists (select 1 from public.product_variants v where v.product_id=p.id)
      and not exists (select 1 from public.product_variants v where v.product_id=p.id and v.stock>0)) then 'stock'
   when coalesce(p.image_urls[1],'') !~ '^https://(hhvpajotquhhatrraamx[.]supabase[.]co/storage/v1/object/public/product-images/|mehediuae0615[.]github[.]io/outfit-reload-3[.]0/catalog/)[^[:space:]]+'
       or p.image_urls[1] ~* '(/|%2f)([.]|%2e){2}(/|%2f)' then 'photo'
   when nullif(btrim(p.name),'') is null then 'name'
   when p.created_at is null or p.created_at>=now()-interval '90 seconds' then 'preparing'
   else 'queued' end;
$$;
revoke all on function or_social.facebook_wait_reason(public.products) from public,anon,authenticated;

create or replace view or_social.facebook_ready with (security_invoker=true) as
select p.id,p.name,p.image_urls[1] as photo,p.created_at,
 case when v.n>0 then v.sizes else p.sizes end as sizes,
 case when v.n>0 then v.colors else p.colors end as colors,
 'https://mehediuae0615.github.io/outfit-reload-3.0/product.html?id='::text || p.id as shop_url
from public.products p cross join lateral (
 select count(*) as n,
 array_agg(distinct size order by size) filter(where stock>0 and nullif(btrim(size),'') is not null) as sizes,
 array_agg(distinct color order by color) filter(where stock>0 and nullif(btrim(color),'') is not null and lower(btrim(color))<>'default') as colors
 from public.product_variants where product_id=p.id
) v
where not exists(select 1 from or_social.facebook_publications f where f.product_id=p.id)
 and or_social.facebook_wait_reason(p)='queued';
revoke all on or_social.facebook_ready from public,anon,authenticated;

create function or_social.admin_facebook_status()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or public.current_admin_has_permission('manage_products') is not true then
   raise exception 'Not a product manager' using errcode='42501';
 end if;
 return (select coalesce(jsonb_object_agg(p.id,coalesce(f.state,or_social.facebook_wait_reason(p))),'{}'::jsonb)
         from public.products p left join or_social.facebook_publications f on f.product_id=p.id);
end;
$$;
create function public.or_admin_facebook_status()
returns jsonb language sql stable security invoker set search_path='' as $$
 select or_social.admin_facebook_status()
$$;
revoke all on function or_social.admin_facebook_status(),public.or_admin_facebook_status() from public,anon,authenticated;
grant usage on schema or_social to authenticated;
grant execute on function or_social.admin_facebook_status(),public.or_admin_facebook_status() to authenticated;

CREATE OR REPLACE FUNCTION public.or_add_photo_products(items jsonb, publish boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  draft jsonb; pid uuid; cid bigint; title text; pics text[]; sz text[]; co text[];
  qty int; n int; amount numeric; sale numeric; days int; ids jsonb:='[]';
begin
  if not (coalesce(public.current_admin_is_owner(),false) and exists (
      select 1 from public.admin_users where user_id=auth.uid() and role='owner' and is_active
    ) and exists (
      select 1 from public.store_settings where key='ai_permissions' and value::jsonb->>'add_products'='true'
    )) then raise exception 'permission denied' using errcode='42501'; end if;
  if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 10 or publish is null then
    raise exception 'invalid batch';
  end if;
  if publish and exists(select 1 from public.store_settings where key='bulk_discount_percent' and nullif(value,'')::numeric>0) then
    raise exception 'bulk discount active';
  end if;
  for draft in select * from jsonb_array_elements(items) loop
    pid:=(draft->>'id')::uuid;
    title:=btrim(draft->>'name');
    select id into cid from public.categories where name=draft->>'category';
    qty:=(draft->>'stock')::int;
    amount:=(draft->>'price')::numeric;
    sale:=(draft->>'sale')::numeric;
    days:=coalesce((draft->>'days')::int,0);
    pics:=array(select jsonb_array_elements_text(draft->'images'));
    sz:=array(select btrim(x) from jsonb_array_elements_text(draft->'sizes') x);
    co:=array(select btrim(x) from jsonb_array_elements_text(draft->'colors') x);
    if pid is null or cid is null or title is null or char_length(title) not between 1 and 150
      or qty is null or qty not between 0 and 100000 or amount is null or amount not between 1 and 10000000
      or (sale is not null and (sale<1 or sale>=amount)) or days not between 0 and 365 or (days>0 and sale is null)
      or cardinality(pics) not between 1 and 6 or exists(select 1 from unnest(pics) p where p is null or
        p !~ '^https://(mehediuae0615\.github\.io/outfit-reload-3\.0/catalog/studio/item-(0[0-9]|1[0-7])\.webp|hhvpajotquhhatrraamx\.supabase\.co/storage/v1/object/public/product-images/[a-f0-9-]{36}\.(webp|jpg|jpeg|png))$')
      or cardinality(sz) not between 1 and 15 or cardinality(co) not between 1 and 10
      or exists(select 1 from unnest(sz||co) x where x is null or char_length(x) not between 1 and 40)
      or (select count(distinct lower(x)) from unnest(sz) x)<>cardinality(sz)
      or (select count(distinct lower(x)) from unnest(co) x)<>cardinality(co)
      or (title||coalesce(draft->>'description','')||array_to_string(sz||co,'')) ~ '[<>]' then
        raise exception 'invalid photo product';
    end if;
    if exists(select 1 from public.products where lower(btrim(name))=lower(title) or id=pid) then
      raise exception 'duplicate photo product';
    end if;
    insert into public.products(id,name,slug,sku,category_id,price,stock,image_urls,sizes,colors,description,
      is_active,new_arrival,sale_price,sale_starts_at,sale_ends_at,facebook_autopost)
    values(pid,title,coalesce(nullif(trim(both '-' from regexp_replace(lower(title),'[^a-z0-9]+','-','g')),''),'item')||'-'||left(pid::text,8),
      'OR-'||upper(left(replace(pid::text,'-',''),12)),cid,amount,qty,pics,sz,co,left(coalesce(draft->>'description',''),800),
      publish,true,sale,case when days>0 then now() end,case when days>0 then now()+make_interval(days=>days) end,
      coalesce((draft->>'facebook_autopost')::boolean,true));
    n:=cardinality(sz)*cardinality(co);
    insert into public.product_variants(product_id,size,color,stock)
      select pid,s,c,qty/n+case when ((i-1)*cardinality(co)+j)<=qty%n then 1 else 0 end
      from unnest(sz) with ordinality a(s,i) cross join unnest(co) with ordinality b(c,j);
    ids:=ids||jsonb_build_array(pid);
  end loop;
  return ids;
end $function$
;
notify pgrst, 'reload schema';
