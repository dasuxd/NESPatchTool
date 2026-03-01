// =====================================================================
// IndexedDB Operations - IndexedDB操作
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= IndexedDB =======================
    function openDB() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(NS.DB_NAME, NS.DB_VERSION);
            req.onupgradeneeded = e => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('roms')) db.createObjectStore('roms');
                if (!db.objectStoreNames.contains('romList')) db.createObjectStore('romList');
            };
            req.onsuccess = e => resolve(e.target.result);
            req.onerror = e => reject(e.target.error);
        });
    }

    async function saveRomToDB(key, data) {
        const db = await openDB();
        const tx = db.transaction(['roms', 'romList'], 'readwrite');
        tx.objectStore('roms').put(data, key);
        tx.objectStore('romList').put({ key, ts: Date.now() }, key);
        return new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
    }

    async function loadRomFromDB(key) {
        const db = await openDB();
        const tx = db.transaction('roms', 'readonly');
        const req = tx.objectStore('roms').get(key);
        return new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result || null); req.onerror = () => reject(req.error); });
    }

    async function deleteRomFromDB(key) {
        const db = await openDB();
        const tx = db.transaction(['roms', 'romList'], 'readwrite');
        tx.objectStore('roms').delete(key);
        tx.objectStore('romList').delete(key);
        return new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
    }

    async function getAllRomKeys() {
        const db = await openDB();
        const tx = db.transaction('romList', 'readonly');
        const req = tx.objectStore('romList').getAllKeys();
        return new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result || []); req.onerror = () => reject(req.error); });
    }

    async function getAllRomData() {
        const db = await openDB();
        const tx = db.transaction(['roms', 'romList'], 'readonly');
        const keysReq = tx.objectStore('romList').getAllKeys();
        return new Promise((resolve, reject) => {
            keysReq.onsuccess = async () => {
                const keys = keysReq.result || [];
                const result = {};
                for (const key of keys) {
                    const romReq = tx.objectStore('roms').get(key);
                    await new Promise(r => { romReq.onsuccess = r; romReq.onerror = r; });
                    if (romReq.result) {
                        result[key] = romReq.result;
                    }
                }
                resolve(result);
            };
            keysReq.onerror = () => reject(keysReq.error);
        });
    }

    // 导出到命名空间
    NS.db = {
        openDB,
        saveRomToDB,
        loadRomFromDB,
        deleteRomFromDB,
        getAllRomKeys,
        getAllRomData,
    };

})();
