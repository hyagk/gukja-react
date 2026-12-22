# TODO

## 지도 데이터 (src/data/capital.json)

- **출처:** GitHub [southkorea-maps](https://github.com/southkorea/southkorea-maps)의 `kostat/2018/json/skorea-municipalities-2018-geo.json`. 원래 데이터는 통계청 SGIS 경계(2018년 기준, 2018-12-24 수집)예요.
- **이용 조건:** 공공누리 제1유형(출처 표시). 직접 다시 확인하기.
- **출처 표시 필요:** 앱의 출처 화면에 "경계: 통계청 SGIS" 넣기.
- **군위군 대구 편입 반영 필요:** 2023년 7월에 경북에서 대구로 옮겨졌어요. 2018 데이터에는 아직 경북으로 들어 있으니, 경상권을 만들 때 대구로 옮기기.
- **공개 전:** SGIS 최신 데이터와 비교하기.

### capital.json을 만든 방법

1. 서울(코드 11), 인천(23), 경기(31)만 골랐어요.
2. 서울 25개 구는 `seoul`, 인천 10개 구·군은 `incheon`으로 합쳤어요.
3. 경기는 수원시 장안구·권선구처럼 구가 있는 시를 시 하나로 합쳐 31개 시·군으로 만들었어요.
4. mapshaper로 `-dissolve id` → `-simplify 4% keep-shapes`를 하고, 좌표를 소수 넷째 자리까지만 남겼어요.
5. d3-geo가 읽을 수 있게 고리 방향을 뒤집었어요. 바깥 고리가 시계 방향이어야 해요.

- 결과: 지역 33개, 약 94KB. 각 지역에 `id`(regions.js의 id와 맞춤)와 `name`이 들어 있어요.
- 경기 광주시의 id는 `gwangju-gyeonggi`예요. 나중에 광주광역시와 겹치지 않게 하려고요.
