// TourAPI(한국관광공사_국문 관광정보 서비스_GW)로 지역 데이터 틀을 만드는 스크립트
// 사용법: npm run tour -- scripts/yongin.json
// - 인증키는 .env의 TOURAPI_KEY에서 읽어요. 키는 화면에 출력하지 않아요.
// - 공공누리 제1유형(cpyrhtDivCd === "Type1") 사진만 받아요.
// - 이미 있는 사진은 덮어쓰지 않고 "-new"를 붙여 저장해요.
// - regions.js는 고치지 않아요. 결과는 화면과 scripts/out/<id>.txt에 보여 줘요.

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { geoContains } from "d3-geo";

const KEY = process.env.TOURAPI_KEY;
const BASE = "https://apis.data.go.kr/B551011/KorService2";
const ROOT = path.resolve(import.meta.dirname, "..");
const IMAGES = path.join(ROOT, "public", "images");
const OUT = path.join(ROOT, "scripts", "out");

// 오류 메시지에 키가 섞여 나오지 않게 가려요.
function hide(text) {
  let s = String(text);
  if (KEY) s = s.split(KEY).join("***").split(encodeURIComponent(KEY)).join("***");
  return s;
}

async function call(op, params) {
  const q = new URLSearchParams({
    serviceKey: KEY, MobileOS: "ETC", MobileApp: "gukja", _type: "json", ...params,
  });
  const res = await fetch(`${BASE}/${op}?${q}`);
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch {
    throw new Error(`${op} 응답이 JSON이 아니에요 (상태 ${res.status}): ${hide(text.slice(0, 200))}`);
  }
  const code = data?.response?.header?.resultCode;
  if (code !== "0000") throw new Error(`${op} 실패: ${hide(JSON.stringify(data).slice(0, 200))}`);
  return [].concat(data.response.body?.items?.item ?? []);
}

// 이름으로 찾고, 제목이 똑같은 것 > 지역 주소가 맞는 것 > 첫 번째 순으로 골라요.
async function find(keyword, area) {
  const items = await call("searchKeyword2", { keyword, numOfRows: 20, pageNo: 1 });
  if (!items.length) return null;
  const inArea = items.filter(i => !area || (i.addr1 ?? "").includes(area));
  return inArea.find(i => i.title === keyword) ?? items.find(i => i.title === keyword) ?? inArea[0] ?? items[0];
}

// 제1유형 사진 후보와 버린 사진(제1유형이 아닌 것)을 모아요.
async function photos(item) {
  const ok = [];
  const dropped = [];
  if (item.firstimage) {
    const p = { url: item.firstimage, name: "대표 사진", type: item.cpyrhtDivCd };
    (p.type === "Type1" ? ok : dropped).push(p);
  }
  const more = await call("detailImage2", { contentId: item.contentid, imageYN: "Y", numOfRows: 50, pageNo: 1 });
  for (const m of more) {
    if (ok.some(x => x.url === m.originimgurl)) continue;
    const p = { url: m.originimgurl, name: m.imgname, type: m.cpyrhtDivCd };
    (p.type === "Type1" ? ok : dropped).push(p);
  }
  return { ok, dropped };
}

