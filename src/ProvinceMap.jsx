import { center } from "./shape.js";

// 권역 지도: 그 권역의 지역들을 보여주고, 누르면 지역 화면으로 가요
// province: 고른 권역, regions: 그 권역의 지역들, stamps: 도장 기록
// onSelect: 지역을 골랐다고 App에 알리는 함수, onBack: 전국 지도로 돌아가는 함수
function ProvinceMap({ province, regions, stamps, onSelect, onBack }) {
    return (
        <div id="map-screen">
            <button id="map-back" onClick={onBack}>← 전국</button>
            <h1>{province.name}</h1>
            {/* 가로 260, 세로 200 크기의 도화지 */}
            <svg viewBox="0 0 260 200" width="100%">
                {regions.map((r) => {
                    const c = center(r.shape);
                    return (
                        // <g>: 도형과 이름을 한 묶음으로. 그래서 글자를 눌러도 그 지역이 열려요
                        <g key={r.id} className="region" onClick={() => onSelect(r)}>
                            {/* 도장 찍은 지역은 visited가 붙어 초록색 */}
                            <polygon points={r.shape} className={stamps[r.id] ? "visited" : ""} />
                            <text x={c.x} y={c.y}>{r.name}</text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

export default ProvinceMap;
