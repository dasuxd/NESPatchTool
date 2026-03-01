// =====================================================================
// File Operations - 文件操作
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= File Operations =======================
    async function handleFileUpload(file) {
        const state = NS.state;
        const saveRomToDB = NS.db.saveRomToDB;
        const loadStateForRom = NS.storage.loadStateForRom;
        const saveStateToLocal = NS.storage.saveStateToLocal;
        const renderAll = NS.main.renderAll;
        const refreshRomSelector = NS.main.refreshRomSelector;
        const normalizePatchGroups = NS.codeParser.normalizePatchGroups;

        if (!file) return;
        const data = await file.arrayBuffer();
        const rom = new Uint8Array(data);
        const key = file.name + '_' + file.size;
        state.originalRom = rom;
        state.romFileName = file.name;
        state.currentRomKey = key;

        // Load existing state or reset
        const saved = loadStateForRom(key);
        if (saved) {
            state.headerMods = saved.headerMods || { byte4: null, byte5: null, byte6: null };
            state.patchGroups = normalizePatchGroups(saved.patchGroups || []);
            state.labels = saved.labels || [];
            state.labelGroups = saved.labelGroups || [];
            state.nextPatchGroupId = saved.nextPatchGroupId || 1;
            state.nextCodeBlockId = saved.nextCodeBlockId || 1;
            state.nextLabelId = saved.nextLabelId || 1;
            state.nextLabelGroupId = saved.nextLabelGroupId || 1;
        } else {
            state.headerMods = { byte4: null, byte5: null, byte6: null };
            state.patchGroups = [];
            state.labels = [];
            state.labelGroups = [];
            state.nextPatchGroupId = 1;
            state.nextCodeBlockId = 1;
            state.nextLabelId = 1;
            state.nextLabelGroupId = 1;
        }

        // Save ROM to IndexedDB
        await saveRomToDB(key, rom);
        saveStateToLocal();

        // Update UI
        document.getElementById('btnDownload').disabled = false;
        document.getElementById('btnDeleteRom').disabled = false;
        document.getElementById('romInfo').textContent = file.name;
        renderAll();
        await refreshRomSelector();
    }

    async function switchToRom(key) {
        const state = NS.state;
        const loadRomFromDB = NS.db.loadRomFromDB;
        const loadStateForRom = NS.storage.loadStateForRom;
        const renderAll = NS.main.renderAll;
        const normalizePatchGroups = NS.codeParser.normalizePatchGroups;

        if (!key) return;
        const rom = await loadRomFromDB(key);
        if (!rom) { alert('缓存中未找到该ROM'); return; }
        state.originalRom = rom;
        state.currentRomKey = key;
        state.romFileName = key.replace(/_\d+$/, '');

        const saved = loadStateForRom(key);
        if (saved) {
            state.headerMods = saved.headerMods || { byte4: null, byte5: null, byte6: null };
            state.patchGroups = normalizePatchGroups(saved.patchGroups || []);
            state.labels = saved.labels || [];
            state.labelGroups = saved.labelGroups || [];
            state.nextPatchGroupId = saved.nextPatchGroupId || 1;
            state.nextCodeBlockId = saved.nextCodeBlockId || 1;
            state.nextLabelId = saved.nextLabelId || 1;
            state.nextLabelGroupId = saved.nextLabelGroupId || 1;
        } else {
            state.headerMods = { byte4: null, byte5: null, byte6: null };
            state.patchGroups = [];
            state.labels = [];
            state.labelGroups = [];
            state.nextPatchGroupId = 1;
            state.nextCodeBlockId = 1;
            state.nextLabelId = 1;
            state.nextLabelGroupId = 1;
        }

        localStorage.setItem('nesPatchTool_activeRom', key);
        document.getElementById('btnDownload').disabled = false;
        document.getElementById('btnDeleteRom').disabled = false;
        document.getElementById('romInfo').textContent = state.romFileName;
        renderAll();
    }

    async function deleteCurrentRom() {
        const state = NS.state;
        const showConfirm = NS.confirm.showConfirm;
        const deleteRomFromDB = NS.db.deleteRomFromDB;
        const deleteStateForRom = NS.storage.deleteStateForRom;
        const renderAll = NS.main.renderAll;
        const refreshRomSelector = NS.main.refreshRomSelector;

        if (!state.currentRomKey) return;
        const ok = await showConfirm(`确认删除ROM缓存「${state.romFileName}」？`);
        if (!ok) return;
        await deleteRomFromDB(state.currentRomKey);
        deleteStateForRom(state.currentRomKey);
        state.originalRom = null;
        state.romFileName = '';
        state.currentRomKey = '';
        state.headerMods = { byte4: null, byte5: null, byte6: null };
        state.patchGroups = [];
        state.labels = [];
        state.labelGroups = [];
        localStorage.removeItem('nesPatchTool_activeRom');
        document.getElementById('btnDownload').disabled = true;
        document.getElementById('btnDeleteRom').disabled = true;
        document.getElementById('romInfo').textContent = '';
        renderAll();
        await refreshRomSelector();
    }

    function downloadRom() {
        const state = NS.state;
        const generateModifiedRom = NS.nesParser.generateModifiedRom;

        const rom = generateModifiedRom();
        if (!rom) return;
        const blob = new Blob([rom], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = state.romFileName.replace(/\.nes$/i, '') + '_mod.nes';
        a.click();
        URL.revokeObjectURL(url);
    }

    async function importIpsPatch(file) {
        const state = NS.state;
        const saveStateToLocal = NS.storage.saveStateToLocal;
        const normalizePatchGroups = NS.codeParser.normalizePatchGroups;
        const renderPatchGroups = NS.uiPatches.renderPatchGroups;
        const renderHexViewerRows = NS.uiHexViewer.renderHexViewerRows;
        const parseIps = NS.ipsParser.parseIps;

        if (!file) return;
        if (!state.originalRom || !state.currentRomKey) {
            alert('请先载入ROM，再导入IPS补丁');
            return;
        }

        let records;
        try {
            const buffer = await file.arrayBuffer();
            records = parseIps(buffer);
        } catch (err) {
            alert('IPS导入失败: ' + err.message);
            return;
        }

        const toHex = val => val.toString(16).toUpperCase().padStart(2, '0');
        const toCodeText = arr => {
            const lines = [];
            for (let i = 0; i < arr.length; i += 16) {
                const line = [];
                const end = Math.min(arr.length, i + 16);
                for (let j = i; j < end; j++) line.push(toHex(arr[j]));
                lines.push(line.join(' '));
            }
            return lines.join('\n');
        };

        const codeBlocks = records.map((record, idx) => ({
            id: state.nextCodeBlockId++,
            name: `IPS#${idx + 1}`,
            type: 'manual',
            address: record.offset.toString(16).toUpperCase(),
            code: toCodeText(record.bytes),
            enabled: true,
        }));

        const groupName = file.name ? `IPS: ${file.name}` : 'IPS导入补丁';
        state.patchGroups.push({
            id: state.nextPatchGroupId++,
            address: '',
            name: groupName,
            codeBlocks,
            enabled: true,
            collapsed: false,
        });

        normalizePatchGroups(state.patchGroups);
        saveStateToLocal();
        renderPatchGroups();
        renderHexViewerRows();
        alert(`IPS导入成功：${groupName}，共 ${records.length} 个代码块`);
    }

    async function refreshRomSelector() {
        const state = NS.state;
        const getAllRomKeys = NS.db.getAllRomKeys;

        const sel = document.getElementById('romSelector');
        const keys = await getAllRomKeys();
        sel.innerHTML = '';
        if (keys.length === 0) {
            sel.innerHTML = '<option value="">-- 无缓存ROM --</option>';
            return;
        }
        for (const k of keys) {
            const opt = document.createElement('option');
            opt.value = k;
            opt.textContent = k.replace(/_\d+$/, '');
            if (k === state.currentRomKey) opt.selected = true;
            sel.appendChild(opt);
        }
    }

    // 导出到命名空间
    NS.fileOperations = {
        handleFileUpload,
        switchToRom,
        deleteCurrentRom,
        downloadRom,
        importIpsPatch,
        refreshRomSelector,
    };

})();