// 원본은 메모리에서만 쓰고, 줄인 사진만 public/images에 저장해요.
async function save(url, file, width) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`사진을 받지 못했어요 (${res.status}): ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  let target = path.join(IMAGES, `${file}.jpg`);
  if (fs.existsSync(target)) target = path.join(IMAGES, `${file}-new.jpg`);
  await sharp(buf).rotate()
    .resize({ width, withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(target);
  return "images/" + path.basename(target);
}

// 경계 확인은 도장 확인과 같은 정밀 경계로 해요 (바닷가 규칙은 빼고, 경계 안인지만 봐요)
const capital = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "data", "capital-precise.json"), "utf8"));
function insideRegion(id, lat, lng) {
  const f = capital.features.find(x => x.properties.id === id);
  return f ? geoContains(f, [lng, lat]) : null;
}

const round = n => Math.round(Number(n) * 10000) / 10000;

async function one(entry, config, width, report) {
  const keyword = entry.keyword ?? entry.name;
  const item = await find(keyword, config.area);
  if (!item) {
    report.noPhoto.push(`${entry.name} (검색 결과 없음)`);
    return { name: entry.name, found: null };
  }
  const lat = round(item.mapy);
  const lng = round(item.mapx);
  const { ok, dropped } = await photos(item);
  for (const d of dropped) report.dropped.push(`${entry.name}: ${d.name} (${d.type || "유형 없음"})`);

  let photo = "";
  if (ok.length) {
    const n = Math.min(entry.pick ?? 0, ok.length - 1);
    report.choices.push(`${entry.name}:`);
    ok.forEach((p, i) => report.choices.push(`  ${i === n ? "▶" : " "} ${i}번 ${p.name} ${p.url}`));
    photo = await save(ok[n].url, entry.file, width);
  } else {
    report.noPhoto.push(entry.name);
  }
  const inside = insideRegion(config.id, lat, lng);
  if (inside === false) report.outside.push(`${entry.name} (${lat}, ${lng})`);
  return { name: entry.name, found: item.title, addr: item.addr1, lat, lng, photo, choices: ok.length, inside };
}

function q(s) { return JSON.stringify(s ?? ""); }

async function main() {
  if (!KEY) throw new Error(".env에 TOURAPI_KEY가 없어요.");
  // 확인만 하기: npm run tour -- --check 용인 yongin 와우정사 "장욱진 고택"
  // 첫 단어는 지역 이름(주소에 들어가는 말), 둘째는 capital.json의 id(경계 확인용, 빼도 돼요),
  // 나머지는 장소 이름. 사진은 받지 않고 제1유형 개수만 세요.
  if (process.argv[2] === "--check") {
    let [area, ...names] = process.argv.slice(3);
    let id = null;
    if (capital.features.some(f => f.properties.id === names[0])) id = names.shift();
    for (const name of names) {
      const item = await find(name, area);
      if (!item) { console.log(`${name} → 못 찾음`); continue; }
      const { ok, dropped } = await photos(item);
      const lat = round(item.mapy), lng = round(item.mapx);
      const inside = id ? ` | 경계 안: ${insideRegion(id, lat, lng)}` : "";
      console.log(`${name} → "${item.title}" ${item.addr1 ?? ""} | ${lat}, ${lng}${inside} | 제1유형 ${ok.length}장, 버림 ${dropped.length}장`);
    }
    return;
  }
  const configFile = process.argv[2];
  if (!configFile) throw new Error("사용법: npm run tour -- scripts/yongin.json");
  const config = JSON.parse(fs.readFileSync(path.resolve(configFile), "utf8"));
  const report = { dropped: [], noPhoto: [], outside: [], choices: [] };

  const landscape = config.landscape ? await one(config.landscape, config, 1200, report) : null;
  const places = [];
  for (const p of config.places ?? []) places.push(await one(p, config, 400, report));
  const special = config.special ? await one(config.special, config, 1200, report) : null;

  const lines = [];
  lines.push("// ===== 찾은 장소 확인 =====");
  for (const r of [landscape, ...places, special].filter(Boolean)) {
    lines.push(r.found
      ? `// ${r.name} → "${r.found}" ${r.addr ?? ""} | ${r.lat}, ${r.lng} | 경계 안: ${r.inside} | 제1유형 사진 ${r.choices}장`
      : `// ${r.name} → 못 찾음`);
  }
  lines.push("");
  lines.push("// ===== regions.js에 붙일 틀 =====");
  lines.push("{");
  lines.push(`  id: ${q(config.id)},`);
  lines.push(`  province: ${q(config.province)},`);
  lines.push(`  name: ${q(config.name)},`);
  lines.push(`  photo: ${q(landscape?.photo)},`);
  lines.push(`  credit: ${q(landscape?.photo ? "ⓒ한국관광공사" : "")},`);
  lines.push(`  intro: "",`);
  lines.push("  places: [");
  for (const p of places) {
    lines.push("    {");
    lines.push(`      name: ${q(p.name)},`);
    lines.push(`      photo: ${q(p.photo)},`);
    lines.push(`      credit: ${q(p.photo ? "ⓒ한국관광공사" : "")},`);
    lines.push(`      text: ["", ""],`);
    lines.push("    },");
  }
  lines.push("  ],");
  if (special) {
    lines.push("  special: {");
    lines.push(`    name: ${q(special.name)},`);
    lines.push(`    story: ["", ""],`);
    lines.push(`    photo: ${q(special.photo)},`);
    lines.push(`    credit: ${q(special.photo ? "ⓒ한국관광공사" : "")},`);
    lines.push(`    lat: ${special.lat ?? 0},`);
    lines.push(`    lng: ${special.lng ?? 0},`);
    lines.push(`    radius: ${config.special.radius ?? 200},`);
    lines.push("  },");
  }
  lines.push("},");
  lines.push("");
  lines.push("// ===== 제1유형 사진이 없는 장소 =====");
  lines.push(...(report.noPhoto.length ? report.noPhoto.map(s => "// " + s) : ["// 없음"]));
  lines.push("");
  lines.push("// ===== 버린 사진 (제1유형이 아님) =====");
  lines.push(...(report.dropped.length ? report.dropped.map(s => "// " + s) : ["// 없음"]));
  lines.push("");
  lines.push("// ===== 사진 후보 (▶ 고른 사진, 바꾸려면 설정 파일의 pick에 번호를 적어요) =====");
  lines.push(...report.choices.map(s => "// " + s));
  if (report.outside.length) {
    lines.push("");
    lines.push("// ===== 주의: 지역 경계 밖 좌표 =====");
    lines.push(...report.outside.map(s => "// " + s));
  }

  const text = lines.join("\n");
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${config.id}.txt`), text + "\n");
  console.log(text);
  console.log(`\n저장: scripts/out/${config.id}.txt`);
}

main().catch(e => { console.error("오류:", hide(e.message)); process.exit(1); });
