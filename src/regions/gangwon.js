// ===== 강원 지역 데이터 =====
// 강원 권역을 열 때 import()로 불러와요 (첫 화면에는 안 실려요). 불러오는 곳은 loadProvince.js예요.
// 지도는 data/gangwon.json에 18곳이 다 있어요. 아래에 글이 없는 지역은
// 연한 회색으로 그려지고 누르면 "준비 중"이 떠요.
// 원주는 스페셜을 아직 정하지 않아서 special이 없어요 ("준비 중"으로 나와요).
// 지역을 넣는 방법은 regions/capital.js와 같아요. id는 data/gangwon.json의 id와 같아야 해요:
//   chuncheon 춘천, wonju 원주, gangneung 강릉, donghae 동해, taebaek 태백, sokcho 속초,
//   samcheok 삼척, hongcheon 홍천, hoengseong 횡성, yeongwol 영월, pyeongchang 평창,
//   jeongseon 정선, cheorwon 철원, hwacheon 화천, yanggu 양구, inje 인제,
//   goseong-gangwon 고성 (경남 고성과 겹치지 않게), yangyang 양양
// 새 지역을 넣으면 regionIndex.js에도 id와 권역(gangwon)을 한 줄 적어 주세요.
export const regions = [
    {
        id: "chuncheon",
        province: "gangwon",
        name: "춘천시",
        photo: "images/chuncheon.jpg",
        credit: "ⓒ한국관광공사",
        intro: "닭갈비 냄새를 따라왔더니 춘천이네!<br>소설 '봄봄'과 '동백꽃'을 쓴 김유정이 나고 자란 고향이야.<br>막국수까지 먹을 배는 남겨 뒀지?",
        places: [
            {
                name: "김유정문학촌",
                photo: "images/chuncheon-kimyoujeong.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "소설가 김유정이 태어난 실레마을에 생가를 복원하고 전시관을 꾸민 곳입니다.",
                    "소설 '동백꽃'의 동백은 빨간 꽃이 아니라 노란 생강나무 꽃이라는 이야기도 만날 수 있으며, 월요일에는 문을 닫습니다.",
                ],
            },
            {
                name: "소양강스카이워크",
                photo: "images/chuncheon-skywalk.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "바닥이 투명한 유리로 된 다리로, 발아래 흐르는 물을 보며 걸을 수 있습니다.",
                    "입장료가 있고 화요일에 쉬며, 눈이 오거나 바람이 강한 날에는 문을 닫을 수 있습니다.",
                ],
            },
            {
                name: "명동거리",
                photo: "images/chuncheon-myeongdong.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "춘천의 중심 거리로, 닭갈비 식당이 모인 골목과 이어집니다.",
                    "가게를 구경하며 걷다가 출출해지면 닭갈비를 맛보기 좋습니다.",
                ],
            },
        ],
        special: {
            name: "신숭겸 장군 묘역",
            story: [
                "고려를 세운 왕건이 싸움터에서 포위되자, 신숭겸 장군이 왕의 옷을 입고 대신 싸우다 목숨을 잃었습니다.",
                "왕건이 금으로 머리를 만들어 장사 지내고, 도굴을 막으려고 봉분을 셋으로 만들었다는 이야기가 전해집니다.",
            ],
            photo: "images/chuncheon-special.jpg",
            credit: "ⓒ한국관광공사",
            lat: 37.9033,
            lng: 127.662,
            radius: 250,
            note: "묘역이니 조용히 둘러봐 주세요. 해가 떠 있을 때 가는 걸 추천해요.",
        },
    },
    {
        id: "wonju",
        province: "gangwon",
        name: "원주시",
        photo: "images/wonju.jpg",
        credit: "ⓒ한국관광공사",
        intro: "치악산이 든든하게 지키는 원주 입성!<br>조선 시대에는 강원도를 다스리던 관청이 바로 여기 있었어.<br>요즘은 다리가 후들거리는 출렁다리가 제일 인기야!",
        places: [
            {
                name: "소금산그랜드밸리",
                photo: "images/wonju-sogeumsan.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "절벽 사이를 잇는 출렁다리와 울렁다리, 벼랑에 붙은 길을 따라 걷는 곳입니다.",
                    "케이블카를 타고 오를 수도 있으며, 입장료가 있고 월요일에는 문을 닫습니다.",
                ],
            },
            {
                name: "강원감영",
                photo: "images/wonju-gamyeong.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "조선 시대 500년 동안 강원도를 다스리던 관청 자리입니다.",
                    "시내 한가운데에 있고 무료로 열려 있어, 옛 건물과 연못을 둘러보며 쉬어 가기 좋습니다.",
                ],
            },
            {
                name: "구룡사",
                photo: "images/wonju-guryongsa.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "아홉 마리 용이 살던 연못을 메우고 지었다는 전설이 있는 치악산의 절입니다.",
                    "나중에 거북바위 이야기가 더해져, 이름의 '구'를 아홉이 아니라 거북을 뜻하는 글자로 쓰게 되었습니다.",
                ],
            },
        ],
    },
    {
        id: "gangneung",
        province: "gangwon",
        name: "강릉시",
        photo: "images/gangneung.jpg",
        credit: "ⓒ한국관광공사",
        intro: "커피 한 모금에 바다 한 번, 강릉이야!<br>신사임당과 율곡 이이가 살던 동네이기도 해.<br>해 뜨는 바다를 볼 거면 알람은 다섯 개 맞춰 두자!",
        places: [
            {
                name: "경포대",
                photo: "images/gangneung-gyeongpodae.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "경포호를 내려다보는 언덕 위의 누각으로, 고려 때 처음 지어진 관동팔경의 하나입니다.",
                    "하늘과 바다, 호수, 술잔, 마주 앉은 사람의 눈동자에 달이 뜬다는 낭만적인 이야기가 전해집니다.",
                ],
            },
            {
                name: "안목해변 커피거리",
                photo: "images/gangneung-coffee.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "1980년대 바닷가에 늘어선 커피 자판기에서 시작된 거리입니다.",
                    "지금은 통유리 카페가 줄지어 있어, 동해를 바라보며 커피를 마실 수 있습니다.",
                ],
            },
            {
                name: "오죽헌",
                photo: "images/gangneung-ojukheon.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "신사임당과 아들 율곡 이이가 살았던 집으로, 우리나라의 보물입니다.",
                    "어머니와 아들이 함께 지폐의 주인공이 된, 이야깃거리가 많은 곳입니다.",
                ],
            },
        ],
        special: {
            name: "정동진 모래시계",
            story: [
                "2000년 새천년을 기념해 1999년에 만든 지름 약 8m의 거대한 시계로, 모래가 다 떨어지는 데 꼭 1년이 걸립니다.",
                "해마다 1월 1일 0시에 시계를 반 바퀴 돌려 새해를 시작하며, 둥근 모양은 바다에서 떠오르는 해를 뜻합니다.",
            ],
            photo: "images/gangneung-special.jpg",
            credit: "ⓒ한국관광공사",
            lat: 37.6871,
            lng: 129.038,
            radius: 200,
        },
    },
    {
        id: "sokcho",
        province: "gangwon",
        name: "속초시",
        photo: "images/sokcho.jpg",
        credit: "ⓒ한국관광공사",
        intro: "산이냐 바다냐, 고민 말고 둘 다 되는 속초야!<br>전쟁 때 고향을 떠나온 사람들이 바닷가에 마을을 이뤘어.<br>오징어순대부터 먹을지 설악산부터 갈지 정해 볼까?",
        places: [
            {
                name: "설악산 케이블카",
                photo: "images/sokcho-cablecar.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "소공원에서 권금성까지 5~10분이면 올라가 설악산의 바위 봉우리를 볼 수 있는 케이블카입니다.",
                    "예약 없이 당일 현장에서만 표를 팔고, 바람이 강하면 멈추므로 가기 전에 운행 여부를 확인해야 합니다.",
                ],
            },
            {
                name: "아바이마을",
                photo: "images/sokcho-abai.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "6·25 전쟁 때 함경도에서 피란 온 사람들이 모여 살기 시작한 마을입니다.",
                    "아바이는 함경도 말로 나이 든 어른을 친근하게 부르는 말이며, 줄을 당겨 건너는 갯배와 오징어순대가 유명합니다.",
                ],
            },
            {
                name: "영금정",
                photo: "images/sokcho-yeonggeumjeong.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "바위에 파도가 부딪치는 소리가 거문고 소리 같다고 해서 이름이 붙은 바닷가입니다.",
                    "바다 위 정자까지 다리로 걸어갈 수 있어 해돋이를 보러 오는 사람이 많습니다.",
                ],
            },
        ],
        special: {
            name: "범바위",
            story: [
                "영랑호 가에 커다란 호랑이가 웅크리고 앉은 것처럼 보여 범바위라고 불립니다.",
                "신라 화랑 영랑이 이 호수의 경치에 반해 무술 대회에 가는 것도 잊고 머물렀다는 이야기가 전해집니다.",
            ],
            photo: "images/sokcho-special.jpg",
            credit: "ⓒ한국관광공사",
            lat: 38.2147,
            lng: 128.5759,
            radius: 200,
            note: "바위에 오르는 길이 가파르고 미끄러워요. 눈이나 비가 온 날에는 아래에서만 봐 주세요.",
        },
    },
    {
        id: "donghae",
        province: "gangwon",
        name: "동해시",
        photo: "images/donghae.jpg",
        credit: "ⓒ한국관광공사",
        intro: "이름부터 바다라니, 동해시 도착이오!<br>묵호항에서 오징어와 명태를 나르던 언덕 마을이 있었지.<br>지금은 그 언덕에 도깨비가 산다던데, 만나러 갈래?",
        places: [
            {
                name: "무릉별유천지",
                photo: "images/donghae-mureung.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "50년 가까이 석회석을 캐던 광산을 관광지로 바꾼 곳입니다.",
                    "돌을 캐낸 자리에 에메랄드빛 호수가 생겼고, 입장료가 있으며 월요일에는 문을 닫습니다.",
                ],
            },
            {
                name: "도째비골 스카이밸리",
                photo: "images/donghae-skyvalley.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "도째비는 도깨비를 뜻하는 이 지역 말로, 도깨비를 주제로 꾸민 언덕 위 전망 시설입니다.",
                    "59m 높이의 하늘길에서 바다를 내려다볼 수 있으며, 입장료가 있고 월요일에는 문을 닫습니다.",
                ],
            },
            {
                name: "논골담길",
                photo: "images/donghae-nongol.jpg",
                credit: "ⓒ한국관광공사",
                text: [
                    "묵호등대로 올라가는 언덕 골목에 마을 사람들의 이야기를 벽화로 그린 길입니다.",
                    "지금도 주민이 사는 동네이니 조용히 걷는 것이 좋습니다.",
                ],
            },
        ],
        special: {
            name: "추암 촛대바위",
            story: [
                "바다에서 촛대처럼 뾰족하게 솟은 바위로, 텔레비전 애국가 첫 소절 화면에 나오면서 널리 알려졌습니다.",
                "조선 시대에 한명회는 파도와 바위가 어우러진 이곳의 경치에 반해 '능파대'라는 이름을 붙였다고 합니다.",
            ],
            photo: "images/donghae-special.jpg",
            credit: "ⓒ한국관광공사",
            lat: 37.4794,
            lng: 129.1601,
            radius: 250,
            note: "파도가 높거나 날씨가 나쁘면 들어갈 수 없을 수 있어요.",
        },
    },
];
