import { useEffect, useRef, useState } from "react";
import { regionIndex } from "./regionIndex.js"; // 가벼운 지역 목록 (id, 권역, 이름). 진행률과 여권에 써요
import { provinces } from "./provinces.js"; // 권역 데이터 (수도권, 강원, ...)
import CountryMap from "./CountryMap.jsx"; // 전국 지도
import ProvinceMap from "./ProvinceMap.jsx"; // 권역 지도
import RegionScreen from "./RegionScreen.jsx"; // 지역 화면
import Passport from "./Passport.jsx"; // 여권 (찍은 도장 목록)
import More from "./More.jsx"; // 더보기 (공지사항, 출처 등)
import Dock from "./Dock.jsx"; // 맨 아래 메뉴 5칸
import { loadProvince, explainError } from "./loadProvince.js"; // 권역의 글과 지도를 그때그때 불러오기
import { TEST_MODE, getPosition, findRegion } from "./locate.js"; // 지금 위치가 어느 지역인지
import { notices, noticeKey } from "./notices.js"; // 공지사항

// 전국 지역 수: 여섯 권역의 total을 더해요 (161곳). reduce는 "하나씩 더해 가기"예요
const NATIONAL_TOTAL = provinces.reduce((sum, p) => sum + p.total, 0);

// 내 컴퓨터에서만: 161이 맞는지 확인해요. 권역 total을 잘못 고치면 콘솔에 경고가 떠요
if (import.meta.env.DEV && NATIONAL_TOTAL !== 161) console.warn("전국 지역 수가 161이 아니에요:", NATIONAL_TOTAL);

// 진행률 글자: 0곳이면 "0%", 다 가면 "100%", 그 사이는 "0.6%"처럼 소수점 한 자리
// toFixed(1)은 숫자를 소수점 한 자리 글자로 바꿔 줘요 (반올림)
function percentText(visited, total) {
    if (visited === 0) return "0%";
    if (visited === total) return "100%";
    return ((visited / total) * 100).toFixed(1) + "%";
}

// 처음 화면: 지도 메뉴의 전국 지도
// tab: 아래 메뉴 (map 지도, events 행사, passport 여권, more 더보기)
// province, region: 지도 메뉴에서 열어 둔 권역 id와 지역 id (없으면 null)
// page: 더보기 안쪽 화면 (notices 공지사항, credits 출처, 없으면 null)
const HOME = { tab: "map", province: null, region: null, page: null };
const sameNav = (a, b) =>
    Boolean(a && b) && a.tab === b.tab && a.province === b.province && a.region === b.region && a.page === b.page;

