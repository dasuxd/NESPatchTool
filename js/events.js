// =====================================================================
// Event Handlers - 事件处理
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Event Handlers =======================
    function setupEvents() {
        const state = NS.state;
        const handleFileUpload = NS.fileOperations.handleFileUpload;
        const downloadRom = NS.fileOperations.downloadRom;
        const deleteCurrentRom = NS.fileOperations.deleteCurrentRom;
        const switchToRom = NS.fileOperations.switchToRom;
        const importIpsPatch = NS.fileOperations.importIpsPatch;
        const exportCache = NS.importExport.exportCache;
        const importCache = NS.importExport.importCache;
        const renderPatchGroups = NS.uiPatches.renderPatchGroups;
        const renderLabels = NS.uiLabels.renderLabels;
        const saveStateToLocal = NS.storage.saveStateToLocal;
        const parseAddress = NS.codeParser.parseAddress;
        const normalizePatchGroups = NS.codeParser.normalizePatchGroups;
        const scrollToOffset = NS.uiHexViewer.scrollToOffset;
        const onHexByteClick = NS.uiHexViewer.onHexByteClick;
        const onHexByteHover = NS.uiHexViewer.onHexByteHover;
        const onHexByteLeave = NS.uiHexViewer.onHexByteLeave;
        const getHexSelection = NS.uiHexViewer.getHexSelection;
        const showLabelPopup = NS.uiLabelPopup.showLabelPopup;
        const selectLabelColor = NS.uiLabelPopup.selectLabelColor;
        const confirmCreateLabel = NS.uiLabelPopup.confirmCreateLabel;
        const cancelCreateLabel = NS.uiLabelPopup.cancelCreateLabel;
        const saveLabelEdit = NS.uiLabelEdit.saveLabelEdit;
        const deleteLabelFromEdit = NS.uiLabelEdit.deleteLabelFromEdit;
        const closeLabelEditPanel = NS.uiLabelEdit.closeLabelEditPanel;
        const onConfirmOk = NS.confirm.onConfirmOk;
        const onConfirmCancel = NS.confirm.onConfirmCancel;

        // Uploads
        document.getElementById('btnUpload').addEventListener('click', () => document.getElementById('fileInput').click());
        document.getElementById('fileInput').addEventListener('change', e => {
            if (e.target.files[0]) handleFileUpload(e.target.files[0]);
            e.target.value = '';
        });

        // Download
        document.getElementById('btnDownload').addEventListener('click', downloadRom);

        // Delete ROM
        document.getElementById('btnDeleteRom').addEventListener('click', deleteCurrentRom);

        // ROM selector
        document.getElementById('romSelector').addEventListener('change', e => { if (e.target.value) switchToRom(e.target.value); });

        // Add patch group
        document.getElementById('btnAddPatchGroup').addEventListener('click', () => {
            state.patchGroups.push({
                id: state.nextPatchGroupId++,
                address: '',
                name: '',
                codeBlocks: [{ id: state.nextCodeBlockId++, code: '', enabled: true, type: 'manual', address: '', name: '' }],
                enabled: true,
                collapsed: false,
            });
            normalizePatchGroups(state.patchGroups);
            saveStateToLocal();
            renderPatchGroups();
        });

        document.getElementById('btnImportIps').addEventListener('click', () => document.getElementById('ipsInput').click());
        document.getElementById('ipsInput').addEventListener('change', e => {
            if (e.target.files[0]) importIpsPatch(e.target.files[0]);
            e.target.value = '';
        });

        // Add label group
        document.getElementById('btnAddLabelGroup').addEventListener('click', () => {
            state.labelGroups.push({
                id: state.nextLabelGroupId++,
                name: '新分组',
                collapsed: false,
            });
            saveStateToLocal();
            renderLabels();
        });

        // Goto
        document.getElementById('btnGoto').addEventListener('click', () => {
            const addr = parseAddress(document.getElementById('gotoInput').value);
            if (!isNaN(addr)) scrollToOffset(addr);
        });
        document.getElementById('gotoInput').addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                const addr = parseAddress(document.getElementById('gotoInput').value);
                if (!isNaN(addr)) scrollToOffset(addr);
            }
        });

        // Hex viewer events (delegated)
        const hexViewport = document.getElementById('hexViewport');
        hexViewport.addEventListener('click', onHexByteClick);
        hexViewport.addEventListener('mouseover', onHexByteHover);
        hexViewport.addEventListener('mouseout', onHexByteLeave);

        // Right-click to create label
        hexViewport.addEventListener('contextmenu', e => {
            e.preventDefault();
            const el = e.target.closest('.hex-byte[data-offset]');
            if (!el) return;
            const offset = parseInt(el.dataset.offset);
            if (isNaN(offset)) return;
            const hexSelection = getHexSelection();
            let start = offset, end = offset;
            if (hexSelection.start >= 0 && hexSelection.end >= 0 && offset >= hexSelection.start && offset <= hexSelection.end) {
                start = hexSelection.start;
                end = hexSelection.end;
            }
            showLabelPopup(start, end, e.clientX, e.clientY);
        });

        // Label popup colors
        document.getElementById('colorPickerRow').addEventListener('click', selectLabelColor);
        document.getElementById('editColorPickerRow').addEventListener('click', selectLabelColor);
        document.getElementById('btnConfirmLabel').addEventListener('click', confirmCreateLabel);
        document.getElementById('btnCancelLabel').addEventListener('click', cancelCreateLabel);

        // Label edit panel
        document.getElementById('btnSaveLabel').addEventListener('click', saveLabelEdit);
        document.getElementById('btnDeleteLabel').addEventListener('click', deleteLabelFromEdit);
        document.getElementById('btnCancelEditLabel').addEventListener('click', closeLabelEditPanel);

        // Confirm dialog
        document.getElementById('btnConfirmOk').addEventListener('click', onConfirmOk);
        document.getElementById('btnConfirmCancel').addEventListener('click', onConfirmCancel);

        // Section collapse
        document.querySelectorAll('.section-header[data-section]').forEach(hdr => {
            hdr.addEventListener('click', e => {
                if (e.target.closest('.btn')) return; // Don't collapse when clicking buttons
                const arrow = hdr.querySelector('.arrow');
                const body = hdr.nextElementSibling;
                if (body.classList.contains('collapsed')) {
                    body.classList.remove('collapsed');
                    arrow.classList.remove('collapsed');
                } else {
                    body.classList.add('collapsed');
                    arrow.classList.add('collapsed');
                }
            });
        });

        // Drag & drop
        document.addEventListener('dragover', e => {
            e.preventDefault();
            document.getElementById('dropOverlay').classList.add('show');
        });
        document.getElementById('dropOverlay').addEventListener('dragleave', () => {
            document.getElementById('dropOverlay').classList.remove('show');
        });
        document.addEventListener('drop', e => {
            e.preventDefault();
            document.getElementById('dropOverlay').classList.remove('show');
            const file = e.dataTransfer.files[0];
            if (file && file.name.toLowerCase().endsWith('.nes')) handleFileUpload(file);
        });

        // Close popups on outside click
        document.addEventListener('click', e => {
            const labelPopup = document.getElementById('labelPopup');
            if (labelPopup.classList.contains('show') && !labelPopup.contains(e.target) && !e.target.closest('.hex-byte')) {
                cancelCreateLabel();
            }
            const editPanel = document.getElementById('labelEditPanel');
            if (editPanel.classList.contains('show') && !editPanel.contains(e.target) && !e.target.closest('.label-item')) {
                closeLabelEditPanel();
            }
        });

        // Resize handles
        setupResizeHandle('resizeLeft', 'leftPanel', 'left');
        setupResizeHandle('resizeBankLeft', 'bankPanel', 'right');
        setupResizeHandle('resizeRight', 'rightPanel', 'right');

        // Export / Import
        document.getElementById('btnExport').addEventListener('click', exportCache);
        document.getElementById('btnImport').addEventListener('click', () => document.getElementById('importInput').click());
        document.getElementById('importInput').addEventListener('change', e => {
            if (e.target.files[0]) importCache(e.target.files[0]);
            e.target.value = '';
        });
    }

    function setupResizeHandle(handleId, panelId, side) {
        const handle = document.getElementById(handleId);
        const panel = document.getElementById(panelId);
        let startX, startWidth;
        handle.addEventListener('mousedown', e => {
            e.preventDefault();
            startX = e.clientX;
            startWidth = panel.offsetWidth;
            handle.classList.add('active');
            const onMove = ev => {
                const dx = ev.clientX - startX;
                const newWidth = side === 'left' ? startWidth + dx : startWidth - dx;
                panel.style.width = Math.max(200, newWidth) + 'px';
            };
            const onUp = () => {
                handle.classList.remove('active');
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
        });
    }

    // 导出到命名空间
    NS.events = {
        setupEvents,
    };

})();
