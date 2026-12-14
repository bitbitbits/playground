# 플레이그라운드

직접 만든 웹 게임을 진열하는 정적 공방 사이트. 빌드 없이 `games.json` 하나로 돌아가고 GitHub Pages에 그대로 올리면 돼.

## 구조

```
index.html          껍데기 (헤더, 라이트박스)
css/style.css       스타일 (라이트/다크 변수)
js/app.js           라우팅·렌더링·필터·i18n
games.json          사이트 정보 + 카테고리 + 작품 목록  ← 평소엔 이것만 고치면 됨
games/<id>/         작품별 폴더 (index.html, thumb, 스크린샷)
tools/make-art.mjs  예시 작품 SVG 생성기 (실제 작품엔 필요 없음)
```

## 로컬에서 보기

`fetch`로 JSON을 읽어서 파일을 더블클릭하면 안 열려. 간이 서버로 열어:

```powershell
python -m http.server 8000
```

그다음 http://localhost:8000 접속.

## 게임 추가하기

1. `games/my-game/` 폴더를 만들고 웹 빌드(`index.html` 포함)와 썸네일을 넣는다.
   - Godot: 웹 내보내기 결과물 전체. GitHub Pages는 SharedArrayBuffer 헤더를 못 주니 내보낼 때 **Thread Support 끄기**.
   - Unity: WebGL 빌드 폴더 전체. 압축은 *Disabled* 또는 *Decompression Fallback* 켜기.
2. `games.json`의 `games` 배열에 항목 추가:

```json
{
  "id": "my-game",
  "title": { "ko": "내 게임", "en": "My Game" },
  "summary": { "ko": "한 줄 소개", "en": "One-liner" },
  "description": { "ko": "문단1\n\n문단2", "en": "..." },
  "category": "action",
  "tags": ["arcade"],
  "engine": "Godot 4",
  "date": "2026-12-20",
  "featured": true,
  "status": "dev",
  "version": "v0.3.0",
  "progress": 60,
  "nextUp": { "ko": "보스 패턴 만들기", "en": "Boss patterns" },
  "thumbnail": "games/my-game/thumb.png",
  "screenshots": ["games/my-game/shot-1.png"],
  "trailer": "https://youtu.be/XXXXXXXXXXX",
  "controls": { "ko": "← →: 이동", "en": "← →: move" },
  "play": { "type": "embed", "url": "games/my-game/index.html", "aspect": "16 / 9" }
}
```

| 필드 | 설명 |
|---|---|
| `status` | `released`(출시) · `dev`(개발 중, 플레이 빌드가 있으면 자동으로 **베타**) · `planned`(기획 중) |
| `version` | 카드·상세·작업대에 표시되는 빌드 버전 |
| `progress` | 0~100. 100 미만이면 진행률 바가 붙고 **작업대** 섹션에 올라감 |
| `nextUp` | 작업대·상세에 보이는 "다음 할 일" |
| `play.type` | `embed`(사이트 안 iframe), `link`(외부 링크 — `url`, 선택 `label`), `none` |
| `play.aspect` | 플레이어 비율. 예: `"16 / 9"`, `"4 / 3"`, `"9 / 16"` |
| `featured` | 메인 상단 추천작 슬라이드에 노출 |
| `trailer` | 유튜브 주소나 ID. 비우면 영상 칸 숨김 |
| `category` | `categories`의 `id`. 색은 `coral` `mustard` `teal` `sage` 또는 `#hex` |

임베드된 게임에는 `?lang=ko|en`이 붙으니 게임에서 읽어서 언어를 맞출 수 있어.

## 개발일지 쓰기

`games.json`의 `devlog` 배열에 항목을 추가하면 돼. 날짜 최신순으로 정렬되고, 메인에는 4개까지 보이고 나머지는 "더 보기"로 펼쳐. `game`을 적으면 그 게임 상세 페이지의 **패치노트**에도 같이 나와.

```json
{
  "date": "2026-12-20",
  "game": "my-game",
  "version": "v0.3.0",
  "type": "update",
  "title": { "ko": "보스 추가", "en": "Added a boss" },
  "body": { "ko": "- 줄 앞에 - 를 쓰면 목록\n그냥 쓰면 문단", "en": "..." }
}
```

`type`은 `release` · `update` · `fix` · `note` 중 하나(배지 색이 달라져). 상단 HUD의 LAST BUILD는 가장 최근 일지의 버전이야.

## 사이트 정보 바꾸기

`games.json`의 `site`에서 이름, 부제(`subtitle`), 소개, 제작자(`maker`), 이메일, 링크를 바꾸면 돼. `tools`는 소개 섹션의 인벤토리 칸이고 `icon`은 `canvas` `godot` `cube` `brush` `note` `branch` 중에 골라.

타이틀 화면의 도트 풍경은 `js/app.js`의 `startScene`에서 그려. 썸네일 예시는 `node tools/make-art.mjs`로 다시 만들 수 있어.

## GitHub Pages 배포

1. GitHub에서 새 **공개** 저장소를 만든다.
2. 이 폴더를 푸시한다.
   ```powershell
   git remote add origin https://github.com/<아이디>/<저장소>.git
   git push -u origin main
   ```
3. 저장소 **Settings → Pages → Build and deployment**에서 Source를 *Deploy from a branch*, Branch를 `main` / `(root)`로 바꾸고 저장.
4. 1~2분 뒤 `https://<아이디>.github.io/<저장소>/`로 열린다.