// 전체 관리: 도장 기록, 진행률, 지금 어느 화면인지
function App() {
    // ----- 지금 보는 화면 (nav) -----
    // 화면을 바꿀 때마다 브라우저 기록(history)에 한 칸씩 쌓아요. 그래서 휴대폰 뒤로 가기를 누르면
    // 앱이 꺼지지 않고 이전 화면으로 돌아가요. 새로고침해도 기록에 남은 화면이 그대로 열려요
    const [nav, setNav] = useState(() => window.history.state?.nav ?? HOME);
    // 기록 몇 번째 칸인지, 그리고 칸마다 어떤 화면이었는지 (화면 안의 "← 지도" 같은 버튼이 쓰려고 기억해요)
    const startIdx = window.history.state?.idx ?? 0;
    const idx = useRef(startIdx);
    const stack = useRef({ [startIdx]: nav });

    useEffect(() => {
        if (!window.history.state?.nav) window.history.replaceState({ nav: HOME, idx: 0 }, "");
        // 뒤로/앞으로 가기를 누르면 브라우저가 그 칸의 화면을 알려줘요
        function onPop(e) {
            idx.current = e.state?.idx ?? 0;
            const n = e.state?.nav ?? HOME;
            stack.current[idx.current] = n;
            setNav(n);
        }
        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
    }, []);

    // 새 화면으로 가기: 지금 화면에서 바꿀 것만 넘겨요. 예: go({ tab: "passport" })
    function go(change) {
        const next = { ...nav, ...change };
        if (sameNav(next, nav)) return;
        idx.current += 1;
        stack.current[idx.current] = next;
        window.history.pushState({ nav: next, idx: idx.current }, "");
        setNav(next);
        window.scrollTo(0, 0);
    }

    // 화면 안의 돌아가기 버튼 ("← 지도", "← 전국", "← 더보기")
    // 바로 앞 칸이 그 화면이면 뒤로 가기와 똑같이 하고, 아니면(예: 여권에서 지역을 열었을 때) 지금 칸을 바꿔요
    function up(change) {
        const next = { ...nav, ...change };
        if (idx.current > 0 && sameNav(stack.current[idx.current - 1], next)) {
            window.history.back();
            return;
        }
        stack.current[idx.current] = next;
        window.history.replaceState({ nav: next, idx: idx.current }, "");
        setNav(next);
    }

    // 아래 메뉴를 눌렀을 때. 지도 메뉴는 보던 권역·지역을 그대로 보여줘요
    // 더보기 안쪽 화면에서 더보기를 또 누르면 메뉴 목록으로 가요
    function pickTab(tab) {
        if (tab === nav.tab && tab === "more" && nav.page) go({ page: null });
        else go({ tab, page: null });
    }

    // 도장 기록 묶음: { seoul: "찍은 시각", ... }
    // 여러 화면이 같이 쓰니까 App에 둬요. 처음 열 때 한 번만 localStorage에서 꺼내 와요
    const [stamps, setStamps] = useState(() =>
        JSON.parse(localStorage.getItem("stamps") || "{}")
    );

    // 완성 기록 묶음 (스페셜 플레이스를 찾은 지역): 도장과 똑같은 방식이에요
    const [specials, setSpecials] = useState(() =>
        JSON.parse(localStorage.getItem("specials") || "{}")
    );

    // 읽은 공지 목록 (notices.js의 date + title). 안 읽은 공지가 있으면 더보기에 빨간 점
    const [readNotices, setReadNotices] = useState(() =>
        JSON.parse(localStorage.getItem("noticesRead") || "[]")
    );
    const unread = notices.some((n) => !readNotices.includes(noticeKey(n)));
    // 더보기 안쪽 화면 열기. 공지사항을 열면 지금 있는 공지를 모두 읽은 것으로 기록해요
    function openPage(page) {
        if (page === "notices" && unread) {
            const all = notices.map(noticeKey);
            localStorage.setItem("noticesRead", JSON.stringify(all));
            setReadNotices(all);
        }
        go({ page });
    }

    // 불러온 권역 묶음: { capital: { regions: 글 목록, map: 표시용 지도 } }
    // 한 번 받은 권역은 여기 넣어 두고, 다시 열 때는 바로 꺼내 써요
    const [loaded, setLoaded] = useState({});

    // 불러오기 상태: null(괜찮음) / { id, loading: true } / { id, reason, canReload } (실패)
    const [loadState, setLoadState] = useState(null);

    // 권역마다 연달아 실패한 횟수: { capital: 2 }
    // 사파리·파이어폭스는 import()가 한 번 실패하면 그 실패를 기억해서, 인터넷이 돌아와도
    // "다시 시도"가 계속 실패할 수 있어요. 그래서 두 번째 실패부터는 새로고침 버튼도 보여줘요
    // useRef: 화면을 다시 그리지 않고 값만 기억하는 상자예요
    const fails = useRef({});

    // 지금 열어 둔 권역과 지역 (nav에는 id만 있어서 진짜 데이터를 찾아요)
    const province = provinces.find((p) => p.id === nav.province) ?? null;
    const selected = (nav.region && loaded[nav.province]?.regions.find((r) => r.id === nav.region)) || null;

    // 진행률: 가벼운 목록(regionIndex)으로 간 곳을 세서, 권역 파일을 안 받아도 첫 화면에 바로 보여요
    // 기준은 글이 있는 곳 수가 아니라 전국 161곳이에요 (NATIONAL_TOTAL)
    // 글자는 소수점 한 자리라 한 곳만 가도 꼭 올라가요 (161곳에서 한 곳은 약 0.6%)
    // 막대는 반올림하지 않은 실제 비율만큼 차요
    const visited = regionIndex.filter((r) => stamps[r.id]).length;
    const ratio = (visited / NATIONAL_TOTAL) * 100;

    // 권역 불러오기. 받는 동안에는 ProvinceLoading이 "불러오는 중..."을 보여줘요 (loadState가 비어 있을 때)
    async function loadData(id) {
        const p = provinces.find((x) => x.id === id);
        try {
            const data = await loadProvince(id);
            checkIndex(id, data.regions);
            // 내 컴퓨터에서만: 지도에 그려진 지역 수가 provinces.js의 total과 같은지 확인해요
            if (import.meta.env.DEV && data.map.features.length !== p.total)
                console.warn(`${p.name} 지도는 ${data.map.features.length}곳인데 total은 ${p.total}이에요`);
            fails.current[id] = 0; // 성공하면 실패 횟수를 지워요
            setLoaded((prev) => ({ ...prev, [id]: data }));
            setLoadState(null);
        } catch {
            // 실패 이유(인터넷 끊김, 약함, 새 버전)를 알아내서 보여줘요
            const why = await explainError();
            const count = (fails.current[id] || 0) + 1;
            fails.current[id] = count;
            setLoadState({ id, ...why, repeated: count >= 2 });
        }
    }

    // 권역을 열면(지도에서 누르기, 여권에서 지역 누르기, 뒤로 가기) 아직 안 받은 권역을 받아요
    // (인터넷에서 파일을 받는 일이라 effect에서 해요. 받은 뒤에 화면을 바꾸는 건 괜찮아서 경고를 꺼 둬요)
    useEffect(() => {
        // oxlint-disable-next-line react/set-state-in-effect
        if (nav.province && !loaded[nav.province]) loadData(nav.province);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nav.province]);

    // 도장 저장: 그 지역에 시각을 넣은 새 묶음을 만들어 저장해요
    function saveStamp(id) {
        const next = { ...stamps, [id]: new Date().toISOString() };
        setStamps(next);
        localStorage.setItem("stamps", JSON.stringify(next));
    }

    // 완성 저장: saveStamp와 같고, specials에 저장해요
    function saveSpecial(id) {
        const next = { ...specials, [id]: new Date().toISOString() };
        setSpecials(next);
        localStorage.setItem("specials", JSON.stringify(next));
    }

    // ----- 가운데 도장 버튼 -----
    // 아래 메뉴 바로 위에 잠깐 뜨는 안내: { text, region: "보러 가기"로 열 지역 (없으면 null) }
    const [toast, setToast] = useState(null);
    const toastTimer = useRef(null);
    function showToast(text, region = null, ms = 3000) {
        clearTimeout(toastTimer.current);
        setToast({ text, region });
        if (ms) toastTimer.current = setTimeout(() => setToast(null), ms);
    }
    const [stampBusy, setStampBusy] = useState(false);
    // 정밀 경계를 연달아 못 받은 횟수. 두 번째부터는 새로고침을 권해요 (브라우저가 실패를 기억할 수 있어서)
    const preciseFails = useRef(0);

    // 도장 찍기: 지금 위치가 어느 지역인지 찾아서 그 지역에 찍어요
    async function stampHere() {
        if (stampBusy) return;
        // 시험 모드(localhost)에서 지역 화면을 열어 뒀으면 위치를 안 묻고 그 지역에 바로 찍어요
        if (TEST_MODE && nav.tab === "map" && selected) {
            giveStamp(regionIndex.find((r) => r.id === selected.id));
            return;
        }
        setStampBusy(true);
        showToast("위치 확인 중...", null, 0);
        const pos = await getPosition();
        if (pos.error) {
            setStampBusy(false);
            showToast(TEST_MODE ? "시험 모드: 지역 화면을 열고 눌러 줘" : pos.error);
            return;
        }
        // 경계 파일을 못 받으면(인터넷이 약함, 새 버전) 이유를 보여줘요. 다시 누르면 다시 시도해요
        let found;
        try {
            found = await findRegion(pos.lat, pos.lng);
            preciseFails.current = 0;
        } catch {
            const why = await explainError();
            preciseFails.current += 1;
            setStampBusy(false);
            showToast(
                why.canReload ? "새 버전이 나왔어. 새로고침해 줘"
                : preciseFails.current >= 2 ? "계속 안 되면 새로고침해 줘"
                : "불러오지 못했어. 다시 눌러 줘"
            );
            return;
        }
        setStampBusy(false);
        if (!found) {
            showToast("아직 도장을 찍을 수 없는 곳이야");
            return;
        }
        const r = regionIndex.find((x) => x.id === found.id);
        if (!r) {
            // 지도에는 있지만 아직 글이 없는 지역
            showToast(`여기는 ${found.name}! 아직 준비 중이야`);
            return;
        }
        giveStamp(r);
    }

    // r: regionIndex의 한 칸 { id, province, name }
    function giveStamp(r) {
        if (stamps[r.id]) {
            showToast(`이미 찍었어: ${r.name}`, r);
            return;
        }
        saveStamp(r.id);
        showToast(`${r.name} 도장 쾅!`, r, 4000);
    }

    // 지역 화면 열기 (여권, 도장 안내의 "보러 가기")
    function openRegion(r) {
        go({ tab: "map", province: r.province, region: r.id, page: null });
    }

    // 지금 열려 있는 화면이 그 지역이면 "보러 가기"를 숨겨요
    const showGo = toast?.region && !(nav.tab === "map" && nav.region === toast.region.id);

    return (
        <>
            {/* 맨 위 진행률 바: 모든 화면에 보여요 */}
            <div id="top">
                <span id="progress-label">전국 {percentText(visited, NATIONAL_TOTAL)}</span>
                <div id="bar">
                    <div id="bar-fill" style={{ width: `${ratio}%` }} />
                </div>
            </div>

            {nav.tab === "map" && (
                // selected가 있으면 지역 화면, 없고 province가 있으면 권역 지도, 둘 다 없으면 전국 지도
                selected ? (
                    <RegionScreen
                        key={selected.id}
                        region={selected}
                        stampedAt={stamps[selected.id]}
                        completed={Boolean(specials[selected.id])}
                        onSpecial={() => saveSpecial(selected.id)}
                        onBack={() => up({ region: null })}
                    />
                ) : province && !loaded[province.id] ? (
                    // 권역을 아직 못 받았으면: 불러오는 중이거나, 실패 이유와 버튼
                    <ProvinceLoading
                        province={province}
                        state={loadState && loadState.id === province.id ? loadState : { loading: true }}
                        onRetry={() => { setLoadState(null); loadData(province.id); }}
                        onBack={() => up({ province: null, region: null })}
                    />
                ) : province ? (
                    <ProvinceMap
                        key={province.id}
                        province={province}
                        map={loaded[province.id].map}
                        regions={loaded[province.id].regions}
                        stamps={stamps}
                        specials={specials}
                        onSelect={(r) => go({ region: r.id })}
                        onBack={() => up({ province: null, region: null })}
                    />
                ) : (
                    <CountryMap provinces={provinces} regions={regionIndex} stamps={stamps}
                        onSelect={(p) => go({ province: p.id, region: null })} />
                )
            )}

            {nav.tab === "events" && (
                <div className="page">
                    <h1>행사</h1>
                    <p className="empty-page">곧 열려요!</p>
                </div>
            )}

            {nav.tab === "passport" && <Passport stamps={stamps} specials={specials} onOpen={openRegion} />}

            {nav.tab === "more" && (
                <More page={nav.page} unread={unread} onPage={openPage} onBack={() => up({ page: null })} />
            )}

            {/* 도장 안내: 아래 메뉴 바로 위에 잠깐 떠요 */}
            {toast && (
                <div id="toast" role="status">
                    <span>{toast.text}</span>
                    {showGo && <button onClick={() => { openRegion(toast.region); setToast(null); }}>보러 가기</button>}
                </div>
            )}

            <Dock tab={nav.tab} onTab={pickTab} onStamp={stampHere} busy={stampBusy} unread={unread} />
        </>
    );
}

