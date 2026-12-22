// 도형("x,y x,y ...")의 가운데 점. 점들의 x, y 평균을 구해요
// 전국 지도와 권역 지도가 같이 쓰도록 따로 빼 뒀어요
export function center(shape) {
    const pts = shape.split(" ").map((p) => p.split(",").map(Number)); // [[120,40], [210,30], ...]
    const x = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return { x, y };
}
