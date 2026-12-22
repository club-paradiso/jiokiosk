/**
 * 키오스크 설정 파일
 *
 * 1) Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)에서 복사한 firebaseConfig 값을 아래에 붙여넣으세요.
 *    값이 비어 있으면 "데모 모드"로 동작합니다. 데모 모드는 같은 브라우저의 탭끼리만 연동돼요.
 * 2) adminPin(관리자 비밀번호)을 바꾸세요.
 * 3) (권장) adminAuthEmail에 Firebase Authentication에 만든 관리자 계정 이메일을 넣으면
 *    PIN 대신 그 계정의 비밀번호로 로그인하고, 보안 규칙으로 잠금·초기화를 관리자만 할 수 있게 막을 수 있어요.
 *    자세한 방법은 README.md를 보세요.
 *
 * 참고: 이 파일은 GitHub Pages에 그대로 공개됩니다. firebaseConfig의 apiKey는 비밀번호가 아니라
 * 프로젝트 식별값이라 공개돼도 괜찮지만, adminPin은 누구나 읽을 수 있어요.
 * 그래서 실제 운영에서는 adminAuthEmail 방식을 권장합니다.
 */
window.JIOKIOSK_CONFIG = {
    // 키오스크 이름. 아이패드를 여러 대 쓸 때 'main', 'second'처럼 나눠 쓸 수 있어요.
    kioskId: 'main',

    // 관리자 화면 PIN (adminAuthEmail을 비워 두었을 때만 사용)
    adminPin: '2026',

    // (권장) Firebase Authentication 관리자 계정 이메일. 비워 두면 위 PIN으로 로그인해요.
    adminAuthEmail: '',

    // 일자별 이용 기록을 나누는 기준 시간대
    timeZone: 'Asia/Seoul',

    // Firebase 콘솔에서 복사한 값을 붙여넣으세요.
    firebaseConfig: {
        apiKey: '',
        authDomain: '',
        databaseURL: '',
        projectId: '',
        storageBucket: '',
        messagingSenderId: '',
        appId: ''
    },

    // 잠금 화면 기본 문구
    defaultLockMessage: '잠시 이용할 수 없어요',
    defaultLockSubMessage: 'The kiosk is temporarily unavailable. Please ask a staff member for help.'
};