// 권역을 불러오는 동안, 또는 실패했을 때 보이는 화면
// state: { loading: true } 이거나 { reason: 실패 이유, canReload: 새 버전이 나왔는지, repeated: 두 번 넘게 실패했는지 }
function ProvinceLoading({ province, state, onRetry, onBack }) {
    return (
        <div id="map-screen">
            <button id="map-back" onClick={onBack}>← 전국</button>
            <h1>{province.name}</h1>
            <div id="load-box">
                {state.loading ? (
                    <p>불러오는 중...</p>
                ) : (
                    <>
                        <p>{state.reason}</p>
                        {/* 두 번째 실패부터는 브라우저가 실패를 기억했을 수 있어서 새로고침도 권해요 */}
                        {state.repeated && !state.canReload && (
                            <p className="hint">계속 안 되면 인터넷이 연결된 걸 확인하고 새로고침해 줘.</p>
                        )}
                        {/* 새 버전이 나왔으면 새로고침만, 아니면 다시 시도 (두 번째 실패부터는 새로고침도) */}
                        {!state.canReload && <button onClick={onRetry}>다시 시도</button>}
                        {(state.canReload || state.repeated) && (
                            <button onClick={() => window.location.reload()}>새로고침</button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

// 내 컴퓨터에서만: 불러온 권역의 지역 id와 가벼운 목록(regionIndex)이 같은지 확인해요
// 다르면 진행률이 틀리니까 콘솔에 경고를 띄워요. 인터넷 주소에서는 아무것도 안 해요
function checkIndex(provinceId, regions) {
    if (!import.meta.env.DEV) return;
    const a = regions.map((r) => r.id).sort().join(",");
    const b = regionIndex.filter((r) => r.province === provinceId).map((r) => r.id).sort().join(",");
    if (a !== b) console.warn(`regionIndex.js와 regions/${provinceId}.js의 지역 id가 달라요`, { a, b });
    // 여권에 나오는 이름도 같은지 확인해요
    for (const r of regions) {
        const i = regionIndex.find((x) => x.id === r.id);
        if (i && i.name !== r.name) console.warn(`regionIndex.js의 ${r.id} 이름이 달라요: ${i.name} / ${r.name}`);
    }
}

export default App;
