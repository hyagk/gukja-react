// TourAPI 부르기 + 캐시 + 하루 호출 횟수 기록
// - 한 번 받은 답은 scripts/cache/에 저장해 두고, 같은 질문이면 다시 묻지 않아요.
// - 캐시 파일 이름과 내용에는 인증키를 넣지 않아요 (키를 뺀 질문으로 이름을 만들어요).
// - 실제로 API를 부른 횟수를 날짜별로 세고, 하루 800번이 넘으면 멈춰요.
//   (한국관광공사 개발 계정 한도는 하루 1,000번이에요. 넉넉히 남겨 둬요.)

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const KEY = process.env.TOURAPI_KEY;
const BASE = "https://apis.data.go.kr/B551011/KorService2";
const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(ROOT, "scripts", "cache");
export const DAILY_LIMIT = 800;

// 오류 메시지에 키가 섞여 나오지 않게 가려요.
export function hide(text) {
  let s = String(text);
  if (KEY) s = s.split(KEY).join("***").split(encodeURIComponent(KEY)).join("***");
  return s;
}

function today() {
  const d = new Date();
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function countFile() {
  return path.join(CACHE, `count-${today()}.json`);
}

// 오늘 실제로 부른 횟수 { total, 작업이름: 횟수 }
export function usage() {
  try { return JSON.parse(fs.readFileSync(countFile(), "utf8")); } catch { return { total: 0 }; }
}

function addCount(op) {
  const u = usage();
  u.total = (u.total ?? 0) + 1;
  u[op] = (u[op] ?? 0) + 1;
  fs.writeFileSync(countFile(), JSON.stringify(u, null, 2));
  return u.total;
}

// 키를 뺀 질문으로 캐시 파일 이름을 만들어요.
function cacheFile(op, params) {
  const sorted = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join("&");
  const id = crypto.createHash("sha1").update(`${op}?${sorted}`).digest("hex").slice(0, 16);
  return path.join(CACHE, `${op}-${id}.json`);
}

export async function call(op, params) {
  if (!KEY) throw new Error(".env에 TOURAPI_KEY가 없어요.");
  fs.mkdirSync(CACHE, { recursive: true });

  const file = cacheFile(op, params);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8")).items;

  const used = usage().total ?? 0;
  if (used >= DAILY_LIMIT) {
    throw new Error(`오늘 API를 ${used}번 불렀어요. 하루 ${DAILY_LIMIT}번이 넘어서 멈춰요. 내일 다시 해 주세요.`);
  }

  const q = new URLSearchParams({
    serviceKey: KEY, MobileOS: "ETC", MobileApp: "gukja", _type: "json", ...params,
  });
  const res = await fetch(`${BASE}/${op}?${q}`);
  addCount(op);
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch {
    throw new Error(`${op} 응답이 JSON이 아니에요 (상태 ${res.status}): ${hide(text.slice(0, 200))}`);
  }
  const code = data?.response?.header?.resultCode;
  if (code !== "0000") throw new Error(`${op} 실패: ${hide(JSON.stringify(data).slice(0, 200))}`);
  const items = [].concat(data.response.body?.items?.item ?? []);

  // 성공한 답만 저장해요. 질문(키 빼고)과 답만 넣어요.
  fs.writeFileSync(file, JSON.stringify({ op, params, savedAt: new Date().toISOString(), items }));
  return items;
}
