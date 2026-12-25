// ===== 강원 지역 데이터 =====
// 강원 권역을 열 때 import()로 불러와요 (첫 화면에는 안 실려요). 불러오는 곳은 loadProvince.js예요.
// 아직 글을 쓴 지역이 없어서 비어 있어요. 지도는 data/gangwon.json에 18곳이 다 있어서,
// 글이 없는 지역은 연한 회색으로 그려지고 누르면 "준비 중"이 떠요.
// 지역을 넣는 방법은 regions/capital.js와 같아요. id는 data/gangwon.json의 id와 같아야 해요:
//   chuncheon 춘천, wonju 원주, gangneung 강릉, donghae 동해, taebaek 태백, sokcho 속초,
//   samcheok 삼척, hongcheon 홍천, hoengseong 횡성, yeongwol 영월, pyeongchang 평창,
//   jeongseon 정선, cheorwon 철원, hwacheon 화천, yanggu 양구, inje 인제,
//   goseong-gangwon 고성 (경남 고성과 겹치지 않게), yangyang 양양
// 새 지역을 넣으면 regionIndex.js에도 id와 권역(gangwon)을 한 줄 적어 주세요.
export const regions = [];
