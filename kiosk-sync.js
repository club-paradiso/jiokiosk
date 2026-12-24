/**
 * 키오스크 ↔ 관리자 실시간 동기화 모듈
 *
 * - firebase-config.js에 Firebase 값이 있으면 Firebase Realtime Database(Modular SDK, CDN)를 씁니다.
 * - 값이 비어 있으면 데모 모드: localStorage + BroadcastChannel로 같은 브라우저의 탭끼리 연동합니다.
 *
 * 두 방식 모두 같은 API를 냅니다.
 *   KioskSync.ready            → Promise<backend>
 *   backend.set / update / push(path, value)
 *   backend.subscribe(path, callback) → 구독 해제 함수
 *   backend.timestamp()        → 서버 시각 값(쓰기용)
 *   backend.serverNow()        → 서버 기준 현재 시각(ms)
 *   backend.onConnected(callback)
 *   backend.onDisconnectUpdate(path, value)
 */
(function () {
    'use strict';

    const SDK_VERSION = '13.5.1';
    const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}/`;

    const config = window.JIOKIOSK_CONFIG || {};
    const fb = config.firebaseConfig || {};
    const kioskId = String(config.kioskId || 'main').replace(/[.#$\[\]\/]/g, '_');
    const timeZone = config.timeZone || 'Asia/Seoul';

    const isFilled = (value) => {
        const text = String(value || '').trim();
        return text.length > 0 && !/YOUR_|your-project|^AIzaSy\.\.\.$|^\.\.\.$/i.test(text);
    };
    const firebaseConfigured = isFilled(fb.apiKey) && isFilled(fb.databaseURL) && isFilled(fb.projectId);
    const mode = firebaseConfigured ? 'firebase' : 'demo';
    const adminAuthEmail = String(config.adminAuthEmail || '').trim();

    const paths = {
        status: `kiosks/${kioskId}/status`,
        live: `kiosks/${kioskId}/live`,
        control: `control/${kioskId}`,
        logs: (dateKey) => `logs/${dateKey}`
    };

    /** 설정한 시간대 기준 YYYY-MM-DD */
    function dateKey(ts) {
        const date = new Date(typeof ts === 'number' ? ts : Date.now());
        try {
            return new Intl.DateTimeFormat('en-CA', {
                timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
            }).format(date);
        } catch (error) {
            return date.toISOString().slice(0, 10);
        }
    }

    const clone = (value) => (value === undefined ? null : JSON.parse(JSON.stringify(value)));
    const splitPath = (path) => String(path).split('/').filter(Boolean);

    /* ------------------------------------------------------------------ */
    /* 데모 모드: localStorage + BroadcastChannel                          */
    /* ------------------------------------------------------------------ */
    function createDemoBackend() {
        const STORAGE_KEY = `jiokiosk-demo-db`;
        const channel = 'BroadcastChannel' in window ? new BroadcastChannel('jiokiosk-demo') : null;
        const listeners = new Set();
        const disconnectWrites = [];

        const parseDb = (text) => {
            try {
                return JSON.parse(text) || {};
            } catch (error) {
                return {};
            }
        };
        // 탭마다 메모리 사본을 두고, 바뀐 내용은 메시지에 담아 보낸다.
        // (Chrome은 탭 사이 localStorage 반영이 늦을 수 있어, 메시지를 받은 뒤 다시 읽으면 옛 값이 나올 수 있음)
        let mirror = parseDb(localStorage.getItem(STORAGE_KEY));
        const readDb = () => mirror;
        const writeDb = (db) => {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
            } catch (error) {
                console.warn('[KioskSync] 데모 저장 공간에 쓰지 못했어요.', error);
            }
        };
        const getAt = (db, path) => splitPath(path).reduce(
            (node, key) => (node && typeof node === 'object' ? node[key] : undefined), db
        );
        const setAt = (db, path, value) => {
            const keys = splitPath(path);
            const last = keys.pop();
            let node = db;
            keys.forEach((key) => {
                if (!node[key] || typeof node[key] !== 'object') node[key] = {};
                node = node[key];
            });
            if (value === null || value === undefined) delete node[last];
            else node[last] = clone(value);
        };

        const notifyLocal = () => {
            const db = readDb();
            listeners.forEach((listener) => listener.callback(clone(getAt(db, listener.path))));
        };

        /** op = { kind: 'set' | 'update', path, value } */
        const applyOp = (op) => {
            if (!op || typeof op.path !== 'string') return;
            if (op.kind === 'update') {
                Object.entries(op.value || {}).forEach(([key, val]) => setAt(mirror, `${op.path}/${key}`, val));
            } else {
                setAt(mirror, op.path, op.value);
            }
        };
        const commit = (op) => {
            const message = clone(op);
            applyOp(message);
            writeDb(mirror);
            notifyLocal();
            if (channel) channel.postMessage(message);
            return Promise.resolve();
        };

        if (channel) {
            channel.onmessage = (event) => {
                applyOp(event.data);
                notifyLocal();
            };
        } else {
            window.addEventListener('storage', (event) => {
                if (event.key !== STORAGE_KEY) return;
                mirror = parseDb(event.newValue);
                notifyLocal();
            });
        }

        // 탭을 닫거나 새로고침하면 onDisconnect 대신 여기서 처리
        window.addEventListener('pagehide', () => {
            disconnectWrites.forEach(({ path, value }) => commit({ kind: 'update', path, value }));
        });

        return {
            mode: 'demo',
            set(path, value) {
                return commit({ kind: 'set', path, value });
            },
            update(path, value) {
                return commit({ kind: 'update', path, value });
            },
            push(path, value) {
                const key = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
                return this.set(`${path}/${key}`, value).then(() => ({ key }));
            },
            subscribe(path, callback) {
                const listener = { path, callback };
                listeners.add(listener);
                setTimeout(() => {
                    if (listeners.has(listener)) callback(clone(getAt(readDb(), path)));
                }, 0);
                return () => listeners.delete(listener);
            },
            timestamp: () => Date.now(),
            serverNow: () => Date.now(),
            onConnected(callback) {
                setTimeout(() => callback(true), 0);
                return () => {};
            },
            onDisconnectUpdate(path, value) {
                disconnectWrites.push({ path, value: clone(value) });
                return Promise.resolve();
            }
        };
    }

    /* ------------------------------------------------------------------ */
    /* Firebase Realtime Database                                          */
    /* ------------------------------------------------------------------ */
    async function createFirebaseBackend() {
        const [appModule, db] = await Promise.all([
            import(`${SDK_BASE}firebase-app.js`),
            import(`${SDK_BASE}firebase-database.js`)
        ]);
        const app = appModule.initializeApp(fb);
        const database = db.getDatabase(app);
        let offset = 0;
        db.onValue(db.ref(database, '.info/serverTimeOffset'), (snap) => {
            offset = Number(snap.val()) || 0;
        });

        return {
            mode: 'firebase',
            app,
            set: (path, value) => db.set(db.ref(database, path), value),
            update: (path, value) => db.update(db.ref(database, path), value),
            push: (path, value) => db.push(db.ref(database, path), value),
            subscribe(path, callback, onError) {
                return db.onValue(
                    db.ref(database, path),
                    (snap) => callback(snap.val()),
                    (error) => {
                        console.warn(`[KioskSync] ${path} 읽기 실패:`, error && error.message);
                        if (onError) onError(error);
                    }
                );
            },
            timestamp: () => db.serverTimestamp(),
            serverNow: () => Date.now() + offset,
            onConnected(callback) {
                return db.onValue(db.ref(database, '.info/connected'), (snap) => callback(snap.val() === true));
            },
            onDisconnectUpdate: (path, value) => db.onDisconnect(db.ref(database, path)).update(value)
        };
    }

    const ready = (mode === 'firebase' ? createFirebaseBackend() : Promise.resolve(createDemoBackend()));
    ready.catch((error) => {
        console.warn('[KioskSync] Firebase에 연결하지 못했어요. 설정값과 인터넷 연결을 확인하세요.', error);
    });

    /* ------------------------------------------------------------------ */
    /* 관리자 로그인                                                        */
    /* ------------------------------------------------------------------ */
    const usesFirebaseAuth = mode === 'firebase' && adminAuthEmail.length > 0;
    let authModulePromise = null;

    async function getAuthTools() {
        const backend = await ready;
        if (!authModulePromise) authModulePromise = import(`${SDK_BASE}firebase-auth.js`);
        const authModule = await authModulePromise;
        return { authModule, auth: authModule.getAuth(backend.app) };
    }

    /** 이미 로그인된 관리자 세션이 있는지 */
    async function restoreAdminSession() {
        if (!usesFirebaseAuth) {
            return sessionStorage.getItem(`jiokiosk-admin-${kioskId}`) === 'ok';
        }
        const { authModule, auth } = await getAuthTools();
        const user = await new Promise((resolve) => {
            const unsubscribe = authModule.onAuthStateChanged(auth, (current) => {
                unsubscribe();
                resolve(current);
            });
        });
        return Boolean(user && user.email && user.email.toLowerCase() === adminAuthEmail.toLowerCase());
    }

    /** PIN(또는 관리자 계정 비밀번호)으로 로그인. 성공하면 true */
    async function signInAdmin(secret) {
        if (!usesFirebaseAuth) {
            const ok = String(secret) === String(config.adminPin || '');
            if (ok) sessionStorage.setItem(`jiokiosk-admin-${kioskId}`, 'ok');
            return ok;
        }
        const { authModule, auth } = await getAuthTools();
        await authModule.setPersistence(auth, authModule.browserSessionPersistence);
        try {
            await authModule.signInWithEmailAndPassword(auth, adminAuthEmail, String(secret));
            return true;
        } catch (error) {
            const code = error && error.code;
            if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
                return false;
            }
            throw error;
        }
    }

    async function signOutAdmin() {
        sessionStorage.removeItem(`jiokiosk-admin-${kioskId}`);
        if (usesFirebaseAuth) {
            const { authModule, auth } = await getAuthTools();
            await authModule.signOut(auth);
        }
    }

    window.KioskSync = {
        mode,
        kioskId,
        paths,
        config,
        ready,
        dateKey,
        usesFirebaseAuth,
        restoreAdminSession,
        signInAdmin,
        signOutAdmin
    };
})();
