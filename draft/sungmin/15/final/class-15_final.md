# 3. 클래스 다이어그램 (15번 최종)

[seq-15_final.md](seq-15_final.md)에서 나온 클래스 8개다.

| 종류 | 클래스 | 어디서 나왔나 |
|---|---|---|
| 라이프라인 | 당일안심귀가 «module», 스케줄러, 단말기위치정보 «외부», DB, 사후관리UI | 시퀀스 라이프라인 (받는 메시지 = `+`, 자기 호출 = `-`). `학생` 액터는 클래스에서 제외 |
| 부모 클래스 | 학생UI «abstract» | 사후관리UI의 부모. 학생이 보는 화면들이 모두 이를 상속한다 |
| 타입 | 테이블종류 «enumeration» | DB가 가진 테이블. 이 시퀀스에서 조회하는 테이블만 적는다 (2번 → 출석, 4번 → 프로필) |
| 타입 | Point «dataType» | 3·4·10번 반환값, 5·11번 매개변수 |

```mermaid
classDiagram
    class 학생UI {
        <<abstract>>
    }
    class 사후관리UI {
        +귀가모니터링시작알림(int, datetime)
        +메시지알림(int, String)
    }
    class 당일안심귀가 {
        <<module>>
        -모임ID: int
        -모임종료시각: datetime
        -출석학생목록: List~int~
        -자택위치목록: List~Point~
        -귀가마감시각목록: List~datetime~
        +모임종료감지(int, datetime)
        -이동시간계산(Point, Point) int
        -귀가마감시각계산(datetime, int) datetime
        -자택거리계산(Point, Point) double
        +귀가마감시각도달(int)
    }
    class 스케줄러 {
        +귀가마감시각등록(int, datetime)
        +등록취소(int)
    }
    class 단말기위치정보 {
        <<외부>>
        +현재위치조회(int) Point
    }
    class DB {
        +출석학생조회(int) List~int~
        +자택위치조회(int) Point
    }
    class 테이블종류 {
        <<enumeration>>
        출석
        프로필
    }
    class Point {
        <<dataType>>
        -위도: double
        -경도: double
    }

    학생UI <|-- 사후관리UI
    당일안심귀가 -- 사후관리UI
    당일안심귀가 -- 스케줄러
    당일안심귀가 -- 단말기위치정보
    당일안심귀가 -- DB
    당일안심귀가 -- Point
    단말기위치정보 -- Point
    DB -- 테이블종류
    DB -- Point
```

- 연산 이름·매개변수·반환값은 [seq-15_final.md](seq-15_final.md) 메시지와 똑같이 썼다.
- 방향은 상속(빈 삼각형)에만 두고, 나머지 관계는 화살표 없이 선만 그었다 (FEEDBACK #11).
- 매개변수는 자료형만 적었다 (FEEDBACK #16).
- `DB`는 하나로 두고, 이 시퀀스에서 직접 조회하는 테이블(`출석`, `프로필`)만 `테이블종류` enum에 적었다. (`1번 모임종료감지`는 Found Message 출처이므로 `presentation/RULES.md` 기준상 넣지 않았다.)
- `Point` 속성은 [classes/Point.md](../../../../classes/Point.md)의 `위도`, `경도`를 따랐다.
- 출석 학생이 여러 명일 때 학생별 값을 보관하도록 `자택위치목록: List~Point~`, `귀가마감시각목록: List~datetime~`으로 두었으며, 일회성 계산값(`현재위치`, `추정이동시간`)은 속성에 저장하지 않았다 (FEEDBACK #25).

## 메시지 ↔ 연산 대조표

| 메시지 | 받는 클래스 | 연산 |
|---|---|---|
| 1 모임종료감지 | 당일안심귀가 | + 모임종료감지(int, datetime) |
| 2 출석학생조회 | DB | + 출석학생조회(int): List<int> |
| 3 현재위치조회 | 단말기위치정보 | + 현재위치조회(int): Point |
| 4 자택위치조회 | DB | + 자택위치조회(int): Point |
| 5 이동시간계산 | 당일안심귀가 (자기 호출) | - 이동시간계산(Point, Point): int |
| 6 귀가마감시각계산 | 당일안심귀가 (자기 호출) | - 귀가마감시각계산(datetime, int): datetime |
| 7 귀가모니터링시작알림 | 사후관리UI | + 귀가모니터링시작알림(int, datetime) |
| 8 귀가모니터링시작알림 | 학생 (액터) | 액터 전달 (클래스 제외) |
| 9 귀가마감시각등록 | 스케줄러 | + 귀가마감시각등록(int, datetime) |
| 10 현재위치조회 | 단말기위치정보 | + 현재위치조회(int): Point (3번과 동일) |
| 11 자택거리계산 | 당일안심귀가 (자기 호출) | - 자택거리계산(Point, Point): double |
| 12 등록취소 | 스케줄러 | + 등록취소(int) |
| 13 메시지알림 | 사후관리UI | + 메시지알림(int, String) |
| 14 메시지알림 | 학생 (액터) | 액터 전달 (클래스 제외) |
| 15 귀가마감시각도달 | 당일안심귀가 | + 귀가마감시각도달(int) |
| 16 메시지알림 | 사후관리UI | + 메시지알림(int, String) (13번과 동일) |
| 17 메시지알림 | 학생 (액터) | 액터 전달 (클래스 제외) |

메시지 17개 (액터 전달 3개 포함), 고유 연산 11개, 클래스 8개.
