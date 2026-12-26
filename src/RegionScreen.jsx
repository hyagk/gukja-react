import { useRef, useState } from "react";
// 위치 묻기, 거리 재기, 시험 모드는 locate.js에 있어요 (가운데 도장 버튼도 같이 써요)
import { TEST_MODE, getPosition, distance } from "./locate.js";
import { formatDate } from "./format.js";

// "동작 줄이기"를 켠 사람에게는 폭죽을 보여 주지 않아요
const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// 지역 화면. { } 안의 값들은 App이 넘겨주는 props예요 (C 함수의 매개변수처럼)
// region: 보여줄 지역, stampedAt: 도장을 찍은 시각 (안 찍었으면 undefined), completed: 스페셜 플레이스를 찾았는지
// onSpecial: 스페셜을 찾았다고 알리는 함수, onBack: 지도로 돌아가는 함수
// 도장은 이 화면이 아니라 아래 메뉴 가운데 "도장" 버튼으로 찍어요 (App.jsx의 stampHere)
function RegionScreen({ region, stampedAt, completed, onSpecial, onBack }) {
    const stamped = Boolean(stampedAt);

    // 스페셜 사진 창을 띄웠는지, 그 창의 "찾았다!" 버튼에 뜨는 안내 문구
    const [showSpecial, setShowSpecial] = useState(false);
    const [specialMsg, setSpecialMsg] = useState("");

    // 소개 글 밑 "스페셜 플레이스" 버튼에 잠깐 뜨는 안내 ("도장부터 찍어 줘!" 등)
    const [specialHint, setSpecialHint] = useState("");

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

    // "스페셜 플레이스" 버튼: 열 수 없을 때도 왜 안 열리는지 알려줘요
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

            {/* 도장 상태와 스페셜 버튼: 스크롤하지 않아도 보이게 소개 글 바로 밑에 둬요 */}
            <div id="region-actions">
                <p id="stamp-status">
                    {stamped ? `도장 쾅! ${formatDate(stampedAt)}` : "여기 오면 아래 가운데 도장 버튼을 눌러 줘"}
                </p>
                {/* 도장이 있고 스페셜이 정해진 지역만 열려요. 못 열 때는 흐리게 보이고, 누르면 이유가 떠요 */}
                <button id="special-open" className={!stamped || !region.special ? "off" : ""} onClick={openSpecial}>
                    {specialHint || (completed ? "스페셜 완성!" : region.special ? "스페셜 플레이스" : "스페셜 준비 중")}
                </button>
            </div>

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
