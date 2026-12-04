# 보가드팩토리 포트폴리오 (GitHub Pages)

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-live-4f9dff)](https://chsh2657-a11y.github.io/jachwi-survival-site/portfolio/)
![HTML](https://img.shields.io/badge/HTML5-CSS3-232a34)
![License](https://img.shields.io/badge/content-personal-lightgrey)

최성훈(보가드팩토리)의 개인 포트폴리오 한 페이지입니다. 별도 프레임워크 없이 HTML·CSS만으로 만들고 GitHub Pages로 배포합니다.

- 사이트: <https://chsh2657-a11y.github.io/jachwi-survival-site/portfolio/>
- 전자책 상점: <https://wellbuddy.shop/>

## 무엇을 담았나

| 섹션 | 내용 |
| --- | --- |
| 소개 | 1인 사업체 보가드팩토리의 작업 범위 |
| 프로젝트 | wellbuddy.shop, WorkBuddy, WellBuddyAI, 자취생존, 카페 사진 지도(외주), 업무 자동화 — 각각 목표·역할·결과 |
| 기술과 역할 | 프로젝트별 사용 기술과 맡은 일 |
| 전자책 | 직접 쓴 전자책 7권(쪽수·가격) |
| 일하는 방식 | 책임 범위와 작업 원칙 |
| 연락 | wellbuddy.shop, GitHub, 이메일 |

## 구조

```
portfolio/
├── index.html     # 포트폴리오 본문(HTML + CSS, 외부 의존성 없음)
├── robots.txt     # 검색엔진 수집 허용
└── sitemap.xml    # 사이트맵
```

## 배포 방법

1. 저장소의 `chhc` 브랜치에 `portfolio/` 폴더를 푸시합니다.
2. 저장소 **Settings → Pages** 에서 브랜치 `chhc`, 폴더 `/ (root)` 를 선택합니다.
3. `https://chsh2657-a11y.github.io/jachwi-survival-site/portfolio/` 에서 확인합니다.

## 버전 기록

| 커밋 | 내용 |
| --- | --- |
| `26c2bfc` | 포트폴리오 초안(내용 뼈대만) |
| `d8746f4` | 1차 완성본 — wellbuddy.shop 실제 정보(전자책 7권·이니시스 결제), 연락처, 내비게이션 |
| 이후 커밋 | 디자인 원칙(계층·일관성·반응형)과 SEO(메타·sitemap·robots) 적용 |

## 접근성·검색

- `lang="ko"`, 본문 바로가기(skip link), 포커스 표시, `prefers-reduced-motion` 대응
- `title`·`description`·`keywords`·Open Graph 메타, `robots.txt`, `sitemap.xml`

---

문의: chsh2657@gmail.com · <https://wellbuddy.shop/>
