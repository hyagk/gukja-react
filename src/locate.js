// ===== 위치로 지역 찾기 =====
// 아래 메뉴 가운데 "도장" 버튼과 스페셜 "찾았다!" 버튼이 같이 써요.
import { geoContains } from "d3-geo";
import { loadAllPrecise } from "./loadProvince.js";

// 시험 모드: 내 컴퓨터(localhost:5173)에서 열면 true라서 위치를 안 물어도 도장과 스페셜이 돼요
// 인터넷 주소(workers.dev)에서 열면 false라서 진짜 위치를 확인해요. 손으로 켜고 끌 필요 없어요
export const TEST_MODE = window.location.hostname === "localhost";

// 지금 위치 묻기. Promise라서 await로 기다릴 수 있어요
// 성공하면 { lat, lng }, 실패하면 { error: 보여 줄 안내 문구 }를 돌려줘요
// timeout을 꼭 넣어요. 없으면 위치를 못 잡을 때 "위치 확인 중..."에서 영원히 멈춰요
export function getPosition() {
    return new Promise((resolve) => {
        // http 주소(https가 아닌 곳)나 아주 오래된 브라우저에는 위치 기능이 없어요
        if (!navigator.geolocation) {
            resolve({ error: "위치를 쓸 수 없어" });
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            // err.code: 1 = 권한을 막음, 2 = 위치를 못 잡음, 3 = 시간 초과
            (err) => resolve({
                error: err.code === 1 ? "위치 권한을 켜 줘"
                    : err.code === 3 ? "시간 초과, 다시 눌러 줘"
                    : "위치를 못 찾았어",
            }),
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
        );
    });
}

// 두 점 사이의 거리(m). 지구가 둥근 걸 생각한 공식이에요 (외우지 않아도 돼요)
export function distance(lat1, lng1, lat2, lng2) {
    const R = 6371000; // 지구 반지름 (m)
    const rad = (x) => (x * Math.PI) / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
        + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// 바닷가 너그러움: 어느 지역 경계에도 안 들어가는 곳(갯벌, 간척지, 방파제)에서
// 가장 가까운 지역이 이 거리(m) 안이면 그 지역으로 쳐 줘요
const SHORE_LIMIT = 1500;

// 점에서 지역 경계선까지 가장 가까운 거리(m). 가까운 거리라 지구를 평평하게 보고 계산해요
function edgeDistance(feature, lat, lng) {
    const kx = 111320 * Math.cos((lat * Math.PI) / 180); // 경도 1도 = 몇 m
    const ky = 110540;                                    // 위도 1도 = 몇 m
    const g = feature.geometry;
    const polygons = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    let best = Infinity;
    for (const rings of polygons) {
        for (const ring of rings) {
            for (let i = 1; i < ring.length; i++) {
                // 내 위치를 (0, 0)으로 놓고, 선분 a-b까지의 거리를 재요
                const ax = (ring[i - 1][0] - lng) * kx, ay = (ring[i - 1][1] - lat) * ky;
                const bx = (ring[i][0] - lng) * kx, by = (ring[i][1] - lat) * ky;
                const dx = bx - ax, dy = by - ay;
                const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
                best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
            }
        }
    }
    return best;
}

// (lat, lng)가 어느 지역인지 찾아요. 정밀 경계가 있는 모든 권역에서 찾아요
// 돌려주는 값: { id, name } (지역을 찾음) 또는 null (경계가 있는 권역 밖)
// 경계 파일을 인터넷에서 받아야 해서 async예요. 못 받으면 오류를 던지고, 부른 쪽이 받아서 안내해요
export async function findRegion(lat, lng) {
    const groups = await loadAllPrecise();
    const all = groups.flatMap((g) => g.features);

    // 주의: 지도 데이터는 [경도, 위도] 순서예요. 바꿔 쓰면 엉뚱한 바다를 가리켜요
    const inside = all.find((f) => geoContains(f, [lng, lat]));
    if (inside) return { id: inside.properties.id, name: inside.properties.name };

    // 어느 지역에도 안 들어가는 바닷가·강가라면, 가장 가까운 지역이 가까울 때만 그 지역으로 쳐요
    let nearest = null;
    let nearestDist = Infinity;
    for (const f of all) {
        const d = edgeDistance(f, lat, lng);
        if (d < nearestDist) { nearest = f; nearestDist = d; }
    }
    if (nearest && nearestDist <= SHORE_LIMIT) return { id: nearest.properties.id, name: nearest.properties.name };
    return null;
}
