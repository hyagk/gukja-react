// ===== 스페셜을 찾았을 때 터지는 폭죽 =====
// 첫 화면에는 안 실려요. RegionScreen이 스페셜을 새로 완성한 순간에만 import()로 불러와요.
// 라이브러리 없이 <canvas> 하나에 작은 종이 조각을 그려요. 2.5초 뒤 저절로 사라져요.
// 캔버스는 스페셜 창 맨 위에 덮이지만, 작은 조각이 드문드문 지나가기만 해서 사진과 글은 계속 읽혀요.
// pointer-events: none이라 터지는 동안에도 버튼을 누를 수 있어요 (CSS는 index.css의 #confetti).

const COLORS = ["#0F6E56", "#9FE1CB", "#FFC93C", "#FF6B6B", "#4D96FF", "#ffffff"];
const DURATION = 2500; // 터지는 시간 (ms)

// parent: 캔버스를 넣을 곳 (스페셜 창의 어두운 배경)
export function launchConfetti(parent) {
    const canvas = document.createElement("canvas");
    canvas.id = "confetti";
    parent.append(canvas);

    const ratio = Math.min(window.devicePixelRatio || 1, 2); // 휴대폰에서 너무 무겁지 않게 2배까지만
    const w = parent.clientWidth, h = parent.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);

    // 화면 왼쪽 아래와 오른쪽 아래에서 위로 쏘아 올려요. 조각 70개면 휴대폰에서도 가볍고 화면이 덮이지 않아요
    const pieces = Array.from({ length: 70 }, (_, i) => {
        const left = i % 2 === 0;
        const angle = (left ? -65 : -115) + (Math.random() - 0.5) * 30; // 도 단위, 위쪽으로
        const speed = (13 + Math.random() * 9) * Math.sqrt(h / 844); // 화면 높이에 맞춰 위쪽까지 올라가요
        return {
            x: left ? 0 : w,
            y: h,
            vx: Math.cos((angle * Math.PI) / 180) * speed,
            vy: Math.sin((angle * Math.PI) / 180) * speed,
            size: 6 + Math.random() * 6,
            spin: Math.random() * Math.PI,
            spinSpeed: (Math.random() - 0.5) * 0.3,
            color: COLORS[i % COLORS.length],
        };
    });

    const start = performance.now();
    let last = start;
    function frame(now) {
        const t = now - start;
        if (t > DURATION || !canvas.isConnected) { canvas.remove(); return; }
        // 1초에 60번 그리는 화면을 기준(step = 1)으로, 120번 그리는 휴대폰에서도 같은 빠르기로 움직여요
        const step = Math.min((now - last) / (1000 / 60), 3);
        last = now;
        ctx.clearRect(0, 0, w, h);
        ctx.globalAlpha = t > DURATION - 600 ? (DURATION - t) / 600 : 1; // 마지막 0.6초 동안 흐려져요
        for (const p of pieces) {
            p.vy += 0.3 * step;            // 중력
            p.vx *= 0.99 ** step;          // 공기 저항
            p.x += p.vx * step;
            p.y += p.vy * step;
            p.spin += p.spinSpeed * step;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.spin);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); // 납작한 종이 조각
            ctx.restore();
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}
