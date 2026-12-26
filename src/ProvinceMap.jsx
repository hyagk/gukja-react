import { useEffect, useMemo, useRef, useState } from "react";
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
    // 이름 쓸 자리(도형의 무게중심), 짧은 이름, 도형 넓이를 미리 구해 둬요
    // 넓은 지역부터 줄을 세워 둬요. 이름이 겹치면 넓은 지역 이름이 먼저 자리를 차지해요
    const labels = mainMap.features
        .map((f) => {
            const [x, y] = path.centroid(f);
            return { id: f.properties.id, name: shortName(f.properties.name), x, y, area: path.area(f) };
        })
        .sort((a, b) => b.area - a.area);
    return { mainMap, path, labels };
}

// 지도에 쓸 짧은 이름: 끝의 "특별시·광역시·시·군"을 떼요 (춘천시 → 춘천, 서울특별시 → 서울)
// 지역 화면의 제목은 regions 파일의 name을 그대로 써서 바뀌지 않아요
function shortName(name) {
    return name.replace(/(특별시|광역시|시|군)$/, "");
}

// 겹치지 않는 이름만 골라요 (k: 지금 배율)
// 글자 크기는 그대로인데 지역 사이는 k배로 벌어지니까, 확대할수록 숨은 이름이 하나씩 나와요
// 이름 상자: 한글 한 글자 폭을 글자 크기(LABEL_SIZE)만큼으로 어림잡아요
const LABEL_SIZE = 11; // index.css의 .map-label font-size와 같아야 해요
function visibleLabels(labels, k) {
    const shown = [];
    for (const l of labels) {
        const w = l.name.length * LABEL_SIZE + 2; // 양옆 1칸씩 여유
        const box = { x0: l.x * k - w / 2, x1: l.x * k + w / 2, y0: l.y * k - LABEL_SIZE, y1: l.y * k + 2 };
        const hit = shown.some((s) => box.x0 < s.box.x1 && s.box.x0 < box.x1 && box.y0 < s.box.y1 && s.box.y0 < box.y1);
        if (!hit) shown.push({ ...l, box });
    }
    return shown;
}

// ===== 확대 =====
// 화면 배율: 1이면 원래 크기, 최대 5배까지 키울 수 있어요
const MAX_ZOOM = 5;

// 지도가 도화지 밖으로 다 나가 버리지 않게 옮긴 거리를 묶어 둬요
// k: 배율, x·y: 옮긴 거리 (도화지 단위)
function clampView({ k, x, y }) {
    k = Math.min(MAX_ZOOM, Math.max(1, k));
    return {
        k,
        x: Math.min(0, Math.max(W - W * k, x)),
        y: Math.min(0, Math.max(H - H * k, y)),
    };
}



// ===== 화면 =====

// 권역 지도: 그 권역의 진짜 경계를 그리고, 누르면 지역 화면으로 가요
// 권역마다 마지막으로 보던 확대 상태: { capital: { k, x, y } }
// 지도 화면이 사라졌다 다시 생겨도 남아 있도록 컴포넌트 밖에 둬요 (새로고침하면 처음으로 돌아가요)
const savedViews = {};

