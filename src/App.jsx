import { useState } from "react";
import { regions } from "./regions.js"; // 지역 데이터 (서울, 인천)
import MapScreen from "./MapScreen.jsx"; // 지도 화면
import RegionScreen from "./RegionScreen.jsx"; // 지역 화면

// 전체 관리: 도장 기록, 진행률, 지금 어느 화면인지
function App() {
    // 고른 지역. null이면 지도 화면, 지역이 들어 있으면 그 지역 화면을 보여줘요
    const [selected, setSelected] = useState(null);

    // 도장 기록 묶음: { seoul: "찍은 시각", ... }
    // 두 화면이 같이 쓰니까 App에 둬요. 처음 열 때 한 번만 localStorage에서 꺼내 와요
    const [stamps, setStamps] = useState(() =>
        JSON.parse(localStorage.getItem("stamps") || "{}")
    );

    // 진행률: 도장이 있는 지역만 골라(filter) 세고, 전체로 나눠 퍼센트를 만들어요
    const visited = regions.filter((r) => stamps[r.id]).length;
    const percent = Math.round((visited / regions.length) * 100);

    // 도장 저장: 그 지역에 시각을 넣은 새 묶음을 만들어 저장해요
    function saveStamp(id) {
        const next = { ...stamps, [id]: new Date().toISOString() };
        setStamps(next);
        localStorage.setItem("stamps", JSON.stringify(next));
    }

    return (
        <>
            {/* 맨 위 진행률 바: 두 화면 모두에 보여요 */}
            <div id="top">
                <span id="progress-label">{percent}%</span>
                <div id="bar">
                    <div id="bar-fill" style={{ width: `${percent}%` }} />
                </div>
            </div>

            {/* selected가 있으면 지역 화면, 없으면 지도 화면 */}
            {selected ? (
                <RegionScreen
                    region={selected}
                    stamped={Boolean(stamps[selected.id])}
                    onStamp={() => saveStamp(selected.id)}
                    onBack={() => setSelected(null)}
                />
            ) : (
                <MapScreen regions={regions} stamps={stamps} onSelect={setSelected} />
            )}
        </>
    );
}

export default App;
