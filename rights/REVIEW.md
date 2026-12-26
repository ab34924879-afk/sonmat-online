# 손맛 온라인 시험판 639 저작권 근거 재검토

2026-12-27 기준으로 762057d의 자료와 코드를 대조했다. 게임에 들어가는 소리와 그래픽은 그대로 유지했다. 공개 배포 여부를 결정할 때는 아래의 미확인 범위를 고려한다.

## 실제로 선택될 수 있는 음원

[기기별 목록](runtime-audio.csv)은 기본 설정의 효과음 사전 로딩과 로그인, 마을, 사냥터, 보스 음악 경로를 모의 실행한 결과다. PC와 터치 각 292개, 합집합 297개다. 재생 횟수나 실제 기기 청취 결과는 측정하지 않았다. 설정 변경, 로딩 실패 시 대체 음악 및 정적 파일의 직접 접근은 별도로 본다. 기본 검사 밖 113개도 배포 폴더에 포함되면 공개될 수 있다.

|판정 기준|저장소|기본 검사 합집합|
|---|---:|---:|
|외부 녹음 중 미러 목록만 근거인 재료가 하나 이상 있음|154|115|
|외부 출처에 원문·동봉 문서 등 추가 근거가 있음|125|93|
|OpenAI Sound 단독|73|35|
|OpenAI Sound와 외부 녹음 혼합|4|0|
|직접 합성 코드|51|51|
|외부 샘플 없는 합성으로 운영자가 기록한 금화음|3|3|

## 추가 확인한 7곳

[전체 61곳](audio-evidence.csv) 중 20곳은 이전 원문 확인 기록이 있고 1곳은 교체했다. 미러 기록만 있던 40곳에서 다음 7곳의 근거를 보강했다. 7곳의 재료를 포함한 파일은 중복 제외 159개다. 다른 미확인 재료와 섞인 경우도 있다.

- 대나무 휘두름, 무기·복장, 타격, 곰, 고릴라 묶음에서 제작자 또는 배포자의 CC0 표시를 확인했다. [동봉 문서 7개](license-documents.csv)는 고정된 미러 버전의 SHA-256과 모두 일치한다. 고릴라 소리의 원출처인 [Media College](https://www.mediacollege.com/downloads/sound-effects/animals/primates/)의 PD 표시와 [J0ck0](https://freesound.org/people/J0ck0/sounds/397054/)의 CC0 표시도 확인했다. 곰은 배포자의 선언까지 확인했다.
- 여성 음성은 동봉 문서가 지목한 [Cici Fyre](https://cicifyre.itch.io/rpg-voice-starter-pack)의 3종 90개 구성과 CC0 표시를 확인했다. 솔빛 마을 기존 음악은 [Random Mind의 공개 기록](https://www.youtube.com/watch?v=wGqJseFSWbA)에서 같은 제목의 CC0 표시를 확인했다.
- [원본 파일 후보](source-candidates.csv)는 가공 기록의 이름과 미러 목록을 대조한 결과다. 238개 게임 파일에 연결된 후보 406건이며 확장자 변경과 동명 파일이 있을 수 있다. 해시는 미러가 기록한 원본 후보의 값이다. 게임 파일 해시는 [별도 표](audio-sha256.csv)에 있다.
- 망령 타격음 3개는 각 후보와 현행 파일의 SHA-256이 같다. 554062a의 혼합 코드를 바탕으로 재료 4개씩을 다시 합성했다. 기존 기준 음량 대신 각 출력에 맞춰 이득 한 개만 추정했을 때 16비트 표본 최대 오차는 2, 1, 1이다. 관련 6개 경로에 하위 재료의 주소를 연결했다. 일부 재료는 여전히 미러 근거만 있다.

## 상업 공개 전 우선순위

1. 미러 기록만 남은 33곳 중 기본 검사와 연결된 24곳을 먼저 확인한다. [출처표](audio-evidence.csv)에서 기본 검사 대상 수를 내림차순으로 보면 RPG 효과음 27개, 남성 발성 21개, 크리처 효과음 21개 순이다. 자료가 겹치므로 이 숫자를 합산하지 않는다. 나머지 9곳은 배포 파일 포함 여부를 확인한다. [CC0](https://creativecommons.org/publicdomain/zero/1.0/)는 상업적 이용을 허용하지만 배포자의 권한까지 보증하지 않는다.
2. [Sound 목록](../audio/LICENSE-OPENAI-FILES.csv)의 이전 표기는 PC용 기존 음악 5개를 보존용으로 분류했다. 기본 검사에서는 PC와 터치에 각각 30개가 해당하며 공통 25개, PC 전용 5개, 터치 전용 5개다. [일반 약관](https://openai.com/policies/row-terms-of-use/)은 법이 허용하는 범위에서 결과물 권리를 사용자에게 배정한다. [서비스 약관](https://openai.com/policies/service-terms/)의 비상업용 제한은 대화형 ChatGPT Voice 출력에 명시돼 있다. [Sound 안내](https://help.openai.com/en/articles/20001764-generating-sound-in-chatgpt-and-codex)는 게임용 소리 제작을 설명한다. pack1, pack1r2, pack2~5의 제작 기록은 텍스트 생성 및 후속 편집을 명시한다. 일반적인 Sound 결과물에 동일한 비상업 제한이 적용된다는 근거는 찾지 못했다. 개별 생성 계정, 당시 계약과 입력 권한, 유사성 문제는 전부 확인되지 않았다.
3. [모델 14개](models.csv)의 GLB 내부 명칭을 읽고 Quaternius가 공개한 네 묶음의 CC0 표시 및 [유통 저장소 고지](https://github.com/Dallolz/moorfall-assets/blob/1e83864f55ff8646e929ac9b73faa75df29161de/LICENSE.md)를 대조했다. 석재 2종은 [Poly Haven 이용 조건](https://polyhaven.com/license)과 [가공 이력](../tex/CREDITS.md)을 연결했다. 변환 전 모델·그림과의 일치 및 그림의 최초 생성 자료와 참고물 이용 허락은 미확인이다.

## 재검사

저장소 루트에서 Node.js와 Python 3으로 아래 명령을 실행한다. 마지막 검사는 NumPy, SciPy와 FFmpeg가 필요하다. 모든 검사는 파일을 읽기만 한다.

```
node tools/audio-inventory.cjs
python3 tools/check-rights.py
node tools/sound-check.cjs
python3 tools/check-spirit.py
```
