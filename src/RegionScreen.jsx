import { useState } from "react";
import { geoContains } from "d3-geo";
import capital from "./data/capital.json"; // 수도권 33개 지역의 진짜 경계

// 시험 모드: 내 컴퓨터(localhost:5173)에서 열면 true라서 어디서든 도장이 찍혀요
// 인터넷 주소(workers.dev)에서 열면 false라서 진짜 위치를 확인해요. 손으로 켜고 끌 필요 없어요
const TEST_MODE = window.location.hostname === "localhost";

// (lat, lng)가 지역 네모 범위(box) 안에 있는지. 화면과 상관없는 도구라서 컴포넌트 밖에 둬요
function inBox(lat, lng, box) {
    return lat >= box.minLat && lat <= box.maxLat
        && lng >= box.minLng && lng <= box.maxLng;
}

// (lat, lng)가 지역의 진짜 경계 안에 있는지
// 경계 데이터가 없는 지역은 예전처럼 네모(box)로 확인해요 (다른 권역을 만들기 전까지 쓰는 안전장치)
function isInside(region, lat, lng) {
    const feature = capital.features.find((f) => f.properties.id === region.id);
    // 주의: 지도 데이터는 [경도, 위도] 순서예요. 바꿔 쓰면 엉뚱한 바다를 가리켜요
    if (feature) return geoContains(feature, [lng, lat]);
    return inBox(lat, lng, region.box);
}

// 지역 화면. { } 안의 값들은 App이 넘겨주는 props예요 (C 함수의 매개변수처럼)
// region: 보여줄 지역, stamped: 도장이 있는지
// onStamp: 도장 찍혔다고 App에 알리는 함수, onBack: 지도로 돌아가는 함수
function RegionScreen({ region, stamped, onStamp, onBack }) {
    // 도장 버튼에 잠깐 뜨는 안내 문구 ("위치 확인 중..." 등). 비어 있으면 원래 글자가 보여요
    const [message, setMessage] = useState("");

    // 도장 찍기: 지금 위치가 지역 범위 안이면 App에 알려서 저장하게 해요
    function stamp() {
        if (stamped) return;
        setMessage("위치 확인 중...");

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                // pos.coords.latitude, pos.coords.longitude를 한 번에 꺼내요
                const { latitude, longitude } = pos.coords;

                if (TEST_MODE || isInside(region, latitude, longitude)) {
                    onStamp();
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
                <button disabled={!stamped}>스페셜 플레이스</button>
            </div>
        </>
    );
}

export default RegionScreen;
