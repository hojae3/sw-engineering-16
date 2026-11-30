---
번호: 15
기능명: 당일 안심귀가
담당: 최성민
요구사항: requirements/req-15.md
---

# seq-15 당일안심귀가 (v6)

## 참여 객체

| 객체 | 종류 | 클래스 파일 |
|---|---|---|
| 당일안심귀가 | 담당 객체 | classes/SafeReturnHome.md |
| 스케줄러 | 공통 객체 | 마감 시각을 등록받고 그 시각에 알린다 (#29) |
| DB | DB | classes/MeetingDB.md, classes/AttendanceDB.md, classes/ProfileDB.md |
| 단말기위치정보 | 외부 | classes/DeviceLocation.md |
| 사후관리UI | UI | classes/StudentUI.md |
| 학생 | 액터 | |

시작 방식: **데이터 변화** (DB의 모임 상태가 '종료'로 변경됨) → Found Message

## 다이어그램

```mermaid
sequenceDiagram
    participant Found as ●
    participant 안심 as «module» 당일안심귀가
    participant 스케줄러 as 스케줄러
    participant 위치 as «외부» 단말기위치정보
    participant DB as DB
    participant 사후관리UI as 사후관리UI
    actor 학생

    Found-)+안심: 1: 모임종료감지(모임ID: int, 모임종료시각: datetime)
    안심->>DB: 2: 출석학생조회(모임ID: int): List<int>
    DB-->>안심: 

    loop 출석 학생마다
        안심->>위치: 3: 현재위치조회(학생ID: int): Point
        위치-->>안심: 
        안심->>DB: 4: 자택위치조회(학생ID: int): Point
        DB-->>안심: 
        안심->>안심: 5: 이동시간계산(현재위치: Point, 자택위치: Point): int
        안심->>안심: 6: 귀가마감시각계산(모임종료시각: datetime, 추정이동시간: int): datetime
        안심-)사후관리UI: 7: 귀가모니터링시작알림(학생ID: int, 귀가마감시각: datetime)
        사후관리UI-)학생: 8: 귀가모니터링시작알림
        안심->>스케줄러: 9: 귀가마감시각등록(학생ID: int, 귀가마감시각: datetime)
        스케줄러-->>안심: 
    end

    par 출석 학생마다 병렬 모니터링
        loop
            안심->>위치: 10: 현재위치조회(학생ID: int): Point
            위치-->>안심: 
            안심->>안심: 11: 자택거리계산(현재위치: Point, 자택위치: Point): double

            break 자택 반경 100m 이내
                안심->>스케줄러: 12: 등록취소(학생ID: int)
                스케줄러-->>안심: 
                안심-)사후관리UI: 13: 메시지알림(학생ID: int, 메시지: String)
                사후관리UI-)학생: 14: 메시지알림
                Note over 안심: 해당 학생 처리 종료
            end

            break 귀가 마감 시각 도달
                스케줄러-)안심: 15: 귀가마감시각도달(학생ID: int)
                안심-)사후관리UI: 16: 메시지알림(학생ID: int, 메시지: String)
                사후관리UI-)학생: 17: 메시지알림
                Note over 안심: 해당 학생 처리 종료
            end
        end
    end
    deactivate 안심
```

## 메시지 ↔ Action 대응표

| 메시지 | Action |
|---|---|
| 1~4 | 1 |
| 5 | 3, 4, 5 |
| 6~9 | 6 |
| 10~14 | 7 |
| 15~17 | 8 |

## 메모

- 1번 시작 메시지는 '9. 자동 정산'에서 모임 상태가 '종료'로 저장될 때 발생하는 Found Message다.
- `3~9번`은 모임 종료 직후 모든 출석 학생에 대해 순차 블로킹 없이 귀가 마감 시각을 계산하고 `스케줄러`에 등록하는 일괄 초기화 단계다.
- 이후 `par` 블록에서 미귀가 학생들에 대한 **주기적 위치 확인(`10~14번`)**과 **마감 시각 도달 처리(`15~17번`)**가 학생별로 독립·동시 수행된다.
- 자택 반경 100m 이내에 진입하면 `12: 등록취소`로 해당 학생의 스케줄러 예약을 취소하고 `13~14번` 알림 후 모니터링 대상에서 제외한다.
- 마감 시각까지 진입하지 못한 학생은 `스케줄러`가 `15: 귀가마감시각도달`을 알려 `16~17번` 미귀가 안내 알림을 보낸 뒤 모니터링 대상에서 제외한다.
- 7, 8, 13, 14, 15, 16, 17번 알림·신호는 비동기로 발송된다.
- 13, 16번은 화면에 잠깐 보여 주고 끝나는 알림이라 메시지알림으로 보낸다 (FEEDBACK #25). 메시지는 13번 안전귀가 안내, 16번 마감시각 미귀가 안내이고, 원래 넘기던 값(사유, 금액 등)은 메시지 문장에 담는다.
