import { useRef, useState } from "react";
import { geoContains } from "d3-geo";
// 도장 확인용 정밀 경계는 data/<권역>-precise.json이에요 (지도 그리기는 가벼운 <권역>.json을 따로 써요)
// 해안선이 복잡한 곳(섬, 항구)도 정확하게 들어오도록 덜 줄인 파일이라 조금 무거워서,
// 처음부터 싣지 않고 "도장 찍기"를 누를 때 불러와요. 불러오는 함수는 loadProvince.js에 있어요
import { loadPrecise, loadNeighborPrecise, explainError } from "./loadProvince.js";

// 시험 모드: 내 컴퓨터(localhost:5173)에서 열면 true라서 어디서든 도장이 찍혀요
// 인터넷 주소(workers.dev)에서 열면 false라서 진짜 위치를 확인해요. 손으로 켜고 끌 필요 없어요
const TEST_MODE = window.location.hostname === "localhost";

// (lat, lng)가 지역 네모 범위(box) 안에 있는지. 화면과 상관없는 도구라서 컴포넌트 밖에 둬요
function inBox(lat, lng, box) {
    return lat >= box.minLat && lat <= box.maxLat
        && lng >= box.minLng && lng <= box.maxLng;
}

// 바닷가 너그러움: 어느 지역 경계에도 안 들어가는 곳(갯벌, 간척지, 방파제)에서
// 가장 가까운 지역이 이 거리(m) 안이면 그 지역으로 쳐 줘요
const SHORE_LIMIT = 1500;

// 점에서 지역 경계선까지 가장 가까운 거리(m). 가까운 거리라 지구를 평평하게 보고 계산해요
function edgeDistance(feature, lat, lng) {
    const kx = 111320 * Math.cos((lat * Math.PI) / 180); // 경도 1도 = 몇 m
    const ky = 110540;                                    // 위도 1도 = 몇 m
    const g = feature.geometry;
    const polygons = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    let best = Infinity;
    for (const rings of polygons) {
        for (const ring of rings) {
            for (let i = 1; i < ring.length; i++) {
                // 내 위치를 (0, 0)으로 놓고, 선분 a-b까지의 거리를 재요
                const ax = (ring[i - 1][0] - lng) * kx, ay = (ring[i - 1][1] - lat) * ky;
                const bx = (ring[i][0] - lng) * kx, by = (ring[i][1] - lat) * ky;
                const dx = bx - ax, dy = by - ay;
                const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
                best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
            }
        }
    }
    return best;
}

// (lat, lng)가 지역의 진짜 경계 안에 있는지
// 경계 데이터가 없는 지역은 예전처럼 네모(box)로 확인해요 (다른 권역을 만들기 전까지 쓰는 안전장치)
// 정밀 경계 파일을 인터넷에서 받아야 해서 async예요. 못 받으면 오류를 던지고, stamp()가 받아서 안내해요
// 돌려주는 값: { ok: 도장을 줘도 되는지, where: 다른 지역 안이면 그 지역 이름 (모르면 null) }
async function isInside(region, lat, lng) {
    // 이 지역이 속한 권역의 정밀 경계 (정밀 경계가 없는 권역이면 null)
    const own = await loadPrecise(region.province);
    if (!own) return { ok: inBox(lat, lng, region.box), where: null };
    const feature = own.features.find((f) => f.properties.id === region.id);
    if (!feature) return { ok: inBox(lat, lng, region.box), where: null };

    // 주의: 지도 데이터는 [경도, 위도] 순서예요. 바꿔 쓰면 엉뚱한 바다를 가리켜요
    const p = [lng, lat];
    if (geoContains(feature, p)) return { ok: true, where: null };

    // 같은 권역의 다른 지역 안이면 당연히 아니에요. 어디인지 알려줘요
    const sameProvince = own.features.find((f) => geoContains(f, p));
    if (sameProvince) return { ok: false, where: sameProvince.properties.name };

    // 맞닿은 권역 땅 안이어도 아니에요 (예: 남이섬은 춘천이라, 거기서 가평 도장은 안 돼요)
    // 이 경우에만 맞닿은 권역 경계를 받아요. 보통은 위에서 끝나서 추가로 받지 않아요
    const others = await loadNeighborPrecise(region.province);
    const all = [...own.features, ...others.flatMap((g) => g.features)];
    const otherProvince = all.find((f) => geoContains(f, p));
    if (otherProvince) return { ok: false, where: otherProvince.properties.name };

    // 어느 지역에도 안 들어가는 바닷가·강가라면, 가장 가까운 지역이 이 지역이고 가까울 때만 인정해요
    // 가장 가까운 지역은 모든 권역에서 찾아요 (권역 경계의 강가에서 엉뚱한 쪽이 이기지 않게)
    let nearest = null;
    let nearestDist = Infinity;
    for (const f of all) {
        const d = edgeDistance(f, lat, lng);
        if (d < nearestDist) { nearest = f; nearestDist = d; }
    }
    return { ok: nearest === feature && nearestDist <= SHORE_LIMIT, where: null };
}

