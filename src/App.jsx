import { useState } from "react";
import { regions } from "./regions.js"; // 지역 데이터 (서울, 인천)

// true로 바꾸면 위치와 상관없이 도장이 찍혀요 (다른 기능 시험용)
const TEST_MODE = false;

// (lat, lng)가 지역 네모 범위(box) 안에 있는지. 화면과 상관없는 도구라서 App 밖에 둬요
function inBox(lat, lng, box) {
    return lat >= box.minLat && lat <= box.maxLat
        && lng >= box.minLng && lng <= box.maxLng;
}

function App() {
    // 지금 보고 있는 지역. 처음엔 regions[0] (서울)
    // setCurrent(다른 지역)을 부르면 React가 화면을 알아서 다시 그려요
    const [current, setCurrent] = useState(regions[0]);

    // 도장 기록 묶음: { seoul: "찍은 시각", ... }
    // 처음 열 때 한 번만 localStorage에서 꺼내 와요
    const [stamps, setStamps] = useState(() =>
        JSON.parse(localStorage.getItem("stamps") || "{}")
    );

    // 도장 버튼에 잠깐 뜨는 안내 문구 ("위치 확인 중..." 등). 비어 있으면 원래 글자가 보여요
    const [message, setMessage] = useState("");

    // 지금 지역에 도장이 찍혀 있는지
    const stamped = Boolean(stamps[current.id]);

    // 진행률: 도장이 있는 지역만 골라(filter) 세고, 전체로 나눠 퍼센트를 만들어요
    // stamps가 바뀌면 React가 다시 그리면서 이 값도 저절로 다시 계산돼요
    const visited = regions.filter((r) => stamps[r.id]).length;
    const percent = Math.round((visited / regions.length) * 100);

    // 도장 찍기: 지금 위치가 지역 범위 안이면 시각을 넣은 새 묶음을 만들어 저장해요
    function stamp() {
        if (stamped) return;
        setMessage("위치 확인 중...");

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                // pos.coords.latitude, pos.coords.longitude를 한 번에 꺼내요
                const { latitude, longitude } = pos.coords;

                if (TEST_MODE || inBox(latitude, longitude, current.box)) {
                    const next = { ...stamps, [current.id]: new Date().toISOString() };
                    setStamps(next);
                    localStorage.setItem("stamps", JSON.stringify(next));
                    setMessage("");
                } else {
                    setMessage("아직 도착 전이야!");
                    setTimeout(() => setMessage(""), 2000);
                }
            },
            () => {
                setMessage("위치를 못 찾았어");
                setTimeout(() => setMessage(""), 2000);
            }
        );
    }

    return (
        <>
            {/* 맨 위 진행률 바: 초록색이 percent만큼 차올라요 */}
            <div id="top">
                <span id="progress-label">{percent}%</span>
                <div id="bar">
                    <div id="bar-fill" style={{ width: `${percent}%` }} />
                </div>
            </div>

            {/* 지역 바꾸는 버튼: 지역 수만큼 버튼을 만들어요 */}
            <div id="switch">
                {regions.map((region) => (
                    <button key={region.id} onClick={() => setCurrent(region)}>
                        {region.name}
                    </button>
                ))}
            </div>

            {/* 맨 위 풍경 사진 + 지역 이름 */}
            <div id="hero" style={{ backgroundImage: `url(${current.photo})` }}>
                <h1>{current.name}</h1>
            </div>

            {/* 소개 글 (<br> 줄바꿈이 들어 있어서 HTML로 넣어요) */}
            <p id="intro" dangerouslySetInnerHTML={{ __html: current.intro }} />

            {/* 추천 장소 목록: 장소 수만큼 한 칸씩 */}
            <ol id="places">
                {current.places.map((place) => (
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

            {/* 아래 버튼: stamped 값에 따라 글자와 잠금이 저절로 바뀌어요 */}
            <div id="bottom">
                {/* 안내 문구가 있으면 그걸, 비어 있으면 원래 글자를 보여줘요 */}
                <button onClick={stamp}>
                    {message || (stamped ? "도장!" : "도장 찍기")}
                </button>
                <button disabled={!stamped}>스페셜 플레이스</button>
            </div>
        </>
    );
}

export default App;
