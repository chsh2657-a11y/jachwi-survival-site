# 최성훈 | AI Creator · 1인 풀스택 개발자 포트폴리오

서울사이버대학교 AI크리에이터학과 재학 중인 1인 개발자 최성훈의 개인 포트폴리오입니다.
GitHub Pages로 직접 배포·운영합니다.

- **사이트**: https://chsh2657-a11y.github.io/jachwi-survival-site/portfolio/
- **저장소 안 위치**: `chhc` 브랜치의 `portfolio/` 폴더
  (같은 저장소 루트에서 운영 중인 자취생존 랜딩 페이지와 섞이지 않도록 하위 폴더로 분리했습니다.)

## 구성

| 탭 | 내용 |
|---|---|
| 소개 | 자기소개, 하는 일 4가지(Vibe Coding / Full-Stack Web / Android App / AI Education) |
| 이력 | 학력(서울사이버대학교 AI크리에이터학과), 활동(보가드팩토리 운영), 기술 스택 |
| 포트폴리오 | 프로젝트 10개 — Web 6 · Mobile App 2 · Game 2, 분류 필터 |
| 학습노트 | 주차별 Git·GitHub·배포·디자인 학습 정리 6건 |
| 연락처 | 이메일, GitHub, 전자책 상점 |

## 파일 구조

```
portfolio/
├── index.html          # 모든 페이지(탭)를 한 문서에 담은 정적 페이지
├── assets/
│   ├── css/style.css   # 레이아웃·다크 테마·반응형
│   └── js/script.js    # 탭 이동, 프로젝트 필터
├── robots.txt
└── sitemap.xml
```

## 기술

- HTML5, CSS3(다크 테마·반응형), 바닐라 JavaScript — 빌드 도구 없음
- GitHub Pages (Deploy from a branch)

## 반응형

- 데스크톱: 좌측 고정 프로필 카드(사이드바) + 우측 콘텐츠 카드, 상단 탭 내비게이션
- 900px 이하: 프로필 카드를 위로 접고, 내비게이션을 화면 하단 탭 바로 전환
- 560px 이하: 프로젝트 카드 1열

## 디자인 참고

- [vCard Personal Portfolio](https://github.com/codewithsadee/vcard-personal-portfolio) — codewithsadee, **MIT License**
  좌측 프로필 카드 + 탭 콘텐츠 레이아웃과 다크 테마 구성을 참고해 한국어 콘텐츠로 새로 작성했습니다.

## 배포 방법 (GitHub Pages)

1. 저장소 → Settings → Pages
2. Source: `Deploy from a branch`, Branch: `chhc`, 폴더: `/ (root)`
3. `https://<계정>.github.io/<저장소>/portfolio/` 로 접속
4. 이후 `portfolio/` 폴더에 커밋할 때마다 자동 재배포

## 업데이트 이력

| 날짜 | 내용 |
|---|---|
| 2026-12-04 | vCard 스타일로 전면 개편 — 5개 탭·프로젝트 10개·학습노트·반응형 하단 탭, SEO·접근성 정리 |
| 2026-12-04 | 1차 완성본 — wellbuddy.shop 실사 정보, 프로젝트별 목표·역할·결과, SEO 적용 |
| 2026-12-04 | 초안 — 단일 페이지 카드형 포트폴리오 |
