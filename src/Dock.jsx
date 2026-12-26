// 화면 맨 아래에 붙어 있는 메뉴 5칸 (지도, 행사, 도장, 여권, 더보기)
// tab: 지금 고른 메뉴, onTab: 메뉴를 바꾸는 함수, onStamp: 가운데 도장 버튼을 눌렀을 때
// busy: 도장 위치를 확인하는 중인지, unread: 더보기에 빨간 점을 띄울지
//
// 배너 광고를 넣을 때: 아래 #banner-slot 자리에 광고를 넣고, index.css의 --banner-h를 광고 높이로 바꾸면
// 화면 내용과 안내 문구가 그만큼 알아서 위로 올라가요
function Dock({ tab, onTab, onStamp, busy, unread }) {
    const item = (id, label, icon) => (
        <button className={tab === id ? "tab on" : "tab"} onClick={() => onTab(id)} aria-current={tab === id ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
            <span>{label}</span>
            {id === "more" && unread && <span className="dot" aria-label="새 공지" />}
        </button>
    );
    return (
        <div id="dock">
            {/* 배너 광고 자리 (지금은 비어 있어요) */}
            <div id="banner-slot" />
            <nav id="tabbar">
                {item("map", "지도", <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" />)}
                {item("events", "행사", <path d="M5 6h14v14H5zM5 10h14M9 3v5m6-5v5" />)}
                {/* 가운데 도장: 조금 크고 둥근 버튼. 누르면 지금 위치의 지역에 도장을 찍어요 */}
                <button id="stamp-button" className={busy ? "busy" : ""} onClick={onStamp} aria-label="도장 찍기">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9.5 3h5v6l2 3H7.5l2-3V3ZM5 13h14v3H5zM4 19h16" />
                    </svg>
                    <span>{busy ? "확인 중" : "도장"}</span>
                </button>
                {item("passport", "여권", <path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6V3Zm6 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm-3 9h6" />)}
                {item("more", "더보기", <g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></g>)}
            </nav>
        </div>
    );
}

export default Dock;
