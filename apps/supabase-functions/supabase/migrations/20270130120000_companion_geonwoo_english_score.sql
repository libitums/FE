-- 건우의 goals에서 교환학생 준비에 필요한 점수를 「영어(TOEIC)」로 밝힌다(사용자 결정 2026-11-29).
-- 「needs a language score」로만 적혀 있어, 운영 Haiku가 학습자의 한국어 공부 이야기에 맞장구치다 건우를 한국어 학습자로 말하는 일이 있었다
-- (「외국 손님이랑 말하면서 한국어를 더 잘하게 됐어요」 · 「런닝맨 보면서 배웠어요」 — 운영 companion-eval GW6, Haiku 6번 중 1 ~ 3번, Sonnet 0번).
-- 정본은 docs/content/companion-friends.json이고 goals 칸 전체를 그대로 다시 쓴다. 다시 적용해도 같다.

update companion.characters
set persona = jsonb_set(persona, '{goals}', $json$["Wants to spend an exchange semester abroad next year and needs an English score (TOEIC) for it.", "While he is away, his brother 건형 will keep 보리 in Incheon; leaving the dog is the part he worries about most.", "Training for his first full marathon in the spring; he has finished a half.", "Feels behind classmates who are two years younger.", "Has no idea what job he wants — maybe something in sports marketing."]$json$::jsonb)
where id = 'geonwoo';
