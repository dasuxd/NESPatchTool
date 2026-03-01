// =====================================================================
// Label Edit Panel - 标签编辑面板
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Label Edit Panel =======================
    let editingLabel = null;

    function openLabelEditPanel(lbl, x, y) {
        const state = NS.state;
        const parseAddress = NS.codeParser.parseAddress;

        editingLabel = lbl;
        const panel = document.getElementById('labelEditPanel');
        document.getElementById('editLabelName').value = lbl.name || '';
        document.getElementById('editLabelStart').value = lbl.startOffset.toString(16).toUpperCase();
        document.getElementById('editLabelEnd').value = lbl.endOffset.toString(16).toUpperCase();
        document.getElementById('editLabelNote').value = lbl.note || '';

        // Color
        document.querySelectorAll('#editColorPickerRow .color-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.color === lbl.color);
        });

        // Group selector
        populateGroupSelect(document.getElementById('editLabelGroup'), lbl.group || 0);

        // Position
        panel.style.left = Math.min(x, window.innerWidth - 300) + 'px';
        panel.style.top = Math.min(y, window.innerHeight - 400) + 'px';
        panel.classList.add('show');
    }

    function closeLabelEditPanel() {
        document.getElementById('labelEditPanel').classList.remove('show');
        editingLabel = null;
    }

    function saveLabelEdit() {
        const saveStateToLocal = NS.storage.saveStateToLocal;
        const renderLabels = NS.uiLabels.renderLabels;
        const renderHexViewerRows = NS.uiHexViewer.renderHexViewerRows;
        const parseAddress = NS.codeParser.parseAddress;

        if (!editingLabel) return;
        editingLabel.name = document.getElementById('editLabelName').value.trim();
        const startAddr = parseAddress(document.getElementById('editLabelStart').value);
        const endAddr = parseAddress(document.getElementById('editLabelEnd').value);
        if (!isNaN(startAddr)) editingLabel.startOffset = startAddr;
        if (!isNaN(endAddr)) editingLabel.endOffset = endAddr;
        editingLabel.note = document.getElementById('editLabelNote').value;
        const activeColor = document.querySelector('#editColorPickerRow .color-btn.active');
        if (activeColor) editingLabel.color = activeColor.dataset.color;
        const grpSelect = document.getElementById('editLabelGroup');
        editingLabel.group = parseInt(grpSelect.value) || 0;

        saveStateToLocal();
        renderLabels();
        renderHexViewerRows();
        closeLabelEditPanel();
    }

    async function deleteLabelFromEdit() {
        const state = NS.state;
        const showConfirm = NS.confirm.showConfirm;
        const saveStateToLocal = NS.storage.saveStateToLocal;
        const renderLabels = NS.uiLabels.renderLabels;
        const renderHexViewerRows = NS.uiHexViewer.renderHexViewerRows;

        if (!editingLabel) return;
        const ok = await showConfirm(`确认删除标签「${editingLabel.name || '未命名'}」？`);
        if (!ok) return;
        state.labels = state.labels.filter(l => l.id !== editingLabel.id);
        saveStateToLocal();
        renderLabels();
        renderHexViewerRows();
        closeLabelEditPanel();
    }

    function populateGroupSelect(selectEl, selectedId) {
        const state = NS.state;
        selectEl.innerHTML = '';
        for (const g of state.labelGroups) {
            const opt = document.createElement('option');
            opt.value = g.id;
            opt.textContent = g.name || '未命名';
            if (g.id === selectedId) opt.selected = true;
            selectEl.appendChild(opt);
        }
    }

    // 导出到命名空间
    NS.uiLabelEdit = {
        openLabelEditPanel,
        closeLabelEditPanel,
        saveLabelEdit,
        deleteLabelFromEdit,
        populateGroupSelect,
    };

})();