// province: 고른 권역, map: 그 권역의 표시용 지도, regions: 그 권역의 지역들, stamps: 도장 기록, specials: 완성 기록
// onSelect: 지역을 골랐다고 App에 알리는 함수, onBack: 전국 지도로 돌아가는 함수
function ProvinceMap({ province, map, regions, stamps, specials, onSelect, onBack }) {
    // useMemo: 지도가 바뀔 때만 다시 계산해요 (도장 하나 찍을 때마다 섬을 다시 고르지 않게)
    const { mainMap, path, labels } = useMemo(() => makeMap(map), [map]);

    // 글이 아직 없는 지역을 눌렀을 때 지도 아래에 잠깐 뜨는 안내
    const [notice, setNotice] = useState("");
    function pick(region, name) {
        if (moved.current) return; // 손가락으로 끌거나 확대한 직후의 "누름"은 무시해요
        if (region) return onSelect(region);
        setNotice(`${name}은(는) 아직 준비 중이야`);
        setTimeout(() => setNotice(""), 2000);
    }

    // 지역 하나의 색(class)과 누르면 열릴 지역을 정해요
    function look(id) {
        const region = regions.find((r) => r.id === id); // 이 권역의 글 파일에 이 지역이 있는지
        // 데이터가 없는 지역은 연한 회색(empty)
        // 완성한 지역은 진한 초록(complete)이 먼저, 도장만 찍은 지역은 초록(visited)
        let cls = "empty";
        if (region) cls = specials[id] ? "complete" : stamps[id] ? "visited" : "";
        return { region, cls };
    }

    // ----- 두 손가락 확대, 한 손가락 끌기 -----
    // view: 지금 배율과 옮긴 거리. viewRef는 같은 값을 손가락 계산 중에 바로 읽으려고 둔 상자예요
    // 처음에는 지난번에 보던 확대 상태로 열어요 (다른 메뉴나 지역 화면에 갔다 와도 그대로)
    const [view, setViewState] = useState(() => savedViews[province.id] ?? { k: 1, x: 0, y: 0 });
    const viewRef = useRef(view);
    const provinceId = useRef(province.id); // 이 지도는 권역마다 새로 만들어져서 id가 안 바뀌어요
    function setView(v) {
        viewRef.current = v;
        savedViews[provinceId.current] = v;
        setViewState(v);
    }
    const svgRef = useRef(null);
    const pointers = useRef(new Map()); // 화면에 닿아 있는 손가락들 { 번호: {x, y} }
    const gesture = useRef(null);       // 지금 하는 동작이 시작될 때의 모습
    const moved = useRef(false);        // 이번 터치에서 손가락이 움직였는지 (움직였으면 "누름"이 아니에요)

    // 화면 좌표(px)를 도화지 좌표로 바꿔요. 휴대폰에서는 도화지 1칸이 화면 1px보다 작아요
    function toSvg(px, py) {
        const r = svgRef.current.getBoundingClientRect();
        return { x: ((px - r.left) * W) / r.width, y: ((py - r.top) * H) / r.height };
    }

    // 손가락이 몇 개인지 보고 동작을 새로 시작해요
    function startGesture() {
        const pts = [...pointers.current.values()];
        const v = viewRef.current;
        if (pts.length >= 2) {
            const [a, b] = pts;
            gesture.current = { type: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view: v };
        } else if (pts.length === 1) {
            gesture.current = { type: "pan", start: pts[0], view: v };
        } else {
            gesture.current = null;
        }
    }

    function onPointerDown(e) {
        if (pointers.current.size === 0) moved.current = false; // 새 터치의 시작
        pointers.current.set(e.pointerId, toSvg(e.clientX, e.clientY));
        startGesture();
    }

    function onPointerMove(e) {
        if (!pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, toSvg(e.clientX, e.clientY));
        const g = gesture.current;
        if (!g) return;
        const pts = [...pointers.current.values()];
        if (g.type === "pinch" && pts.length >= 2) {
            // 손가락 사이가 벌어진 만큼 키우고, 두 손가락 가운데 아래 있던 곳이 손가락을 따라오게 해요
            const [a, b] = pts;
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            const k = Math.min(MAX_ZOOM, Math.max(1, (g.view.k * dist) / g.dist));
            const mapX = (g.mid.x - g.view.x) / g.view.k; // 시작할 때 가운데 아래 있던 지도 위치
            const mapY = (g.mid.y - g.view.y) / g.view.k;
            setView(clampView({ k, x: mid.x - mapX * k, y: mid.y - mapY * k }));
            moved.current = true;
        } else if (g.type === "pan") {
            const dx = pts[0].x - g.start.x;
            const dy = pts[0].y - g.start.y;
            if (Math.hypot(dx, dy) > 6) moved.current = true; // 살짝 떨린 건 누름으로 봐줘요
            if (g.view.k > 1) setView(clampView({ k: g.view.k, x: g.view.x + dx, y: g.view.y + dy }));
        }
    }

    function onPointerUp(e) {
        pointers.current.delete(e.pointerId);
        startGesture(); // 두 손가락 중 하나를 떼면 남은 손가락으로 끌기를 이어가요
    }

    // 컴퓨터에서 시험할 때: 마우스 휠로 확대 (휴대폰에는 없어요)
    // 페이지가 같이 스크롤되지 않게 하려면 passive: false로 직접 달아야 해요
    useEffect(() => {
        const svg = svgRef.current;
        function onWheel(e) {
            e.preventDefault();
            const v = viewRef.current;
            const p = toSvg(e.clientX, e.clientY);
            const k = Math.min(MAX_ZOOM, Math.max(1, v.k * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
            setView(clampView({ k, x: p.x - ((p.x - v.x) / v.k) * k, y: p.y - ((p.y - v.y) / v.k) * k }));
        }
        svg.addEventListener("wheel", onWheel, { passive: false });
        return () => svg.removeEventListener("wheel", onWheel);
    }, []);

    const zoomed = view.k > 1;

    // 지금 배율에서 보일 이름만. 배율이 바뀔 때만 다시 골라요 (옮기기만 하면 겹침은 그대로라서)
    // 이름이 숨은 지역도 도형은 그대로 있어서 누르면 열려요
    const shownLabels = useMemo(() => visibleLabels(labels, view.k), [labels, view.k]);

    // 제목 옆 "간 곳 / 전체": 지도에 그려진 지역 수로 세요 (글이 아직 없는 지역도 전체에 들어가요)
    const total = mainMap.features.length;
    const done = mainMap.features.filter((f) => stamps[f.properties.id]).length;

    return (
        <div id="map-screen">
            <button id="map-back" onClick={onBack}>← 전국</button>
            <h1>{province.name}<span id="count">{done} / {total}</span></h1>
            <svg
                ref={svgRef}
                id="province-svg"
                viewBox={`0 0 ${W} ${H}`}
                width="100%"
                // 원래 크기일 때는 위아래로 끌면 페이지가 스크롤돼요. 확대하면 손가락이 지도만 움직여요
                style={{ touchAction: zoomed ? "none" : "pan-y" }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onPointerLeave={onPointerUp}
            >
                {/* 도형: 통째로 확대해요. vector-effect 덕분에 확대해도 경계선 굵기는 그대로예요 */}
                <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
                    {mainMap.features.map((f) => {
                        const id = f.properties.id;
                        const { region, cls } = look(id);
                        return (
                            // 글 파일에 있는 지역은 지역 화면으로, 없는 지역은 "준비 중" 안내만 띄워요
                            <g key={id} className="region" onClick={() => pick(region, f.properties.name)}>
                                <path d={path(f)} className={cls} vectorEffect="non-scaling-stroke" />
                            </g>
                        );
                    })}
                </g>
                {/* 이름: 확대 그룹 밖에 따로 써서, 자리만 따라가고 글자 크기는 그대로예요. 겹치는 이름은 숨겨요 */}
                {shownLabels.map((l) => (
                    <text key={l.id} className="map-label" x={l.x * view.k + view.x} y={l.y * view.k + view.y}>
                        {l.name}
                    </text>
                ))}
            </svg>
            <p id="map-notice">
                {notice || (zoomed ? "" : "두 손가락으로 지도를 키울 수 있어")}
            </p>
            {zoomed && (
                <button id="map-reset" onClick={() => setView({ k: 1, x: 0, y: 0 })}>원래 크기로</button>
            )}
        </div>
    );
}

export default ProvinceMap;
