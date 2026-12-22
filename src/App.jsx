import { useState } from "react";
import { regions } from "./regions.js"; // 지역 데이터 (서울, 인천)
import { provinces } from "./provinces.js"; // 권역 데이터 (수도권, 강원, ...)
import CountryMap from "./CountryMap.jsx"; // 전국 지도
import ProvinceMap from "./ProvinceMap.jsx"; // 권역 지도
import RegionScreen from "./RegionScreen.jsx"; // 지역 화면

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

    // 진행률: 도장이 있는 지역만 골라(filter) 세고, 전체로 나눠 퍼센트를 만들어요
    const visited = regions.filter((r) => stamps[r.id]).length;
    const percent = Math.round((visited / regions.length) * 100);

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
                <span id="progress-label">{percent}%</span>
                <div id="bar">
                    <div id="bar-fill" style={{ width: `${percent}%` }} />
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
            ) : province ? (
                <ProvinceMap
                    province={province}
                    regions={regions.filter((r) => r.province === province.id)}
                    stamps={stamps}
                    specials={specials}
                    onSelect={setSelected}
                    onBack={() => setProvince(null)}
                />
            ) : (
                <CountryMap provinces={provinces} regions={regions} stamps={stamps} onSelect={setProvince} />
            )}
        </>
    );
}

export default App;
