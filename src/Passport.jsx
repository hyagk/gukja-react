import { regionIndex } from "./regionIndex.js";
import { formatDate } from "./format.js";

// 여권 화면: 내가 찍은 도장을 최근 순서로 보여줘요
// stamps, specials: 도장·완성 기록 ({ 지역 id: "찍은 시각" }), onOpen: 지역을 누르면 그 지역 화면을 여는 함수
function Passport({ stamps, specials, onOpen }) {
    // 도장이 있는 지역만 골라서, 찍은 시각이 늦은 것부터 (ISO 시각 글자는 글자 순서가 곧 시간 순서예요)
    const list = regionIndex
        .filter((r) => stamps[r.id])
        .sort((a, b) => stamps[b.id].localeCompare(stamps[a.id]));

    return (
        <div className="page">
            <h1>여권 <span id="count">도장 {list.length}개</span></h1>
            {list.length === 0 ? (
                <p className="empty-page">첫 도장을 찍으러 가 볼까?</p>
            ) : (
                <ul id="passport">
                    {list.map((r) => (
                        <li key={r.id}>
                            <button onClick={() => onOpen(r)}>
                                <span className="name">{r.name}</span>
                                {/* 스페셜까지 찾은 곳은 별 표시 */}
                                {specials[r.id] && <span className="badge">★ 스페셜</span>}
                                <span className="date">{formatDate(stamps[r.id])}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default Passport;
