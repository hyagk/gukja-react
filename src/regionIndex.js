// ===== 가벼운 지역 목록 =====
// 첫 화면(전국 지도)의 진행률과 "몇 / 몇"을 세는 데만 써요. id와 권역만 적어서 아주 가벼워요.
// 글·사진·좌표 같은 무거운 내용은 regions/<권역>.js에 있고, 그 권역을 열 때 불러와요.
// 새 지역을 넣을 때는 regions/<권역>.js와 여기 둘 다 적어야 해요.
// (내 컴퓨터에서 권역을 열면 둘이 다를 때 개발자 도구 콘솔에 경고가 떠요)
// id는 localStorage의 도장 기록 이름이라 절대 바꾸면 안 돼요.
export const regionIndex = [
    { id: "seoul", province: "capital" },
    { id: "incheon", province: "capital" },
    { id: "suwon", province: "capital" },
    { id: "gapyeong", province: "capital" },
    { id: "paju", province: "capital" },
    { id: "goyang", province: "capital" },
    { id: "yongin", province: "capital" },
    { id: "yangpyeong", province: "capital" },
    { id: "hwaseong", province: "capital" },
    { id: "namyangju", province: "capital" },
    { id: "pocheon", province: "capital" },
    { id: "yeoju", province: "capital" },
    { id: "anseong", province: "capital" },
    { id: "seongnam", province: "capital" },
    { id: "gwangju-gyeonggi", province: "capital" },
    { id: "icheon", province: "capital" },
    { id: "yeoncheon", province: "capital" },
    { id: "yangju", province: "capital" },
    { id: "dongducheon", province: "capital" },
    { id: "uijeongbu", province: "capital" },
    { id: "gimpo", province: "capital" },
    { id: "anyang", province: "capital" },
    { id: "bucheon", province: "capital" },
    { id: "gwangmyeong", province: "capital" },
    { id: "gwacheon", province: "capital" },
    { id: "guri", province: "capital" },
    { id: "pyeongtaek", province: "capital" },
    { id: "ansan", province: "capital" },
    { id: "osan", province: "capital" },
    { id: "siheung", province: "capital" },
    { id: "gunpo", province: "capital" },
    { id: "uiwang", province: "capital" },
    { id: "hanam", province: "capital" },
];
