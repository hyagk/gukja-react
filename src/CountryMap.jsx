import { center } from "./shape.js";
import { hasProvince } from "./loadProvince.js"; // 지도가 준비된 권역인지

// 전국 지도: 권역 6개를 보여주고, 누르면 그 권역 지도로 가요
// provinces: 권역 목록, regions: 가벼운 지역 목록 (id와 권역만, regionIndex.js), stamps: 도장 기록, onSelect: 권역을 골랐다고 App에 알리는 함수
function CountryMap({ provinces, regions, stamps, onSelect }) {
    return (
        <div id="map-screen">
            <h1>국자</h1>
            {/* 가로 200, 세로 300 크기의 도화지 */}
            <svg viewBox="0 0 200 300" width="100%">
                {provinces.map((p) => {
                    const list = regions.filter((r) => r.province === p.id); // 이 권역에 속한 지역만
                    const done = list.filter((r) => stamps[r.id]).length;    // 그중 도장 찍은 곳 수
                    const ready = hasProvince(p.id);                         // 지도가 준비돼서 열 수 있는지
                    const c = center(p.shape);
                    return (
                        // ready && onSelect(p): ready가 참일 때만 열려요 (C의 &&처럼 앞이 거짓이면 뒤를 안 봐요)
                        <g key={p.id} className="region" onClick={() => ready && onSelect(p)}>
                            <polygon points={p.shape} className={ready ? "" : "empty"} />
                            <text x={c.x} y={c.y}>{p.name}</text>
                            <text x={c.x} y={c.y + 12} className="sub">
                                {/* 글이 있는 지역이 하나라도 있으면 "몇 / 몇", 아직 없으면 "준비 중" (지도가 있으면 열리긴 해요) */}
                                {list.length > 0 ? `${done} / ${list.length}` : "준비 중"}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

export default CountryMap;
