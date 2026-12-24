# 방문예약 예외 확인 키오스크 (`jiokiosk`)

아이패드에 띄우는 방문예약 확인 키오스크(`index.html`)와, 노트북에서 보는 실시간 관리자 화면(`admin.html`)입니다.
GitHub Pages와 Firebase Realtime Database 무료(Spark) 요금제만으로 운영할 수 있어요. 빌드 과정 없이 파일을 올리면 바로 동작합니다.

- 키오스크: `https://club-paradiso.github.io/jiokiosk/`
- 관리자 화면: `https://club-paradiso.github.io/jiokiosk/admin.html`

## 무엇을 할 수 있나요

**아이패드 키오스크 (`index.html`)**
- 기존 화면 그대로: 1단계 예약 여부 → 2단계 예외 대상자 → 3단계 오늘 업무, 10개 언어, 큰 글씨, 하이코리아 관련 법령 펼쳐 보기
- 관리자 화면으로 지금 단계·언어·눌러 둔 항목을 실시간 전송 (이름·연락처 같은 개인정보는 보내지 않음)
- 결과 화면에 도착할 때마다 익명 이용 기록 1건 저장 (`/logs/YYYY-MM-DD/`)
- 관리자가 잠그면 화면 전체를 덮는 안내 화면이 뜨고 터치가 막힘. 초기화를 누르면 바로 1단계 첫 화면으로 돌아감

**노트북 관리자 화면 (`admin.html`)**
- PIN(또는 관리자 계정 비밀번호)으로 들어가며, 브라우저 탭을 닫기 전까지 로그인 유지
- 아이패드 온라인/오프라인, 마지막 응답 시각, 지금 보는 단계·언어·눌러 둔 항목
- 잠금/잠금 풀기, 자주 쓰는 안내 문구(점심시간·점검 중·오늘 접수 마감·직원에게 문의), 직접 입력한 문구로 잠그기, 처음 화면으로 초기화
- 오늘 이용 건수, 결과별 건수, 언어별 비율, 최근 이용 기록, CSV 내려받기(엑셀에서 한글이 깨지지 않음)

**데모 모드**
`firebase-config.js`에 Firebase 값이 비어 있으면 자동으로 데모 모드가 됩니다. 같은 브라우저에서 `index.html`과 `admin.html`을 탭 두 개로 열면 서로 연동돼요. 아이패드와 노트북처럼 **서로 다른 기기 사이에서는 동작하지 않으니**, 실제 운영 전에는 아래 2~4번을 꼭 진행해 주세요.

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 아이패드 키오스크 |
| `admin.html` | 노트북 관리자 화면 |
| `firebase-config.js` | Firebase 설정값, 관리자 PIN, 잠금 기본 문구 — **이 파일만 고치면 됩니다** |
| `kiosk-sync.js` | Firebase 연동과 데모 모드를 처리하는 모듈 (고칠 필요 없음) |
| `README.md` | 이 안내서 |

---

## 1. GitHub Pages 켜기

1. GitHub에서 `club-paradiso/jiokiosk` 저장소로 갑니다.
2. 위쪽 **Settings** → 왼쪽 **Pages**를 누릅니다.
3. **Build and deployment** → **Source**를 `Deploy from a branch`로 둡니다.
4. **Branch**를 `main`, 폴더를 `/ (root)`로 고르고 **Save**를 누릅니다.
5. 1~2분 뒤 맨 위에 적힌 두 주소로 들어갈 수 있어요.

> 처음에는 데모 모드로 열립니다. 관리자 화면 위쪽에 노란 안내가 보이면 정상이에요.

## 2. Firebase 무료 프로젝트와 Realtime Database 만들기

