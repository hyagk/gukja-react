// 지도 화면. 지금은 지역 이름 버튼 목록이고, 다음 단계에서 진짜 지도 모양으로 바꿔요
// regions: 지역 목록, stamps: 도장 기록, onSelect: 지역을 골랐다고 App에 알리는 함수
function MapScreen({ regions, stamps, onSelect }) {
    return (
        <div id="map-screen">
            <h1>국자</h1>
            {regions.map((r) => (
                // 도장 찍은 지역은 visited가 붙어서 초록색이 돼요
                <button
                    key={r.id}
                    className={stamps[r.id] ? "region visited" : "region"}
                    onClick={() => onSelect(r)}
                >
                    {r.name}
                </button>
            ))}
        </div>
    );
}

export default MapScreen;
