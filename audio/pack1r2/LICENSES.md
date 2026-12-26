# 손맛 온라인 · Sonmat-Audio-01-R2 음원 출처 기록

2026-12-24 확인 • 시험 브랜치용 • 정식 배포 승인 보류

7개 모두 ChatGPT의 OpenAI Sound에서 텍스트 지시로 새로 생성했다. 외부 음원 사이트나 사용자 제공 음원을 사용하지 않았다. 원본은 비공개 생성 결과이며 개별 공개 URL은 확인 불가다. 아래 원본명은 생성 당시 파일명이다. 로그인 곡은 후반 음량과 양 끝을 조정해 MP3로 변환했고, 효과음은 구간과 음량을 다듬어 모노 44.1 kHz 16비트 WAV로 변환했다.

| 패키지 파일 | 생성 원본 | 상업 게임 이용 확정 | 의무 출처 표기 |
|---|---|---|---|
| audio/login.mp3 | music-45s-395fd128f4d9.wav | 확인 불가 | 확인 불가 |
| audio/bow_release.wav | music-1s-f185c252baf8.wav | 확인 불가 | 확인 불가 |
| audio/arrow_hit.wav | music-1s-be4b4ff58a20.wav | 확인 불가 | 확인 불가 |
| audio/worm_attack.wav | music-1s-380df7ebf410.wav | 확인 불가 | 확인 불가 |
| audio/worm_hit.wav | music-1s-b6c2df458245.wav | 확인 불가 | 확인 불가 |
| audio/scorpion_attack.wav | music-1s-ae9651f5317c.wav | 확인 불가 | 확인 불가 |
| audio/scorpion_hit.wav | music-1s-96b7c0adf83c.wav | 확인 불가 | 확인 불가 |


## R2 편집 이력

위 목록은 1차 출처 기록을 계승한다. 1차 파일 7개의 SHA-256을 이전 기록과 대조했다. 로그인 음악은 그대로 복사했고 효과음은 기존 WAV의 시작 여백, 주파수 균형과 다이내믹을 조정했다. 새 생성 및 외부 샘플 추가 없음. QA의 비교 청취 파일은 동일 효과음의 시험 조합이며 게임에 포함하지 않는다. 이용 조건과 크레딧 의무는 여전히 확인 불가다.

## R2 파일 SHA-256

```
b37a5efaadfcdc38345bbc8db77b16a58659ebc4cc51f1252b49d720886991a7  QA/Compare.wav
67b17ed0e2cde8569652f5f79b2a40b9379143b433b26bde4122ba8af49f5679  audio/arrow_hit.wav
662997a2021aa6888292f5ded6f259e97170ceb043d34cc51babb3a4f272465b  audio/bow_release.wav
6fdee5edab8df4d7496ec286046036e804dcc8c7441d2e9eca06a7115410e538  audio/login.mp3
9d4895414b557303c8ba80d4f324a62503aafb22fb0ad8989ad4a0a34a5c0b0a  audio/scorpion_attack.wav
263696221fd1a7ff6cb6452add402b6acf82f512a3e1aa0edb6985a5a1303200  audio/scorpion_hit.wav
9ebb027936d78abaa5f281e2849c959370da18bf8b0fefae8ff587ad4b7b2fc5  audio/worm_attack.wav
35619bc15d709fb1ff45562ccfce84ac9d22a7b39e8847472847b4ccc84019a5  audio/worm_hit.wav
```