// 두 점 사이의 거리(m). 지구가 둥근 걸 생각한 공식이에요 (외우지 않아도 돼요)
function distance(lat1, lng1, lat2, lng2) {
    const R = 6371000; // 지구 반지름 (m)
    const rad = (x) => (x * Math.PI) / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
        + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// 지금 위치 묻기. Promise라서 await로 기다릴 수 있어요
// 성공하면 { lat, lng }, 실패하면 { error: 버튼에 보여 줄 안내 문구 }를 돌려줘요
// timeout을 꼭 넣어요. 없으면 위치를 못 잡을 때 "위치 확인 중..."에서 영원히 멈춰요
function getPosition() {
    return new Promise((resolve) => {
        // http 주소(https가 아닌 곳)나 아주 오래된 브라우저에는 위치 기능이 없어요
        if (!navigator.geolocation) {
            resolve({ error: "위치를 쓸 수 없어" });
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            // err.code: 1 = 권한을 막음, 2 = 위치를 못 잡음, 3 = 시간 초과
            (err) => resolve({
                error: err.code === 1 ? "위치 권한을 켜 줘"
                    : err.code === 3 ? "시간 초과, 다시 눌러 줘"
                    : "위치를 못 찾았어",
            }),
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
        );
    });
}

// "동작 줄이기"를 켠 사람에게는 폭죽을 보여 주지 않아요
const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// 지역 화면. { } 안의 값들은 App이 넘겨주는 props예요 (C 함수의 매개변수처럼)
// region: 보여줄 지역, stamped: 도장이 있는지, completed: 스페셜 플레이스를 찾았는지
// onStamp: 도장 찍혔다고 App에 알리는 함수, onSpecial: 스페셜을 찾았다고 알리는 함수
// onBack: 지도로 돌아가는 함수
function RegionScreen({ region, stamped, completed, onStamp, onSpecial, onBack }) {
    // 도장 버튼에 잠깐 뜨는 안내 문구 ("위치 확인 중..." 등). 비어 있으면 원래 글자가 보여요
    const [message, setMessage] = useState("");

    // 스페셜 사진 창을 띄웠는지, 그 창의 "찾았다!" 버튼에 뜨는 안내 문구
    const [showSpecial, setShowSpecial] = useState(false);
    const [specialMsg, setSpecialMsg] = useState("");

    // 아래 "스페셜 플레이스" 버튼에 잠깐 뜨는 안내 ("도장부터 찍어 줘!" 등)
    const [specialHint, setSpecialHint] = useState("");

    // 정밀 경계를 연달아 못 받은 횟수. 두 번째부터는 새로고침을 권해요 (브라우저가 실패를 기억할 수 있어서)
    const preciseFails = useRef(0);

    // 위치를 묻는 중인지. 묻는 중에 또 눌러도 한 번만 물어요
    const busy = useRef(false);

    // 스페셜 창의 어두운 배경. 폭죽 캔버스를 여기에 넣어요
    const overlayRef = useRef(null);

    // 안내 문구를 잠깐 보여 주고 지워요. 지우기 전에 새 문구가 오면 예전 타이머는 취소해요
    // (그래서 같은 안내가 다시 나와도 "눌렀더니 반응이 있네"가 보여요)
    const timers = useRef({});
    function flash(setter, key, text, ms = 3000) {
        clearTimeout(timers.current[key]);
        setter(text);
        timers.current[key] = setTimeout(() => setter(""), ms);
    }

    // 도장 찍기: 지금 위치가 지역 범위 안이면 App에 알려서 저장하게 해요
    async function stamp() {
        if (stamped) {
            flash(setMessage, "stamp", "이미 찍었어!", 1500);
            return;
        }
        if (busy.current) return;

        // 시험 모드(localhost)에서는 위치를 묻지 않고 바로 찍혀요
        if (TEST_MODE) {
            onStamp();
            return;
        }

        busy.current = true;
        clearTimeout(timers.current.stamp);
        setMessage("위치 확인 중...");
        const pos = await getPosition();
        if (pos.error) {
            busy.current = false;
            flash(setMessage, "stamp", pos.error);
            return;
        }

        // 경계 확인이 끝날 때까지 기다려요 (await는 "끝날 때까지 기다리기")
        // 인터넷이 약해 경계 파일을 못 받으면 이유를 잠깐 보여줘요. 버튼을 다시 누르면 다시 시도해요
        let result;
        try {
            result = await isInside(region, pos.lat, pos.lng);
            preciseFails.current = 0;
        } catch {
            const why = await explainError();
            preciseFails.current += 1;
            busy.current = false;
            flash(setMessage, "stamp",
                why.canReload ? "새 버전이 나왔어. 새로고침해 줘"
                : preciseFails.current >= 2 ? "계속 안 되면 새로고침해 줘"
                : "불러오지 못했어. 다시 눌러 줘"
            );
            return;
        }
        busy.current = false;

        if (result.ok) {
            onStamp();
            setMessage("");
        } else {
            // 다른 지역 안이면 지금 어디인지 알려줘요 (예: 남이섬에서 가평을 누르면 "지금 위치: 춘천시")
            flash(setMessage, "stamp", result.where ? `지금 위치: ${result.where}` : "아직 도착 전이야!");
        }
    }

    // 아래 "스페셜 플레이스" 버튼: 열 수 없을 때도 왜 안 열리는지 알려줘요
    function openSpecial() {
        if (!region.special) flash(setSpecialHint, "hint", "아직 준비 중이야", 2000);
        else if (!stamped) flash(setSpecialHint, "hint", "도장부터 찍어 줘!", 2000);
        else setShowSpecial(true);
    }

    // 스페셜을 새로 완성한 순간: 저장하고 폭죽을 터뜨려요
    function complete() {
        onSpecial();
        setSpecialMsg("");
        if (reduceMotion()) return;
        // 폭죽 코드는 이때 처음 받아요 (첫 화면 용량이 늘지 않게). 못 받아도 완성은 이미 저장됐어요
        import("./confetti.js")
            .then((m) => overlayRef.current && m.launchConfetti(overlayRef.current))
            .catch(() => {});
    }

    // 찾았다!: 지금 위치가 스페셜 플레이스에서 인증 반지름(기본 200m) 안이면 완성. 아니면 남은 거리를 힌트로 보여줘요
    async function found() {
        if (completed) {
            flash(setSpecialMsg, "special", "이미 찾았어!", 1500);
            return;
        }
        if (busy.current) return;

        // 시험 모드(localhost)에서는 위치를 묻지 않고 바로 완성돼요
        if (TEST_MODE) {
            complete();
            return;
        }

        busy.current = true;
        clearTimeout(timers.current.special);
        setSpecialMsg("위치 확인 중...");
        const pos = await getPosition();
        busy.current = false;
        if (pos.error) {
            flash(setSpecialMsg, "special", pos.error);
            return;
        }
        const d = distance(pos.lat, pos.lng, region.special.lat, region.special.lng);
        // 인증 반지름: 장소에 radius가 있으면 그 값, 없으면 200m (??는 "값이 없으면 뒤의 것")
        const limit = region.special.radius ?? 200;
        if (d <= limit) complete();
        else flash(setSpecialMsg, "special", `아직 ${Math.round(d)}m 남았어!`);
    }

    return (
        <>
            {/* 맨 위 풍경 사진 + 지도로 돌아가는 버튼 + 지역 이름 */}
            <div id="hero" style={{ backgroundImage: `url(${region.photo})` }}>
                <button id="back" onClick={onBack}>← 지도</button>
                <h1>{region.name}</h1>
            </div>

            {/* 소개 글 (<br> 줄바꿈이 들어 있어서 HTML로 넣어요) */}
            <p id="intro" dangerouslySetInnerHTML={{ __html: region.intro }} />

            {/* 추천 장소 목록: 장소 수만큼 한 칸씩 */}
            <ol id="places">
                {region.places.map((place) => (
                    <li className="place" key={place.name}>
                        <div className="thumb" style={{ backgroundImage: `url(${place.photo})` }}></div>
                        <div>
                            <strong>{place.name}</strong>
                            {place.text.map((line) => (
                                <p key={line}>{line}</p>
                            ))}
                        </div>
                    </li>
                ))}
            </ol>

            {/* 아래 버튼: 안내 문구가 있으면 그걸, 비어 있으면 원래 글자를 보여줘요 */}
            <div id="bottom">
                <button onClick={stamp}>
                    {message || (stamped ? "도장!" : "도장 찍기")}
                </button>
                {/* 도장이 있고 스페셜이 정해진 지역만 열려요. 못 열 때는 흐리게 보이고, 누르면 이유가 떠요 */}
                <button className={!stamped || !region.special ? "off" : ""} onClick={openSpecial}>
                    {specialHint || (completed ? "완성!" : region.special ? "스페셜 플레이스" : "준비 중")}
                </button>
            </div>

            {/* 스페셜 사진 창: showSpecial이 참일 때만 그려요 */}
            {/* 바깥(어두운 부분)을 누르면 닫히고, 카드 안은 stopPropagation()으로 막아서 안 닫혀요 */}
            {showSpecial && (
                <div id="special-overlay" ref={overlayRef} onClick={() => setShowSpecial(false)}>
                    <div id="special-card" onClick={(e) => e.stopPropagation()}>
                        <div id="special-photo" style={{ backgroundImage: `url(${region.special.photo})` }} />
                        {/* 사진 출처: credit이 적혀 있을 때만 보여줘요 */}
                        {region.special.credit && <p className="credit">{region.special.credit}</p>}
                        {/* 가기 전에 알아 둘 안내 (예: 겨울 휴장). note가 있을 때만 보여줘요 */}
                        {region.special.note && <p className="note">{region.special.note}</p>}
                        {/* 찾기 전: "찾아가 봐!"만 (이름은 비밀). 찾은 뒤: 장소 이름과 이야기 */}
                        {completed ? (
                            <div id="special-story">
                                <h2>빠바밤~~ 찾았다!! 여기는 {region.special.name}!</h2>
                                {region.special.story.map((line) => (
                                    <p key={line}>{line}</p>
                                ))}
                            </div>
                        ) : (
                            <p>이 사진 속 장소를 찾아가 봐!</p>
                        )}
                        <button onClick={found}>{specialMsg || (completed ? "완성!" : "찾았다!")}</button>
                    </div>
                </div>
            )}
        </>
    );
}

export default RegionScreen;
