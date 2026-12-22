import { geoCentroid, geoMercator, geoPath } from "d3-geo";
import capital from "./data/capital.json"; // 수도권 33개 지역의 진짜 경계 (위도·경도)

// 도화지 크기 (가로 360, 세로 400)
const W = 360;
const H = 400;

// ===== 먼 섬 나누기 (그림만 나눠요. 도장 확인은 RegionScreen에서 인천 전체 경계를 그대로 써요) =====

// 이 경도보다 서쪽에 있는 섬은 "먼 섬"으로 따로 그려요 (백령도·대청도·소청도·연평도)
const FAR_LNG = 125.9;

// 먼 섬을 그리는 왼쪽 위 작은 상자 (x, y, 가로, 세로)
const BOX = { x: 6, y: 6, w: 100, h: 64 };

// 인천 경계는 섬 여러 개가 모인 MultiPolygon이에요. 조각마다 가운데 경도를 보고 둘로 나눠요
const incheon = capital.features.find((f) => f.properties.id === "incheon");
const isFar = (coords) => geoCentroid({ type: "Polygon", coordinates: coords })[0] < FAR_LNG;
const farIslands = {
    type: "Feature",
    properties: incheon.properties,
    geometry: { type: "MultiPolygon", coordinates: incheon.geometry.coordinates.filter(isFar) },
};

// 본 지도용 데이터: 인천에서 먼 섬만 뺀 것. 나머지 32곳은 그대로예요
const mainMap = {
    type: "FeatureCollection",
    features: capital.features.map((f) =>
        f === incheon
            ? { ...f, geometry: { type: "MultiPolygon", coordinates: f.geometry.coordinates.filter((c) => !isFar(c)) } }
            : f
    ),
};

// 본 지도: 먼 섬을 뺀 수도권이 도화지에 꽉 차게 맞춰요
const path = geoPath(geoMercator().fitSize([W, H], mainMap));

// 섬 상자: 먼 섬만 작은 상자 안에 꽉 차게 맞춰요 (안쪽 여백 6)
const boxPath = geoPath(
    geoMercator().fitExtent([[BOX.x + 6, BOX.y + 6], [BOX.x + BOX.w - 6, BOX.y + BOX.h - 6]], farIslands)
);

// ===== 화면 =====

// 권역 지도: 그 권역의 진짜 경계를 그리고, 누르면 지역 화면으로 가요
// province: 고른 권역, regions: 그 권역의 지역들, stamps: 도장 기록, specials: 완성 기록
// onSelect: 지역을 골랐다고 App에 알리는 함수, onBack: 전국 지도로 돌아가는 함수
function ProvinceMap({ province, regions, stamps, specials, onSelect, onBack }) {
    // 지역 하나의 색(class)과 누르면 열릴 지역을 정해요. 본 지도와 섬 상자가 같이 써요
    function look(id) {
        const region = regions.find((r) => r.id === id); // regions.js에 이 지역이 있는지
        // 데이터가 없는 지역은 연한 회색(empty)
        // 완성한 지역은 진한 초록(complete)이 먼저, 도장만 찍은 지역은 초록(visited)
        let cls = "empty";
        if (region) cls = specials[id] ? "complete" : stamps[id] ? "visited" : "";
        return { region, cls };
    }

    const islands = look("incheon"); // 섬 상자는 인천과 똑같이 움직여요

    return (
        <div id="map-screen">
            <button id="map-back" onClick={onBack}>← 전국</button>
            <h1>{province.name}</h1>
            <svg viewBox={`0 0 ${W} ${H}`} width="100%">
                {/* 본 지도 */}
                {mainMap.features.map((f) => {
                    const id = f.properties.id;
                    const { region, cls } = look(id);
                    const [x, y] = path.centroid(f); // 도형의 무게중심 (이름 쓸 자리)

                    return (
                        // region && onSelect(region): regions.js에 있는 지역만 눌려요
                        <g key={id} className="region" onClick={() => region && onSelect(region)}>
                            <path d={path(f)} className={cls} />
                            <text x={x} y={y}>{f.properties.name}</text>
                        </g>
                    );
                })}

                {/* 왼쪽 위 섬 상자: 상자 어디를 눌러도 인천이 열려요 */}
                <g className="region" onClick={() => islands.region && onSelect(islands.region)}>
                    <rect className="inset" x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx="4" />
                    <path d={boxPath(farIslands)} className={islands.cls} />
                    <text className="inset-label" x={BOX.x + BOX.w / 2} y={BOX.y + BOX.h - 4}>서해 섬 (인천)</text>
                </g>
            </svg>
        </div>
    );
}

export default ProvinceMap;
