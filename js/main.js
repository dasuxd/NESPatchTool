// =====================================================================
// Main Entry - 主入口和初始化
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Render All =======================
    function renderAll() {
        const renderHeaderEditor = NS.uiHeader.renderHeaderEditor;
        const renderPatchGroups = NS.uiPatches.renderPatchGroups;
        const renderLabels = NS.uiLabels.renderLabels;
        const initHexViewer = NS.uiHexViewer.initHexViewer;
        const renderBankViewer = NS.uiBankViewer.renderBankViewer;

        renderHeaderEditor();
        renderPatchGroups();
        renderLabels();
        initHexViewer();
        renderBankViewer();
    }

    async function refreshRomSelector() {
        await NS.fileOperations.refreshRomSelector();
    }

    // ======================= Init =======================
    async function init() {
        const setupEvents = NS.events.setupEvents;
        const switchToRom = NS.fileOperations.switchToRom;

        setupEvents();
        await refreshRomSelector();

        // Auto-load last active ROM
        const lastKey = localStorage.getItem('nesPatchTool_activeRom');
        if (lastKey) {
            try { await switchToRom(lastKey); } catch (e) { console.warn('Failed to load last ROM:', e); }
        } else {
            renderAll();
        }
    }

    // 导出到命名空间
    NS.main = {
        renderAll,
        refreshRomSelector,
        init,
    };

    // 当DOM加载完成后自动初始化
    document.addEventListener('DOMContentLoaded', init);

})();
