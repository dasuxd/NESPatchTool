// =====================================================================
// Label Popup - 标签创建弹窗
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Label Popup (Creation) =======================
    let labelPopupStart = -1, labelPopupEnd = -1;

    function showLabelPopup(startOffset, endOffset, x, y) {
        const populateGroupSelect = NS.uiLabelEdit.populateGroupSelect;

        labelPopupStart = startOffset;
        labelPopupEnd = endOffset;
        const popup = document.getElementById('labelPopup');
        document.getElementById('labelNameInput').value = '';
        document.getElementById('labelNoteInput').value = '';
        // Reset color
        document.querySelectorAll('#colorPickerRow .color-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector('#colorPickerRow .c-blue').classList.add('active');
        // Populate group selector
        populateGroupSelect(document.getElementById('labelGroupSelect'), 0);
        popup.style.left = Math.min(x, window.innerWidth - 280) + 'px';
        popup.style.top = Math.min(y, window.innerHeight - 280) + 'px';
        popup.classList.add('show');
        document.getElementById('labelNameInput').focus();
    }

    function selectLabelColor(e) {
        const btn = e.target.closest('.color-btn');
        if (!btn) return;
        const row = btn.parentElement;
        row.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }

    function confirmCreateLabel() {
        const state = NS.state;
        const saveStateToLocal = NS.storage.saveStateToLocal;
        const renderLabels = NS.uiLabels.renderLabels;
        const renderHexViewerRows = NS.uiHexViewer.renderHexViewerRows;

        const name = document.getElementById('labelNameInput').value.trim();
        const note = document.getElementById('labelNoteInput').value;
        const activeColor = document.querySelector('#colorPickerRow .color-btn.active');
        const color = activeColor ? activeColor.dataset.color : 'blue';
        const groupId = parseInt(document.getElementById('labelGroupSelect').value) || 0;

        state.labels.push({
            id: state.nextLabelId++,
            startOffset: labelPopupStart,
            endOffset: labelPopupEnd,
            color,
            name: name || '未命名',
            group: groupId,
            note: note || '',
        });
        saveStateToLocal();
        renderLabels();
        renderHexViewerRows();
        cancelCreateLabel();
    }

    function cancelCreateLabel() {
        document.getElementById('labelPopup').classList.remove('show');
    }

    // 导出到命名空间
    NS.uiLabelPopup = {
        showLabelPopup,
        selectLabelColor,
        confirmCreateLabel,
        cancelCreateLabel,
    };

})();
