import { useEffect, useState } from "react";
import { notices, noticeKey } from "./notices.js";
import { CONTACT_URL, PRIVACY_URL } from "./settings.js";
import { provinces } from "./provinces.js";
import { hasProvince, loadProvince, explainError } from "./loadProvince.js";

// 더보기 화면. page가 비어 있으면 메뉴 목록, "notices"면 공지사항, "credits"면 사진·지도 출처
// unread: 안 읽은 공지가 있는지, onPage: 안쪽 화면을 여는 함수, onBack: 메뉴 목록으로 돌아가는 함수
function More({ page, unread, onPage, onBack }) {
    if (page === "notices") return <Notices onBack={onBack} />;
    if (page === "credits") return <Credits onBack={onBack} />;

    return (
        <div className="page">
            <h1>더보기</h1>
            <ul id="more-menu">
                <li>
                    <button onClick={() => onPage("notices")}>
                        공지사항 {unread && <span className="dot" aria-label="새 공지" />}
                    </button>
                </li>
                <li><LinkRow label="문의하기" url={CONTACT_URL} /></li>
                <li><button onClick={() => onPage("credits")}>사진·지도 출처</button></li>
                <li><LinkRow label="개인정보처리방침" url={PRIVACY_URL} /></li>
            </ul>
        </div>
    );
}

// 바깥 주소로 가는 칸: 주소가 있으면 새 창으로 열고, 없으면 "준비 중"
function LinkRow({ label, url }) {
    if (!url) return <span className="row off">{label}<span className="soon">준비 중</span></span>;
    return <a className="row" href={url} target="_blank" rel="noopener noreferrer">{label}</a>;
}

// 공지사항: 날짜가 최근인 것부터. 이 화면을 열면 모두 읽은 것으로 쳐요 (App.jsx가 기록해요)
function Notices({ onBack }) {
    // 날짜가 같으면 notices.js에서 나중에 적은 것이 위로 와요
    const list = notices.map((n, i) => ({ ...n, i })).sort((a, b) => b.date.localeCompare(a.date) || b.i - a.i);
    return (
        <div className="page">
            <button className="page-back" onClick={onBack}>← 더보기</button>
            <h1>공지사항</h1>
            {list.length === 0 ? (
                <p className="empty-page">아직 공지가 없어요.</p>
            ) : (
                list.map((n) => (
                    <article className="notice" key={noticeKey(n)}>
                        <h2>{n.title}</h2>
                        <p className="date">{n.date.replaceAll("-", ".")}</p>
                        {n.body.map((line) => <p key={line}>{line}</p>)}
                    </article>
                ))
            )}
        </div>
    );
}

// 사진·지도 출처: 지역마다 쓴 사진의 출처를 모아 보여줘요
// 사진 출처는 권역 글 파일(regions/<권역>.js)에 있어서, 이 화면을 열 때 모든 권역을 받아요
function Credits({ onBack }) {
    const [groups, setGroups] = useState(null); // [{ name: 권역 이름, rows: [{ name, credits }] }]
    const [error, setError] = useState("");
    const [tries, setTries] = useState(0);

    useEffect(() => {
        let alive = true; // 다 받기 전에 화면을 나가면 결과를 버려요
        const ready = provinces.filter((p) => hasProvince(p.id));
        Promise.all(ready.map((p) => loadProvince(p.id)))
            .then((all) => {
                if (!alive) return;
                setGroups(all.map((data, i) => ({
                    name: ready[i].name,
                    rows: data.regions.map((r) => ({ name: r.name, credits: regionCredits(r) })),
                })));
            })
            .catch(async () => {
                const why = await explainError();
                if (alive) setError(why.reason);
            });
        return () => { alive = false; };
    }, [tries]);

    return (
        <div className="page">
            <button className="page-back" onClick={onBack}>← 더보기</button>
            <h1>사진·지도 출처</h1>
            <h2>지도</h2>
            <p>지역 경계: 통계청 SGIS 경계(2018년 기준). GitHub의 southkorea-maps에서 받아 앱에 맞게 줄였어요.</p>
            <h2>사진</h2>
            <p>지역마다 쓴 사진의 출처예요.</p>
            {error ? (
                <p className="empty-page">
                    {error} <button onClick={() => { setError(""); setTries(tries + 1); }}>다시 시도</button>
                </p>
            ) : !groups ? (
                <p className="empty-page">불러오는 중...</p>
            ) : (
                groups.map((g) => (
                    <section key={g.name} className="credits">
                        <h3>{g.name}</h3>
                        <ul>
                            {g.rows.map((r) => (
                                <li key={r.name}><strong>{r.name}</strong> {r.credits.join(", ")}</li>
                            ))}
                        </ul>
                    </section>
                ))
            )}
        </div>
    );
}

// 한 지역에서 쓴 사진 출처를 겹치지 않게 모아요 (풍경, 장소, 스페셜). 비어 있는 출처는 빼요
function regionCredits(r) {
    const all = [r.credit, ...r.places.map((p) => p.credit), r.special?.credit];
    return [...new Set(all.filter(Boolean))];
}

export default More;
