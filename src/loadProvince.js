// ===== 권역 데이터 불러오기 =====
// 권역의 글(regions/<권역>.js)과 지도(data/<권역>.json)는 첫 화면에 싣지 않고,
// 그 권역을 열 때 import()로 받아 와요. import()는 "필요할 때 인터넷에서 불러오기"예요.
// 새 권역을 만들면 아래 두 목록에 한 줄씩 추가해요.

// 권역 id → 글과 표시용 지도를 함께 불러오는 함수
// Promise.all: 두 파일을 동시에 받고, 둘 다 끝나면 다음으로 가요
const loaders = {
    capital: () =>
        Promise.all([import("./regions/capital.js"), import("./data/capital.json")]).then(([text, map]) => ({
            regions: text.regions,
            map: map.default,
        })),
    gangwon: () =>
        Promise.all([import("./regions/gangwon.js"), import("./data/gangwon.json")]).then(([text, map]) => ({
            regions: text.regions,
            map: map.default,
        })),
};

// 권역 id → 도장 확인용 정밀 경계를 불러오는 함수 (도장 찍기를 누를 때만 받아요)
const preciseLoaders = {
    capital: () => import("./data/capital-precise.json").then((m) => m.default),
    gangwon: () => import("./data/gangwon-precise.json").then((m) => m.default),
};

// 지도가 준비된 권역인지 (전국 지도에서 눌러서 열 수 있는지)
export function hasProvince(id) {
    return id in loaders;
}

// 권역 열기용: { regions, map }을 돌려줘요. 실패하면 오류를 던져요(throw)
export function loadProvince(id) {
    return loaders[id]();
}

// 도장 확인용: 정밀 경계가 없는 권역이면 null (그때는 지역의 네모 범위로 확인해요)
export function loadPrecise(id) {
    return preciseLoaders[id] ? preciseLoaders[id]() : Promise.resolve(null);
}

// 땅이 맞닿은 권역 (provinces.js의 id). 1.5km 바닷가 너그러움이 다른 권역 땅으로 넘어가는 걸 막는 데 써요
// 맞닿지 않은 권역은 1.5km 안에 들어올 일이 없어서 받을 필요가 없어요
// 제주는 다른 권역과 땅이 안 닿아서 비어 있어요
const NEIGHBORS = {
    capital: ["gangwon", "chungcheong"],
    gangwon: ["capital", "chungcheong", "gyeongsang"],
    chungcheong: ["capital", "gangwon", "gyeongsang", "jeolla"],
    gyeongsang: ["gangwon", "chungcheong", "jeolla"],
    jeolla: ["chungcheong", "gyeongsang"],
    jeju: [],
};

// 맞닿은 권역들의 정밀 경계를 불러와요 (배열로 돌려줘요. 아직 경계가 없는 권역은 건너뛰어요)
// 도장 확인에서 "이 권역 어디에도 안 들어가는 곳"일 때만 써요. 예: 남이섬(춘천)에서 가평 도장을 누르면
// 수도권 경계만으로는 "가평 옆 물가"로 보이니까, 강원 땅인지 한 번 더 확인해요
export function loadNeighborPrecise(id) {
    const list = (NEIGHBORS[id] || []).filter((k) => preciseLoaders[k]);
    return Promise.all(list.map((k) => preciseLoaders[k]()));
}

// ===== 실패 이유 알아내기 =====
// 돌려주는 값: { reason: 화면에 보일 이유, canReload: true면 "새로고침" 버튼을 보여줘요 }
export async function explainError() {
    // 1. 휴대폰이 아예 인터넷에 안 붙어 있을 때 (비행기 모드, 산속에서 신호 없음)
    if (!navigator.onLine) {
        return { reason: "인터넷이 끊겨 있어. 신호가 잡히면 다시 시도해 줘.", canReload: false };
    }

    // 2. 내 컴퓨터에서 개발할 때는 새 버전 확인을 건너뛰어요
    if (import.meta.env.DEV) {
        return { reason: "파일을 불러오지 못했어.", canReload: false };
    }

    // 3. 사이트 첫 페이지를 새로 받아 봐요
    //    - 못 받으면: 인터넷이 약한 거예요 → 다시 시도
    //    - 받았는데 지금 화면의 파일 이름이 거기 없으면: 그새 새 버전이 올라가서
    //      옛 파일이 지워진 거예요 → 새로고침해야 새 파일을 받아요
    try {
        const res = await fetch("/", { cache: "no-store" });
        const html = await res.text();
        const myFile = new URL(import.meta.url).pathname.split("/").pop(); // 예: index-AbC123.js
        if (!html.includes(myFile)) {
            return { reason: "앱이 새 버전으로 바뀌었어. 새로고침해 줘.", canReload: true };
        }
        return { reason: "파일을 불러오지 못했어. 다시 시도해 줘.", canReload: false };
    } catch {
        return { reason: "인터넷이 약해서 불러오지 못했어. 신호가 좋은 곳에서 다시 시도해 줘.", canReload: false };
    }
}
