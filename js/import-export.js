// =====================================================================
// Import/Export - 导入导出缓存
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Export / Import Cache =======================
    async function exportCache() {
        const getAllRomKeys = NS.db.getAllRomKeys;
        const loadRomFromDB = NS.db.loadRomFromDB;
        const loadStateForRom = NS.storage.loadStateForRom;

        const keys = await getAllRomKeys();
        if (keys.length === 0) { alert('没有可导出的缓存数据'); return; }
        const exportData = { version: 1, roms: {} };
        for (const key of keys) {
            const rom = await loadRomFromDB(key);
            const stateData = loadStateForRom(key);
            exportData.roms[key] = {
                rom: rom ? arrayToBase64(rom) : null,
                state: stateData,
            };
        }
        exportData.activeRom = localStorage.getItem('nesPatchTool_activeRom') || '';
        const blob = new Blob([JSON.stringify(exportData)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'nes_patch_tool_cache.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    async function importCache(file) {
        const saveRomToDB = NS.db.saveRomToDB;
        const switchToRom = NS.fileOperations.switchToRom;
        const refreshRomSelector = NS.main.refreshRomSelector;

        if (!file) return;
        try {
            const text = await file.text();
            const data = JSON.parse(text);
            if (!data.roms) throw new Error('无效的缓存文件');
            for (const key of Object.keys(data.roms)) {
                const entry = data.roms[key];
                if (entry.rom) {
                    const romArray = base64ToArray(entry.rom);
                    await saveRomToDB(key, romArray);
                }
                if (entry.state) {
                    localStorage.setItem('nesRomState_' + key, JSON.stringify(entry.state));
                }
            }
            // load active rom
            if (data.activeRom && data.roms[data.activeRom]) {
                await switchToRom(data.activeRom);
            }
            await refreshRomSelector();
            alert('缓存导入成功！');
        } catch (err) {
            alert('导入失败: ' + err.message);
        }
    }

    function arrayToBase64(arr) {
        let binary = '';
        const bytes = arr instanceof Uint8Array ? arr : new Uint8Array(arr);
        const chunkSize = 8192;
        for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.subarray(i, i + chunkSize);
            binary += String.fromCharCode.apply(null, chunk);
        }
        return btoa(binary);
    }

    function base64ToArray(b64) {
        const binary = atob(b64);
        const arr = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
        return arr;
    }

    // 导出到命名空间
    NS.importExport = {
        exportCache,
        importCache,
    };

})();
