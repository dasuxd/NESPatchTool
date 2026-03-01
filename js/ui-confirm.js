// =====================================================================
// Confirm Dialog - 确认对话框
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Confirm Dialog =======================
    let confirmResolve = null;

    function showConfirm(msg) {
        const overlay = document.getElementById('confirmOverlay');
        document.getElementById('confirmMsg').textContent = msg;
        overlay.classList.add('show');
        return new Promise(resolve => { confirmResolve = resolve; });
    }

    function onConfirmOk() {
        document.getElementById('confirmOverlay').classList.remove('show');
        if (confirmResolve) { confirmResolve(true); confirmResolve = null; }
    }

    function onConfirmCancel() {
        document.getElementById('confirmOverlay').classList.remove('show');
        if (confirmResolve) { confirmResolve(false); confirmResolve = null; }
    }

    // 导出到命名空间
    NS.confirm = {
        showConfirm,
        onConfirmOk,
        onConfirmCancel,
    };

})();
