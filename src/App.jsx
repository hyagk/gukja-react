import { useRef, useState } from "react";
import { regionIndex } from "./regionIndex.js"; // 가벼운 지역 목록 (id와 권역만). 진행률을 세는 데 써요
import { provinces } from "./provinces.js"; // 권역 데이터 (수도권, 강원, ...)
import CountryMap from "./CountryMap.jsx"; // 전국 지도
import ProvinceMap from "./ProvinceMap.jsx"; // 권역 지도
import RegionScreen from "./RegionScreen.jsx"; // 지역 화면
import { loadProvince, explainError } from "./loadProvince.js"; // 권역의 글과 지도를 그때그때 불러오기

// 전국 지역 수: 여섯 권역의 total을 더해요 (161곳). reduce는 "하나씩 더해 가기"예요
const NATIONAL_TOTAL = provinces.reduce((sum, p) => sum + p.total, 0);

// 내 컴퓨터에서만: 161이 맞는지 확인해요. 권역 total을 잘못 고치면 콘솔에 경고가 떠요
if (import.meta.env.DEV && NATIONAL_TOTAL !== 161) console.warn("전국 지역 수가 161이 아니에요:", NATIONAL_TOTAL);

// 진행률 글자: 0곳이면 "0%", 다 가면 "100%", 그 사이는 "0.6%"처럼 소수점 한 자리
// toFixed(1)은 숫자를 소수점 한 자리 글자로 바꿔 줘요 (반올림)
function percentText(visited, total) {
    if (visited === 0) return "0%";
    if (visited === total) return "100%";
    return ((visited / total) * 100).toFixed(1) + "%";
}

// 전체 관리: 도장 기록, 진행률, 지금 어느 화면인지
function App() {
    // 고른 권역. null이면 전국 지도
    const [province, setProvince] = useState(null);

    // 고른 지역. 지역이 들어 있으면 그 지역 화면을 보여줘요
    const [selected, setSelected] = useState(null);

    // 도장 기록 묶음: { seoul: "찍은 시각", ... }
    // 두 화면이 같이 쓰니까 App에 둬요. 처음 열 때 한 번만 localStorage에서 꺼내 와요
    const [stamps, setStamps] = useState(() =>
        JSON.parse(localStorage.getItem("stamps") || "{}")
    );

    // 완성 기록 묶음 (스페셜 플레이스를 찾은 지역): 도장과 똑같은 방식이에요
    const [specials, setSpecials] = useState(() =>
        JSON.parse(localStorage.getItem("specials") || "{}")
    );

    // 불러온 권역 묶음: { capital: { regions: 글 목록, map: 표시용 지도 } }
    // 한 번 받은 권역은 여기 넣어 두고, 다시 열 때는 바로 꺼내 써요
    const [loaded, setLoaded] = useState({});

    // 불러오기 상태: null(괜찮음) / { id, loading: true } / { id, reason, canReload } (실패)
    const [loadState, setLoadState] = useState(null);

    // 권역마다 연달아 실패한 횟수: { capital: 2 }
    // 사파리·파이어폭스는 import()가 한 번 실패하면 그 실패를 기억해서, 인터넷이 돌아와도
    // "다시 시도"가 계속 실패할 수 있어요. 그래서 두 번째 실패부터는 새로고침 버튼도 보여줘요
    // useRef: 화면을 다시 그리지 않고 값만 기억하는 상자예요
    const fails = useRef({});

    // 진행률: 가벼운 목록(regionIndex)으로 간 곳을 세서, 권역 파일을 안 받아도 첫 화면에 바로 보여요
    // 기준은 글이 있는 곳 수가 아니라 전국 161곳이에요 (NATIONAL_TOTAL)
    // 글자는 소수점 한 자리라 한 곳만 가도 꼭 올라가요 (161곳에서 한 곳은 약 0.6%)
    // 막대는 반올림하지 않은 실제 비율만큼 차요
    const visited = regionIndex.filter((r) => stamps[r.id]).length;
    const ratio = (visited / NATIONAL_TOTAL) * 100;

    // 권역 열기: 아직 안 받은 권역이면 불러와요
    async function openProvince(p) {
        setProvince(p);
        if (loaded[p.id]) return; // 이미 받았으면 끝
        setLoadState({ id: p.id, loading: true });
        try {
            const data = await loadProvince(p.id);
            checkIndex(p.id, data.regions);
            // 내 컴퓨터에서만: 지도에 그려진 지역 수가 provinces.js의 total과 같은지 확인해요
            if (import.meta.env.DEV && data.map.features.length !== p.total)
                console.warn(`${p.name} 지도는 ${data.map.features.length}곳인데 total은 ${p.total}이에요`);
            fails.current[p.id] = 0; // 성공하면 실패 횟수를 지워요
            setLoaded((prev) => ({ ...prev, [p.id]: data }));
            setLoadState(null);
        } catch {
            // 실패 이유(인터넷 끊김, 약함, 새 버전)를 알아내서 보여줘요
            const why = await explainError();
            const count = (fails.current[p.id] || 0) + 1;
            fails.current[p.id] = count;
            setLoadState({ id: p.id, ...why, repeated: count >= 2 });
        }
    }

    // 도장 저장: 그 지역에 시각을 넣은 새 묶음을 만들어 저장해요
    function saveStamp(id) {
        const next = { ...stamps, [id]: new Date().toISOString() };
        setStamps(next);
        localStorage.setItem("stamps", JSON.stringify(next));
    }

    // 완성 저장: saveStamp와 같고, specials에 저장해요
    function saveSpecial(id) {
        const next = { ...specials, [id]: new Date().toISOString() };
        setSpecials(next);
        localStorage.setItem("specials", JSON.stringify(next));
    }

    return (
        <>
            {/* 맨 위 진행률 바: 두 화면 모두에 보여요 */}
            <div id="top">
                <span id="progress-label">전국 {percentText(visited, NATIONAL_TOTAL)}</span>
                <div id="bar">
                    <div id="bar-fill" style={{ width: `${ratio}%` }} />
                </div>
            </div>

            {/* selected가 있으면 지역 화면, 없고 province가 있으면 권역 지도, 둘 다 없으면 전국 지도 */}
            {/* 지역 화면에서 ← 지도를 누르면 selected만 비워져서 권역 지도로 돌아가요 */}
            {selected ? (
                <RegionScreen
                    region={selected}
                    stamped={Boolean(stamps[selected.id])}
                    completed={Boolean(specials[selected.id])}
                    onStamp={() => saveStamp(selected.id)}
                    onSpecial={() => saveSpecial(selected.id)}
                    onBack={() => setSelected(null)}
                />
            ) : province && !loaded[province.id] ? (
                // 권역을 아직 못 받았으면: 불러오는 중이거나, 실패 이유와 버튼
                <ProvinceLoading
                    province={province}
                    state={loadState && loadState.id === province.id ? loadState : { loading: true }}
                    onRetry={() => openProvince(province)}
                    onBack={() => setProvince(null)}
                />
            ) : province ? (
                <ProvinceMap
                    province={province}
                    map={loaded[province.id].map}
                    regions={loaded[province.id].regions}
                    stamps={stamps}
                    specials={specials}
                    onSelect={setSelected}
                    onBack={() => setProvince(null)}
                />
            ) : (
                <CountryMap provinces={provinces} regions={regionIndex} stamps={stamps} onSelect={openProvince} />
            )}
        </>
    );
}

