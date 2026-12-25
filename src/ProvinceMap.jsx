import { useMemo } from "react";
import { geoCentroid, geoMercator, geoPath } from "d3-geo";
// 지도 데이터(data/<권역>.json)는 여기서 직접 싣지 않고, 권역을 열 때 App이 불러와서 map으로 넘겨줘요

// 도화지 크기 (가로 360, 세로 400)
const W = 360;
const H = 400;

// ===== 먼 섬 빼기 =====
// 규칙: 먼 섬은 지도에 그리지 않지만, 가서 도장을 찍으면 속한 칸(인천)으로 찍혀요
// 그림에서만 빼요. 도장 확인은 RegionScreen에서 섬까지 포함한 인천 전체 경계를 그대로 써요

// 이 경도보다 서쪽에 있는 섬은 "먼 섬"으로 보고 그리지 않아요 (백령도·대청도·소청도·연평도)
const FAR_LNG = 125.9;

// 인천 경계는 섬 여러 개가 모인 MultiPolygon이에요. 조각마다 가운데 경도를 보고 먼 섬을 골라요
const isFar = (coords) => geoCentroid({ type: "Polygon", coordinates: coords })[0] < FAR_LNG;

// 본 지도용 데이터와 그리는 도구를 만들어요
// 인천에서만 먼 섬을 빼고, 나머지는 그대로예요 (인천이 없는 권역은 아무것도 안 빠져요)
function makeMap(geo) {
    const mainMap = {
        type: "FeatureCollection",
        features: geo.features.map((f) =>
            f.properties.id === "incheon"
                ? { ...f, geometry: { type: "MultiPolygon", coordinates: f.geometry.coordinates.filter((c) => !isFar(c)) } }
                : f
        ),
    };
    // 본 지도가 도화지에 꽉 차게 맞춰요
    const path = geoPath(geoMercator().fitSize([W, H], mainMap));
    return { mainMap, path };
}

// ===== 화면 =====

// 권역 지도: 그 권역의 진짜 경계를 그리고, 누르면 지역 화면으로 가요
// province: 고른 권역, map: 그 권역의 표시용 지도, regions: 그 권역의 지역들, stamps: 도장 기록, specials: 완성 기록
// onSelect: 지역을 골랐다고 App에 알리는 함수, onBack: 전국 지도로 돌아가는 함수
function ProvinceMap({ province, map, regions, stamps, specials, onSelect, onBack }) {
    // useMemo: 지도가 바뀔 때만 다시 계산해요 (도장 하나 찍을 때마다 섬을 다시 고르지 않게)
    const { mainMap, path } = useMemo(() => makeMap(map), [map]);

    // 지역 하나의 색(class)과 누르면 열릴 지역을 정해요
    function look(id) {
        const region = regions.find((r) => r.id === id); // 이 권역의 글 파일에 이 지역이 있는지
        // 데이터가 없는 지역은 연한 회색(empty)
        // 완성한 지역은 진한 초록(complete)이 먼저, 도장만 찍은 지역은 초록(visited)
        let cls = "empty";
        if (region) cls = specials[id] ? "complete" : stamps[id] ? "visited" : "";
        return { region, cls };
    }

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
                        // region && onSelect(region): 글 파일에 있는 지역만 눌려요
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
