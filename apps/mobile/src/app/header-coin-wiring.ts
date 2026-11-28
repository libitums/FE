// 결과 화면 등 화면들이 받는 보유 엽전을 지도 머리 칩과 같은 값으로 맞춥니다(QA F2-2 · I2-4).
//
// 화면 결선(`screenWiring`)의 `coinCount`는 기기에서 센 학습 엽전(받은 유닛 × 5)입니다. 머리 칩은 그 위에 서버 잔액
// (가입 · 출시 보너스, 메신저에서 쓴 엽전)과 보상 연출을 얹은 값(`useMapNotices().coinCount`)입니다. 화면마다 출처가
// 다르면 같은 계정의 엽전이 두 수로 보이므로, 칩 값이 있으면 그 값을 화면에도 넘깁니다. 아직 없으면(불러오는 중) 기기 값을
// 그대로 둡니다.

export function withHeaderCoinCount<T extends { readonly coinCount?: number }>(
  wiring: T,
  headerCoinCount: number | null,
): T {
  return headerCoinCount === null ? wiring : { ...wiring, coinCount: headerCoinCount };
}
