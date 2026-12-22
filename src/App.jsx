import { useState } from "react";
import { regions } from "./regions.js"; // 지역 데이터 (서울, 인천)

function App() {
    // 지금 보고 있는 지역. 처음엔 regions[0] (서울)
    // setCurrent(다른 지역)을 부르면 React가 화면을 알아서 다시 그려요
    const [current, setCurrent] = useState(regions[0]);

    return (
        <>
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
        </>
    );
}

export default App;
