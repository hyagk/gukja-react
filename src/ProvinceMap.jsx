import { geoMercator, geoPath } from "d3-geo";
import capital from "./data/capital.json"; // 수도권 33개 지역의 진짜 경계 (위도·경도)

// 도화지 크기 (가로 360, 세로 400)
const W = 360;
const H = 400;

// 권역 지도: 그 권역의 진짜 경계를 그리고, 누르면 지역 화면으로 가요
// province: 고른 권역, regions: 그 권역의 지역들, stamps: 도장 기록
// onSelect: 지역을 골랐다고 App에 알리는 함수, onBack: 전국 지도로 돌아가는 함수
function ProvinceMap({ province, regions, stamps, onSelect, onBack }) {
    // 위도·경도를 화면 좌표로 바꾸는 방법(지도 투영). fitSize로 수도권 전체가 도화지에 꽉 차게 맞춰요
    const projection = geoMercator().fitSize([W, H], capital);
    // 경계 하나를 SVG <path>의 d 값으로 바꿔 줘요
    const path = geoPath(projection);

    return (
        <div id="map-screen">
            <button id="map-back" onClick={onBack}>← 전국</button>
            <h1>{province.name}</h1>
            <svg viewBox={`0 0 ${W} ${H}`} width="100%">
                {capital.features.map((f) => {
                    const id = f.properties.id;
                    const region = regions.find((r) => r.id === id); // regions.js에 이 지역이 있는지
                    const [x, y] = path.centroid(f);                 // 도형의 무게중심 (이름 쓸 자리)

                    // 데이터가 없는 지역은 연한 회색(empty), 도장 찍은 지역은 초록색(visited)
                    let cls = "empty";
                    if (region) cls = stamps[id] ? "visited" : "";

                    return (
                        // region && onSelect(region): regions.js에 있는 지역만 눌려요
                        <g key={id} className="region" onClick={() => region && onSelect(region)}>
                            <path d={path(f)} className={cls} />
                            <text x={x} y={y}>{f.properties.name}</text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

export default ProvinceMap;