1. [Firebase 콘솔](https://console.firebase.google.com/)에 Google 계정으로 로그인하고 **프로젝트 추가**를 누릅니다.
2. 이름(예: `jiokiosk`)을 적고 만듭니다. Google 애널리틱스는 꺼도 됩니다. 요금제는 **Spark(무료)** 그대로 두세요.
3. 왼쪽 **빌드** → **Realtime Database** → **데이터베이스 만들기**를 누릅니다.
4. 위치는 한국과 가까운 **싱가포르(`asia-southeast1`)**를 고르고, 보안 규칙은 **잠금 모드로 시작**을 고릅니다. (규칙은 4번에서 바꿔요.)
5. 왼쪽 위 **톱니바퀴 → 프로젝트 설정** → **일반** → 아래쪽 **내 앱**에서 웹 아이콘(`</>`)을 눌러 앱을 등록합니다. 호스팅 설정은 건너뛰어도 됩니다.
6. 화면에 나온 `const firebaseConfig = { ... };` 안의 값을 복사해 둡니다.

### (권장) 관리자 계정 만들기

`firebase-config.js`는 GitHub Pages에 공개되는 파일이라, 여기에 적은 PIN은 주소를 아는 사람이면 누구나 볼 수 있어요. 잠금·초기화를 정말로 관리자만 하게 하려면 관리자 계정을 만드세요. 이것도 무료입니다.

1. Firebase 콘솔 왼쪽 **빌드** → **Authentication** → **시작하기**를 누릅니다.
2. **로그인 방법** 탭에서 **이메일/비밀번호**를 켜고 저장합니다.
3. **사용자** 탭 → **사용자 추가**에서 관리자용 이메일과 비밀번호를 만듭니다. (이 비밀번호는 어디에도 적지 마세요.)
4. **설정** 탭 → **승인된 도메인**에 `club-paradiso.github.io`를 추가합니다.

## 3. `firebase-config.js`에 값 붙여넣기

GitHub에서 `firebase-config.js`를 열고 연필 아이콘(Edit)을 눌러 아래처럼 고친 뒤 **Commit changes**를 누릅니다.

```js
window.JIOKIOSK_CONFIG = {
    kioskId: 'main',
    adminPin: '2026',                    // 관리자 계정을 쓰지 않을 때의 PIN
    adminAuthEmail: 'admin@example.com', // 2번에서 만든 관리자 이메일 (안 쓰면 '' 그대로)
    timeZone: 'Asia/Seoul',
    firebaseConfig: {
        apiKey: 'AIza...',
        authDomain: 'your-project.firebaseapp.com',
        databaseURL: 'https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app',
        projectId: 'your-project',
        storageBucket: 'your-project.firebasestorage.app',
        messagingSenderId: '1234567890',
        appId: '1:1234567890:web:abcdef123456'
    },
    defaultLockMessage: '잠시 이용할 수 없어요',
    defaultLockSubMessage: 'The kiosk is temporarily unavailable. Please ask a staff member for help.'
};
```

- `databaseURL`이 빠지면 연결되지 않아요. Realtime Database 화면 위쪽의 `https://...firebasedatabase.app` 주소를 넣어 주세요.
- `apiKey`는 비밀번호가 아니라 프로젝트를 구분하는 값이라 공개돼도 괜찮아요. 데이터는 다음 4번의 보안 규칙이 지킵니다.
- `adminAuthEmail`을 넣으면 관리자 화면에서 PIN 대신 그 계정의 비밀번호를 물어봐요.

## 4. Firebase 보안 규칙

Firebase 콘솔 → **Realtime Database** → **규칙** 탭에 아래 내용을 붙여넣고 **게시**를 누릅니다.

### 권장: 관리자 계정을 쓸 때

`admin@example.com` 세 곳을 2번에서 만든 관리자 이메일로 바꿔 주세요.

- 아이패드는 로그인 없이 자기 상태와 이용 기록만 쓸 수 있어요.
- 잠금·문구·초기화(`/control`)는 관리자만 바꿀 수 있고, 현황과 이용 기록은 관리자만 읽을 수 있어요.
- 이미 저장된 이용 기록은 화면에서 고치거나 지울 수 없어요(Firebase 콘솔에서는 가능).

```json
{
  "rules": {
    "kiosks": {
      "$kioskId": {
        ".read": "auth != null && auth.token.email === 'admin@example.com'",
        "status": {
          ".write": true,
          ".validate": "newData.hasChildren(['online', 'lastSeen']) && newData.child('online').isBoolean() && newData.child('lastSeen').isNumber()"
        },
        "live": {
          ".write": true,
          ".validate": "newData.hasChildren(['step', 'lang', 'updatedAt']) && newData.child('step').isString() && newData.child('step').val().length <= 16 && newData.child('lang').isString() && newData.child('lang').val().length <= 8 && newData.child('updatedAt').isNumber()"
        }
      }
    },
    "control": {
      "$kioskId": {
        ".read": true,
        ".write": "auth != null && auth.token.email === 'admin@example.com'",
        ".validate": "(!newData.child('locked').exists() || newData.child('locked').isBoolean()) && (!newData.child('message').exists() || (newData.child('message').isString() && newData.child('message').val().length <= 200)) && (!newData.child('subMessage').exists() || (newData.child('subMessage').isString() && newData.child('subMessage').val().length <= 300)) && (!newData.child('resetAt').exists() || newData.child('resetAt').isNumber())"
      }
    },
    "logs": {
      "$dateKey": {
        ".read": "auth != null && auth.token.email === 'admin@example.com'",
        "$logId": {
          ".write": "!data.exists() && $dateKey.matches(/^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/)",
          ".validate": "newData.hasChildren(['lang', 'resultType', 'timestamp']) && newData.child('lang').isString() && newData.child('lang').val().length <= 8 && newData.child('resultType').isString() && newData.child('resultType').val().length <= 32 && newData.child('timestamp').isNumber()"
        }
      }
    }
  }
}
```

### 간단: PIN만 쓸 때

관리자 계정 없이 PIN만 쓰려면, 위 규칙에서 `"auth != null && auth.token.email === 'admin@example.com'"`로 된 세 곳(`.read` 두 곳, `/control`의 `.write`)을 모두 `true`로 바꾸세요.
이 경우 주소와 설정값을 아는 사람은 관리자 화면 없이도 키오스크를 잠글 수 있다는 점을 알아 두세요.

> 무료 요금제 한도(동시 접속 100개, 저장 1GB, 월 다운로드 10GB)는 키오스크 몇 대와 관리자 화면 몇 개를 쓰기에 충분합니다.

## 5. 아이패드를 전체 화면 키오스크로 쓰기

1. 아이패드 **Safari**에서 `https://club-paradiso.github.io/jiokiosk/`를 엽니다.
2. 주소창 옆 **공유 버튼**(네모 위 화살표)을 누릅니다.
3. **홈 화면에 추가**를 누르고 이름(예: `방문예약 키오스크`)을 확인한 뒤 **추가**를 누릅니다.
4. 홈 화면에 생긴 아이콘으로 열면 주소창 없이 전체 화면으로 실행돼요.

### 현장 운영 팁
- **설정 → 손쉬운 사용 → 사용법 유도(Guided Access)**를 켜 두고, 키오스크를 연 상태에서 측면(또는 홈) 버튼을 세 번 누르면 방문객이 다른 앱으로 나가지 못해요.
- **설정 → 디스플레이 및 밝기 → 자동 잠금**을 `안 함`으로 하고 충전기를 연결해 두세요. 화면이 꺼지면 관리자 화면에 오프라인으로 보여요.
- 관리자 화면에서 아이패드가 오프라인으로 보이면, 와이파이 연결을 확인하고 키오스크 화면을 한 번 새로 열어 주세요.

## 동작 방식 (참고)

| 경로 | 쓰는 쪽 | 내용 |
| --- | --- | --- |
| `/kiosks/main/status` | 아이패드 | `online`, `lastSeen` — 연결이 끊기면 서버가 자동으로 `online: false` 기록 |
| `/kiosks/main/live` | 아이패드 | `step`, `lang`, `largeText`, `items`(한국어 항목 이름), `resultType`, `locked`, `updatedAt` |
| `/control/main` | 관리자 | `locked`, `message`, `subMessage`, `resetAt`, `updatedAt` |
| `/logs/YYYY-MM-DD/{자동 키}` | 아이패드 | `timestamp`, `lang`, `resultType`, `items`, `largeText` |

- 아이패드는 20초마다 응답 신호를 보내고, 관리자 화면은 50초 넘게 신호가 없으면 오프라인으로 표시합니다.
- 잠그면 아이패드는 진행 중이던 화면을 지우고 1단계 첫 화면으로 돌려 둔 뒤 안내 화면을 띄웁니다. 다음 방문객에게 앞사람의 선택이 남지 않게 하려는 것입니다.
- 결과 유형: `reserved`(예약 완료), `exempt_doc_ok`(예외 대상자 통과), `task_ok`(예외 업무 통과), `consult_ok`(간단한 상담), `pre_screen_guide`(사전심사 안내), `hikorea_error`(하이코리아 오류), `consult_and_error`(복합 안내), `need_reservation`(예약 필요)
