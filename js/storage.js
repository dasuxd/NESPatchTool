// =====================================================================
// LocalStorage Operations - LocalStorage操作
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= LocalStorage =======================
    function saveStateToLocal() {
        const state = NS.state;
        if (!state.currentRomKey) return;
        const data = {
            headerMods: state.headerMods,
            patchGroups: state.patchGroups,
            labels: state.labels,
            labelGroups: state.labelGroups,
            nextPatchGroupId: state.nextPatchGroupId,
            nextCodeBlockId: state.nextCodeBlockId,
            nextLabelId: state.nextLabelId,
            nextLabelGroupId: state.nextLabelGroupId,
        };
        localStorage.setItem('nesRomState_' + state.currentRomKey, JSON.stringify(data));
        localStorage.setItem('nesPatchTool_activeRom', state.currentRomKey);
    }

    function loadStateForRom(key) {
        const raw = localStorage.getItem('nesRomState_' + key);
        if (!raw) return null;
        try { return JSON.parse(raw); } catch { return null; }
    }

    function deleteStateForRom(key) {
        localStorage.removeItem('nesRomState_' + key);
    }

    function getAllLocalStateKeys() {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k.startsWith('nesRomState_')) keys.push(k.replace('nesRomState_', ''));
        }
        return keys;
    }

    // 导出到命名空间
    NS.storage = {
        saveStateToLocal,
        loadStateForRom,
        deleteStateForRom,
        getAllLocalStateKeys,
    };

})();
