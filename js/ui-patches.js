// =====================================================================
// Patch Groups UI - 补丁组渲染
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Render: Patch Groups =======================
    function renderPatchGroups() {
        const state = NS.state;
        const saveStateToLocal = NS.storage.saveStateToLocal;
        const showConfirm = NS.confirm.showConfirm;
        const renderHexViewerRows = NS.uiHexViewer.renderHexViewerRows;
        const scrollToOffset = NS.uiHexViewer.scrollToOffset;
        const resolvePatchBlocks = NS.codeParser.resolvePatchBlocks;
        const normalizePatchGroups = NS.codeParser.normalizePatchGroups;

        normalizePatchGroups(state.patchGroups);
        const resolvedBlocks = resolvePatchBlocks(state.patchGroups, { enabledOnly: false });
        const resolvedMap = new Map();
        for (const item of resolvedBlocks) {
            resolvedMap.set(item.groupId + ':' + item.codeBlockId, item);
        }

        const container = document.getElementById('patchGroupList');
        container.innerHTML = '';
        for (const pg of state.patchGroups) {
            const div = document.createElement('div');
            div.className = 'patch-group' + (pg.enabled === false ? ' disabled' : '');
            const collapsed = pg.collapsed ? true : false;

            // Header
            const hdr = document.createElement('div');
            hdr.className = 'patch-group-header';
            hdr.innerHTML = `
                <input type="checkbox" title="启用/禁用" ${pg.enabled !== false ? 'checked' : ''}>
                <span class="arrow${collapsed ? ' collapsed' : ''}">▼</span>
                <label>地址:</label>
                <input type="text" value="${pg.address || ''}" placeholder="0x..." data-pgid="${pg.id}" class="pg-addr">
                <input type="text" class="patch-group-name-input" placeholder="组名" value="${pg.name || ''}" data-pgid="${pg.id}">`;

            // Checkbox toggle
            hdr.querySelector('input[type="checkbox"]').addEventListener('change', e => {
                pg.enabled = e.target.checked;
                saveStateToLocal();
                renderPatchGroups();
                renderHexViewerRows();
            });

            // Collapse toggle
            const arrow = hdr.querySelector('.arrow');
            arrow.addEventListener('click', e => {
                e.stopPropagation();
                pg.collapsed = !pg.collapsed;
                saveStateToLocal();
                renderPatchGroups();
            });

            // Address change
            hdr.querySelector('.pg-addr').addEventListener('change', e => {
                pg.address = e.target.value.trim();
                saveStateToLocal();
                renderPatchGroups();
                renderHexViewerRows();
            });

            // Name change
            hdr.querySelector('.patch-group-name-input').addEventListener('change', e => {
                pg.name = e.target.value.trim();
                saveStateToLocal();
            });

            div.appendChild(hdr);

            // Body
            const body = document.createElement('div');
            body.className = 'patch-group-body' + (collapsed ? ' collapsed' : '');

            for (const cb of pg.codeBlocks) {
                const resolved = resolvedMap.get(pg.id + ':' + cb.id);
                const resolvedAddr = resolved && !isNaN(resolved.offset) ? resolved.offset.toString(16).toUpperCase() : '';
                const cbDiv = document.createElement('div');
                cbDiv.className = 'code-block' + (cb.enabled === false ? ' disabled' : '');
                const cbHeader = document.createElement('div');
                cbHeader.className = 'code-block-header';
                cbHeader.innerHTML = `
                    <input type="checkbox" title="启用/禁用" ${cb.enabled !== false ? 'checked' : ''}>
                    <input type="text" class="code-block-name-input" placeholder="代码块标签" value="${cb.name || ''}">
                    <select class="cb-type-select" title="地址模式">
                        <option value="manual" ${cb.type === 'manual' ? 'selected' : ''}>手写地址</option>
                        <option value="follow" ${cb.type === 'follow' ? 'selected' : ''}>地址跟随</option>
                        <option value="group" ${cb.type !== 'manual' && cb.type !== 'follow' ? 'selected' : ''}>组地址顺延</option>
                    </select>
                    <input type="text" class="cb-addr-input" placeholder="代码块地址" value="${cb.type === 'follow' ? resolvedAddr : (cb.address || '')}" ${cb.type === 'follow' ? 'readonly' : ''}>
                    <button class="btn btn-sm cb-jump" title="跳转到代码块地址">跳转</button>
                    <button class="btn btn-danger btn-sm cb-del" title="删除">✕</button>`;

                cbHeader.querySelector('input[type="checkbox"]').addEventListener('change', e => {
                    cb.enabled = e.target.checked;
                    saveStateToLocal();
                    renderPatchGroups();
                    renderHexViewerRows();
                });

                cbHeader.querySelector('.cb-del').addEventListener('click', async () => {
                    const ok = await showConfirm('确认删除此代码块？');
                    if (!ok) return;
                    pg.codeBlocks = pg.codeBlocks.filter(c => c.id !== cb.id);
                    saveStateToLocal();
                    renderPatchGroups();
                    renderHexViewerRows();
                });

                cbHeader.querySelector('.code-block-name-input').addEventListener('change', e => {
                    cb.name = e.target.value.trim();
                    saveStateToLocal();
                    renderPatchGroups();
                });

                cbHeader.querySelector('.cb-type-select').addEventListener('change', e => {
                    cb.type = e.target.value;
                    saveStateToLocal();
                    renderPatchGroups();
                    renderHexViewerRows();
                });

                cbHeader.querySelector('.cb-addr-input').addEventListener('change', e => {
                    if (cb.type === 'follow') return;
                    cb.address = e.target.value.trim();
                    saveStateToLocal();
                    renderPatchGroups();
                    renderHexViewerRows();
                });

                cbHeader.querySelector('.cb-jump').addEventListener('click', () => {
                    if (resolved && !isNaN(resolved.offset)) {
                        scrollToOffset(resolved.offset);
                    }
                });

                const ta = document.createElement('textarea');
                ta.value = cb.code || '';
                ta.placeholder = '地址 字节...\n例: 1A3F0 4C 00 80';
                ta.addEventListener('input', () => {
                    cb.code = ta.value;
                    saveStateToLocal();
                    renderHexViewerRows();
                });
                ta.addEventListener('change', () => {
                    renderPatchGroups();
                });

                cbDiv.appendChild(cbHeader);
                cbDiv.appendChild(ta);
                body.appendChild(cbDiv);
            }

            // Add code block + delete group buttons
            const addRow = document.createElement('div');
            addRow.className = 'add-btn-row';
            const addBtn = document.createElement('button');
            addBtn.className = 'btn btn-sm btn-primary';
            addBtn.textContent = '+ 代码块';
            addBtn.addEventListener('click', () => {
                pg.codeBlocks.push({ id: state.nextCodeBlockId++, code: '', enabled: true, type: 'manual', address: '', name: '' });
                saveStateToLocal();
                renderPatchGroups();
            });
            const delGrpBtn = document.createElement('button');
            delGrpBtn.className = 'btn btn-sm btn-danger';
            delGrpBtn.textContent = '删除组';
            delGrpBtn.addEventListener('click', async () => {
                const ok = await showConfirm('确认删除整个补丁组？');
                if (!ok) return;
                state.patchGroups = state.patchGroups.filter(g => g.id !== pg.id);
                saveStateToLocal();
                renderPatchGroups();
                renderHexViewerRows();
            });
            addRow.appendChild(addBtn);
            addRow.appendChild(delGrpBtn);
            body.appendChild(addRow);

            div.appendChild(body);
            container.appendChild(div);
        }
    }

    // 导出到命名空间
    NS.uiPatches = {
        renderPatchGroups,
    };

})();
