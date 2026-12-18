import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedTsPath = path.join(__dirname, "..", "src", "data", "seed-restaurants.ts");
const outSqlPath = path.join(__dirname, "..", "supabase", "seed.sql");

const src = fs.readFileSync(seedTsPath, "utf8");
const js = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

const mod = { exports: {} };
new Function("exports", "module", js)(mod.exports, mod);
const rows = mod.exports.SEED_RESTAURANTS;

const esc = (s) => String(s ?? "").replaceAll("'", "''");
const arr = (items) =>
  `ARRAY[${items.map((x) => `'${esc(x)}'`).join(", ")}]::text[]`;

const sqlLines = [
  "-- 高雄楠梓美食地圖 - 18 間楠梓精選種子資料（可重複執行，會以 slug 更新）",
  "insert into public.restaurants (",
  "  id, slug, name, zone, cuisine, price_tier, tags, address, lat, lng, phone,",
  "  google_maps_url, image_url, description, signature_dishes, opening_hours,",
  "  likes_count, avg_rating, reviews_count, is_published",
  ") values",
];

const values = rows.map(
  (r) =>
    `  ('${r.id}', '${esc(r.slug)}', '${esc(r.name)}', '${esc(r.zone)}', '${esc(
      r.cuisine
    )}', '${esc(r.priceTier)}', ${arr(r.tags)}, '${esc(r.address)}', ${r.lat}, ${
      r.lng
    }, ${r.phone ? `'${esc(r.phone)}'` : "null"}, '${esc(
      r.googleMapsUrl
    )}', '${esc(r.imageUrl)}', '${esc(r.description)}', ${arr(
      r.signatureDishes
    )}, '${esc(JSON.stringify(r.openingHours))}'::jsonb, ${r.likesCount}, ${
      r.avgRating
    }, ${r.reviewsCount}, true)`
);

sqlLines.push(values.join(",\n"));
sqlLines.push("on conflict (slug) do update set");
sqlLines.push(
  "  name = excluded.name, zone = excluded.zone, cuisine = excluded.cuisine, price_tier = excluded.price_tier,"
);
sqlLines.push(
  "  tags = excluded.tags, address = excluded.address, lat = excluded.lat, lng = excluded.lng, phone = excluded.phone,"
);
sqlLines.push(
  "  google_maps_url = excluded.google_maps_url, image_url = excluded.image_url, description = excluded.description,"
);
sqlLines.push(
  "  signature_dishes = excluded.signature_dishes, opening_hours = excluded.opening_hours;"
);

fs.writeFileSync(outSqlPath, sqlLines.join("\n") + "\n", "utf8");
console.log(`Generated ${outSqlPath} with ${rows.length} restaurants.`);
