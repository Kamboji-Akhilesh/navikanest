import { cache } from 'react';
import { q } from './db.js';

export const getProducts = cache(async ({ all = false } = {}) =>
  q(`select p.*, coalesce(json_agg(json_build_object('name', v.name, 'img', v.img) order by v.id) filter (where v.id is not null), '[]') as variants
     from products p left join variants v on v.product_id = p.id
     ${all ? '' : 'where p.active'} group by p.id order by p.sort, p.title`).then((rows) => (all ? rows : rows.filter((p) => p.variants.length))));
