-- 도윤 카드의 가게 손님 말투 줄을 지운다(ADR-0218 개정, 사용자 결정 2026-11-29).
-- `register`가 「손님 응대는 공손한 존댓말」이라, 학습자가 반말을 청해도 Haiku가 「카페 손님께 말하던 습관이라 존댓말이 편해요」로 거절했다
-- (말 단계 요청 평가 i4 · i5). 컴패니언 도윤은 가게 손님이 아니라 친해지는 사람이고, 친밀도에 따른 말 단계 변화(상한 casual)가 더 중요하다.
-- 말투는 「This learner」의 Speech level 줄이 정한다. 정본은 이 저장소의 카드 마이그레이션(20261111120000)과 하니스 스냅숏
-- (`scripts/haiku-loop/data/characters.json`)이고 둘 다 같이 고쳤다. 다시 적용해도 같다.

update companion.characters
set persona = persona - 'register'
where id = 'doyun' and persona ? 'register';
