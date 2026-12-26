// 저장된 시각(ISO 글자, 예: "2026-12-26T05:39:13.565Z")을 "2026.12.26"처럼 바꿔요
// 휴대폰의 시간대(한국)에 맞춰 날짜를 정해요
export function formatDate(iso) {
    const d = new Date(iso);
    const two = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`;
}
