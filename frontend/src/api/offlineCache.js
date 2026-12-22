// 위치: src/api/offlineCache.js
// 역할: 서버에서 받은 도서 목록·상세(표지 이미지 포함)를 브라우저 IndexedDB에 저장해 둔다.
//       인터넷이 끊기거나 서버가 꺼져도 저장해 둔 도서와 표지를 화면에 보여주기 위해 사용한다.
// 참고: 표지는 base64 글자라 localStorage(약 5MB)로는 부족해서 IndexedDB를 쓴다.

const DB_NAME = 'bookcover-offline';
const STORE = 'responses';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run(mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const result = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(result?.result);
        tx.onerror = () => reject(tx.error);
      }),
  );
}

// 저장 실패해도 화면 동작에는 영향이 없도록 에러는 삼킨다.
export async function saveCache(path, data) {
  try {
    await run('readwrite', (store) => store.put({ data, savedAt: Date.now() }, path));
  } catch {
    /* 저장 실패 무시 */
  }
}

export async function readCache(path) {
  try {
    return (await run('readonly', (store) => store.get(path))) ?? null;
  } catch {
    return null;
  }
}

// 로그아웃할 때 호출: 다른 사용자가 이전 사용자의 도서를 보지 않도록 비운다.
export async function clearCache() {
  try {
    await run('readwrite', (store) => store.clear());
  } catch {
    /* 무시 */
  }
}

// 받은 응답을 주소 그대로 저장한다 (목록은 페이지·조건별 주소로, 상세는 /books/{ID}로).
// 예전에는 목록의 책을 한 권씩 상세(/books/{ID})로도 저장했지만,
// 목록 응답에는 책 소개(CONTENT)가 없어서 상세 캐시로 쓰면 소개가 비어 보인다.
// 상세는 상세 화면을 열 때 따로 저장되므로 목록에서는 저장하지 않는다.
export async function cacheBooks(path, data) {
  await saveCache(path, data);
}
