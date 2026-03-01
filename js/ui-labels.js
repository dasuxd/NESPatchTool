// =====================================================================
// Labels UI - 标签渲染
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Render: Labels =======================
    function renderLabels() {
        const state = NS.state;
        const saveStateToLocal = NS.storage.saveStateToLocal;
        const showConfirm = NS.confirm.showConfirm;
        const scrollToOffset = NS.uiHexViewer.scrollToOffset;
        const openLabelEditPanel = NS.uiLabelEdit.openLabelEditPanel;

        const container = document.getElementById('labelGroupList');
        container.innerHTML = '';

        // Ensure default group exists
        if (!state.labelGroups.find(g => g.id === 0)) {
            state.labelGroups.unshift({ id: 0, name: '默认分组', collapsed: false });
        }

        for (const grp of state.labelGroups) {
            const labelsInGroup = state.labels.filter(l => (l.group || 0) === grp.id);
            const grpDiv = document.createElement('div');
            grpDiv.className = 'label-group';

            const grpHdr = document.createElement('div');
            grpHdr.className = 'label-group-header';
            const collapsed = grp.collapsed ? true : false;
            grpHdr.innerHTML = `
                <span class="arrow${collapsed ? ' collapsed' : ''}">▼</span>
                <span class="group-name">${grp.name || '未命名'} (${labelsInGroup.length})</span>
                ${grp.id !== 0 ? '<button class="btn btn-sm btn-danger" title="删除分组" style="padding:1px 5px;font-size:11px">✕</button>' : ''}`;

            // Collapse
            grpHdr.querySelector('.arrow').addEventListener('click', e => {
                e.stopPropagation();
                grp.collapsed = !grp.collapsed;
                saveStateToLocal();
                renderLabels();
            });

            // Double-click to rename
            const nameSpan = grpHdr.querySelector('.group-name');
            nameSpan.addEventListener('dblclick', e => {
                e.stopPropagation();
                const input = document.createElement('input');
                input.className = 'group-name-input';
                input.value = grp.name;
                nameSpan.replaceWith(input);
                input.focus();
                input.select();
                const save = () => {
                    grp.name = input.value.trim() || '未命名';
                    saveStateToLocal();
                    renderLabels();
                };
                input.addEventListener('blur', save);
                input.addEventListener('keydown', e2 => { if (e2.key === 'Enter') save(); });
            });

            // Delete group button
            const delBtn = grpHdr.querySelector('.btn-danger');
            if (delBtn) {
                delBtn.addEventListener('click', async e => {
                    e.stopPropagation();
                    const ok = await showConfirm(`删除分组「${grp.name}」？标签将移到默认分组。`);
                    if (!ok) return;
                    // Move labels to default group
                    state.labels.forEach(l => { if (l.group === grp.id) l.group = 0; });
                    state.labelGroups = state.labelGroups.filter(g => g.id !== grp.id);
                    saveStateToLocal();
                    renderLabels();
                });
            }

            // Click header to navigate (expand/collapse)
            grpHdr.addEventListener('click', () => {
                grp.collapsed = !grp.collapsed;
                saveStateToLocal();
                renderLabels();
            });

            grpDiv.appendChild(grpHdr);

            // Body
            const body = document.createElement('div');
            body.className = 'label-group-body' + (collapsed ? ' collapsed' : '');

            for (const lbl of labelsInGroup) {
                const item = document.createElement('div');
                item.className = 'label-item';
                item.innerHTML = `
                    <span class="label-dot" style="background:${labelColorHex(lbl.color)}"></span>
                    <span class="label-name">${lbl.name || '未命名'}</span>
                    <span class="label-addr">${lbl.startOffset.toString(16).toUpperCase()} ~ ${lbl.endOffset.toString(16).toUpperCase()}</span>`;

                // Click to jump
                item.addEventListener('click', () => {
                    scrollToOffset(lbl.startOffset);
                });

                // Right-click to edit
                item.addEventListener('contextmenu', e => {
                    e.preventDefault();
                    openLabelEditPanel(lbl, e.clientX, e.clientY);
                });

                body.appendChild(item);

                // Show note if any
                if (lbl.note) {
                    const noteDiv = document.createElement('div');
                    noteDiv.className = 'label-note';
                    noteDiv.textContent = lbl.note;
                    body.appendChild(noteDiv);
                }
            }

            grpDiv.appendChild(body);
            container.appendChild(grpDiv);
        }
    }

    function labelColorHex(color) {
        switch (color) {
            case 'blue': return '#1565c0';
            case 'green': return '#2e7d32';
            case 'purple': return '#7b1fa2';
            default: return '#1565c0';
        }
    }

    // 导出到命名空间
    NS.uiLabels = {
        renderLabels,
        labelColorHex,
    };

})();