// 권역을 불러오는 동안, 또는 실패했을 때 보이는 화면
// state: { loading: true } 이거나 { reason: 실패 이유, canReload: 새 버전이 나왔는지, repeated: 두 번 넘게 실패했는지 }
function ProvinceLoading({ province, state, onRetry, onBack }) {
    return (
        <div id="map-screen">
            <button id="map-back" onClick={onBack}>← 전국</button>
            <h1>{province.name}</h1>
            <div id="load-box">
                {state.loading ? (
                    <p>불러오는 중...</p>
                ) : (
                    <>
                        <p>{state.reason}</p>
                        {/* 두 번째 실패부터는 브라우저가 실패를 기억했을 수 있어서 새로고침도 권해요 */}
                        {state.repeated && !state.canReload && (
                            <p className="hint">계속 안 되면 인터넷이 연결된 걸 확인하고 새로고침해 줘.</p>
                        )}
                        {/* 새 버전이 나왔으면 새로고침만, 아니면 다시 시도 (두 번째 실패부터는 새로고침도) */}
                        {!state.canReload && <button onClick={onRetry}>다시 시도</button>}
                        {(state.canReload || state.repeated) && (
                            <button onClick={() => window.location.reload()}>새로고침</button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

// 내 컴퓨터에서만: 불러온 권역의 지역 id와 가벼운 목록(regionIndex)이 같은지 확인해요
// 다르면 진행률이 틀리니까 콘솔에 경고를 띄워요. 인터넷 주소에서는 아무것도 안 해요
function checkIndex(provinceId, regions) {
    if (!import.meta.env.DEV) return;
    const a = regions.map((r) => r.id).sort().join(",");
    const b = regionIndex.filter((r) => r.province === provinceId).map((r) => r.id).sort().join(",");
    if (a !== b) console.warn(`regionIndex.js와 regions/${provinceId}.js의 지역 id가 달라요`, { a, b });
}

export default App;
