(function() {
    'use strict';

    let vfs = [];
    let activeFilePath = null;
    let selectedTreeNodes = new Set();
    let expandedDirs = new Set();
    let focusedIndex = -1;
    let anchorIndex = -1;
    let suppressTreeClick = false;
    let maxRepoSize = 10 * 1024 * 1024;
    const historyBytes = 2 * 1024 * 1024;
    
    let historyStack = [];
    let historyIndex = -1;
    let typingTimer = null;
    let dragDebounceTimer = null;
    let isPreviewMode = false;
    let currentHtmlPreviewUrl = null;
    
    const ui = {
        dropZone: document.getElementById('dropZone'),
        folderInput: document.getElementById('folderInput'),
        filesInput: document.getElementById('filesInput'),
        zipInput: document.getElementById('zipInput'),
        uploadFolderBtn: document.getElementById('uploadFolderBtn'),
        uploadFilesBtn: document.getElementById('uploadFilesBtn'),
        uploadZipBtn: document.getElementById('uploadZipBtn'),
        githubBtnToggle: document.getElementById('githubBtnToggle'),
        githubPrompt: document.getElementById('githubPrompt'),
        githubUrlInput: document.getElementById('githubUrlInput'),
        githubSubmitBtn: document.getElementById('githubSubmitBtn'),
        addFileBtn: document.getElementById('addFileBtn'),
        addFolderBtn: document.getElementById('addFolderBtn'),
        publishBtn: document.getElementById('publishBtn'),
        forkBtn: document.getElementById('forkBtn'),
        downloadDropdownBtn: document.getElementById('downloadDropdownBtn'),
        downloadZip: document.getElementById('downloadZip'),
        downloadMd: document.getElementById('downloadMd'),
        downloadCurrentFileBtn: document.getElementById('downloadCurrentFileBtn'),
        fileTree: document.getElementById('fileTree'),
        sidebar: document.getElementById('sidebar'),
        resizer: document.getElementById('sidebarResizer'),
        toggleSidebarBtn: document.getElementById('toggleSidebarBtn'),
        editorContainer: document.getElementById('editorContainer'),
        codeInput: document.getElementById('codeInput'),
        mdPreview: document.getElementById('mdPreview'),
        htmlPreview: document.getElementById('htmlPreview'),
        previewBtn: document.getElementById('previewBtn'),
        noFileScreen: document.getElementById('noFileScreen'),
        currentFilePath: document.getElementById('currentFilePath'),
        charCount: document.getElementById('charCount'),
        repoSizeText: document.getElementById('repoSizeText'),
        repoSizeProgress: document.getElementById('repoSizeProgress'),
        uuidDisplay: document.getElementById('uuid-display'),
        loadBar: document.getElementById('loadBar'),
        loadBarFill: document.getElementById('loadBarFill'),
        loadBarText: document.getElementById('loadBarText')
    };

    let loadDepth = 0;
    let storageNotice = false;

    const repoBytes = () => {
        let size = 0;
        for (const file of vfs) {
            if (!file.is_dir && file.content) size += file.content.length;
        }
        return size;
    };

    const yieldToUi = () => new Promise((resolve) => setTimeout(resolve, 0));

    const paintLoad = (label, ratio) => {
        if (!ui.loadBar) return;
        ui.loadBar.classList.add('is-active');
        ui.loadBar.setAttribute('aria-busy', 'true');
        if (ui.loadBarText) ui.loadBarText.textContent = label;
        const known = typeof ratio === 'number';
        ui.loadBar.classList.toggle('is-busy', !known);
        if (ui.loadBarFill) {
            ui.loadBarFill.style.width = known ? `${Math.min(100, Math.max(0, Math.round(ratio * 100)))}%` : '';
        }
    };

    const beginLoad = (label) => {
        loadDepth += 1;
        paintLoad(label, null);
    };

    const updateLoad = (ratio, label) => {
        if (loadDepth > 0) paintLoad(label, ratio);
    };

    const endLoad = () => {
        loadDepth = Math.max(0, loadDepth - 1);
        if (loadDepth === 0 && ui.loadBar) {
            ui.loadBar.classList.remove('is-active', 'is-busy');
            ui.loadBar.setAttribute('aria-busy', 'false');
        }
    };

    const saveStateToHistory = () => {
        if (window.IS_READONLY) return;
        if (storageNotice && repoBytes() > historyBytes) {
            checkTotalSize();
            return;
        }
        const state = {
            vfs: JSON.parse(JSON.stringify(vfs)),
            activeFilePath,
            selected: Array.from(selectedTreeNodes),
            expanded: Array.from(expandedDirs),
            cursor: document.activeElement === ui.codeInput ? 
                    { start: ui.codeInput.selectionStart, end: ui.codeInput.selectionEnd } : null
        };
        
        if (historyIndex < historyStack.length - 1) historyStack = historyStack.slice(0, historyIndex + 1);
        historyStack.push(state);
        if (historyStack.length > 50) historyStack.shift();
        else historyIndex++;
        persistState();
    };

    const restoreHistoryState = (index) => {
        if (index < 0 || index >= historyStack.length) return;
        const state = historyStack[index];
        vfs = JSON.parse(JSON.stringify(state.vfs));
        activeFilePath = state.activeFilePath;
        selectedTreeNodes = new Set(state.selected);
        expandedDirs = new Set(state.expanded);
        
        renderTree();
        if (activeFilePath) {
            const f = vfs.find(x => x.path === activeFilePath);
            if (f && !f.is_dir) {
                ui.codeInput.dataset.filename = f.path || '';
                ui.codeInput.value = f.content || '';
                ui.codeInput.dispatchEvent(new Event('input'));
                updateCurrentFilePathUI(f.path);
                if (isPreviewMode) {
                    const fileType = getFileTypeByContent(f.path, f.content);
                    if (fileType) renderPreview(f, fileType);
                } else if (state.cursor) {
                    ui.codeInput.focus();
                    ui.codeInput.setSelectionRange(state.cursor.start, state.cursor.end);
                }
            } else {
                showNoFile();
            }
        } else {
            showNoFile();
        }
        persistState();
    };

    const performUndo = () => { if (historyIndex > 0) { historyIndex--; restoreHistoryState(historyIndex); } };
    const performRedo = () => { if (historyIndex < historyStack.length - 1) { historyIndex++; restoreHistoryState(historyIndex); } };

    const init = () => {
        const rawData = document.getElementById('repo-data').textContent;
        const injectedData = JSON.parse(rawData || '[]');

        if (window.IS_READONLY) {
            vfs = injectedData;
            expandedDirs.clear();
            renderTree();
        } else {
            const saved = localStorage.getItem('toadcode_vfs');
            if (saved && injectedData.length === 0) {
                try { vfs = JSON.parse(saved); } catch (e) { vfs = []; }
            } else {
                vfs = injectedData;
            }
            expandedDirs.clear();
            saveStateToHistory(); 
            renderTree();
            bindEditEvents();
        }

        checkTotalSize();
        
        const pathParts = window.location.pathname.split('/').filter(Boolean);
        if (pathParts.length > 2 && window.IS_READONLY) {
            const targetPath = pathParts.slice(2).join('/');
            const targetFile = vfs.find(f => f.path === targetPath);
            if (targetFile && !targetFile.is_dir) {
                openFile(targetPath);
                const dirs = targetPath.split('/');
                let current = '';
                for(let i=0; i<dirs.length-1; i++) {
                    current += dirs[i] + '/';
                    expandedDirs.add(current);
                }
                renderTree();
            }
        } else if (vfs.length > 0) {
            const files = vfs.filter(f => !f.is_dir).sort((a,b) => a.path.localeCompare(b.path));
            if (files.length > 0) openFile(files[0].path);
        }

        bindGlobalEvents();
        bindResizer();
        bindLassoSelection();
    };

    const persistState = () => {
        if (window.IS_READONLY) return;
        if (storageNotice && repoBytes() > historyBytes) {
            checkTotalSize();
            return;
        }
        try {
            localStorage.setItem('toadcode_vfs', JSON.stringify(vfs));
            storageNotice = false;
        } catch (error) {
            if (!storageNotice) {
                storageNotice = true;
                showNotification('Browser storage is full. This tab keeps the repository until you reload.', true);
            }
        }
        checkTotalSize();
    };

    const updateCurrentFilePathUI = (path) => {
        ui.currentFilePath.innerHTML = `<i class="bi bi-file-code me-1"></i> ${path}`;
        ui.downloadCurrentFileBtn.classList.remove('d-none');
        if (window.IS_READONLY && window.CODE_ID) {
            window.history.replaceState(null, '', `/toadcode/${window.CODE_ID}/${path}`);
        }
    };

    const showNoFile = () => {
        ui.editorContainer.classList.add('d-none');
        ui.mdPreview.classList.add('d-none');
        ui.htmlPreview.classList.add('d-none');
        ui.noFileScreen.style.display = 'flex';
        ui.currentFilePath.innerHTML = `<i class="bi bi-terminal me-1"></i> Ready`;
        ui.downloadCurrentFileBtn.classList.add('d-none');
        ui.codeInput.dataset.filename = '';
        ui.codeInput.value = '';
        ui.codeInput.dispatchEvent(new Event('input')); 
        ui.charCount.textContent = '0 characters';
        activeFilePath = null;
    };

    const isTextContent = async (fileBlob) => {
        const buffer = await fileBlob.slice(0, 8192).arrayBuffer();
        const view = new Uint8Array(buffer);
        for (let i = 0; i < view.length; i++) if (view[i] === 0) return false;
        return true;
    };

    const hoistRoot = (files) => {
        if (files.length <= 1) return files;
        const firstParts = files[0].path.split('/');
        if (firstParts.length === 1) return files; 
        const rootDir = firstParts[0] + '/';
        const allMatch = files.every(f => f.path.startsWith(rootDir));
        if (allMatch) {
            files.forEach(f => f.path = f.path.substring(rootDir.length));
            return hoistRoot(files.filter(f => f.path.length > 0)); 
        }
        return files;
    };

    const processFiles = async (entries) => {
        if (!entries.length) return false;
        beginLoad('Reading');
        const newFiles = [];
        let ignoredCount = 0;
        let added = 0;
        const total = entries.length;
        try {
            for (let index = 0; index < entries.length; index++) {
                const entry = entries[index];
                if (entry.is_dir) {
                    newFiles.push({ path: entry.path.endsWith('/') ? entry.path : entry.path + '/', is_dir: true, content: '' });
                } else {
                    const room = maxRepoSize - repoBytes() - added;
                    const size = entry.file && entry.file.size ? entry.file.size : 0;
                    if (size > room) {
                        if (!(await isTextContent(entry.file))) {
                            ignoredCount++;
                        } else {
                            showNotification('Repository is larger than 10 MB.', true);
                            return false;
                        }
                    } else if (await isTextContent(entry.file)) {
                        const content = await entry.file.text();
                        if (content.length > room) {
                            showNotification('Repository is larger than 10 MB.', true);
                            return false;
                        }
                        added += content.length;
                        newFiles.push({ path: entry.path, is_dir: false, content });
                    } else {
                        ignoredCount++;
                    }
                }
                if (index % 8 === 0) {
                    updateLoad((index + 1) / total, `Reading ${index + 1} / ${total}`);
                    await yieldToUi();
                }
            }

            if (newFiles.length === 0) {
                showNotification('No valid files found to upload.', true);
                return false;
            }

            const rooted = hoistRoot(newFiles);
            rooted.forEach(nf => {
                const existing = vfs.findIndex(f => f.path === nf.path);
                if (existing >= 0) vfs[existing] = nf;
                else vfs.push(nf);
            });
            updateLoad(1, 'Opening');
            await yieldToUi();
            renderTree();
            updateLoad(1, 'Saving');
            await yieldToUi();
            saveStateToHistory();
            if (ignoredCount > 0) showNotification(`Ignored ${ignoredCount} binary files.`);
            return true;
        } finally {
            endLoad();
        }
    };

    const readAllEntries = (reader) => new Promise((resolve) => {
        const all = [];
        const readBatch = () => {
            reader.readEntries((batch) => {
                if (!batch.length) resolve(all);
                else {
                    all.push(...batch);
                    readBatch();
                }
            });
        };
        readBatch();
    });

    const traverseFileTree = async (item, path = '') => {
        let entries = [];
        if (item.isFile) {
            const file = await new Promise(resolve => item.file(resolve));
            if (file.name.endsWith('.zip') || file.type === 'application/zip') {
                await handleZipBlob(file); 
            } else {
                entries.push({ path: path + file.name, is_dir: false, file });
            }
        } else if (item.isDirectory) {
            entries.push({ path: path + item.name + '/', is_dir: true });
            const childEntries = await readAllEntries(item.createReader());
            for (let i = 0; i < childEntries.length; i++) {
                entries.push(...await traverseFileTree(childEntries[i], path + item.name + '/'));
                if (i % 24 === 0) {
                    updateLoad(null, 'Scanning');
                    await yieldToUi();
                }
            }
        }
        return entries;
    };

    const handleZipBlob = async (blob, targetSubpath = '') => {
        beginLoad('Unpacking');
        try {
            const zip = await JSZip.loadAsync(blob);
            const entries = [];
            const rootFolders = new Set();
            const names = Object.keys(zip.files);
            for (const p of names) {
                const parts = p.split('/');
                if (parts.length > 1) rootFolders.add(parts[0]);
            }
            let rootPrefix = rootFolders.size === 1 ? Array.from(rootFolders)[0] + '/' : '';
            if (targetSubpath && !targetSubpath.endsWith('/')) targetSubpath += '/';

            for (let index = 0; index < names.length; index++) {
                const p = names[index];
                let relativePath = p;
                if (rootPrefix && relativePath.startsWith(rootPrefix)) {
                    relativePath = relativePath.substring(rootPrefix.length);
                }
                if (targetSubpath) {
                    if (!relativePath.startsWith(targetSubpath)) continue;
                    relativePath = relativePath.substring(targetSubpath.length);
                }
                if (!relativePath) continue;

                const zipObj = zip.files[p];
                if (zipObj.dir) {
                    entries.push({ path: relativePath, is_dir: true });
                } else {
                    const fileBlob = await zipObj.async("blob");
                    entries.push({ path: relativePath, is_dir: false, file: fileBlob });
                }
                if (index % 8 === 0) {
                    updateLoad((index + 1) / names.length, `Unpacking ${index + 1} / ${names.length}`);
                    await yieldToUi();
                }
            }
            if (entries.length > 0) return await processFiles(entries);
            showNotification("Folder/subpath not found or empty in ZIP.", true);
            return false;
        } catch (e) {
            showNotification('Failed to parse ZIP file', true);
            return false;
        } finally {
            endLoad();
        }
    };

    const parseRepoUrl = (url) => {
        let zipUrl = ''; let subpath = '';
        url = url.trim().replace(/\/$/, '');

        let ghMatch = url.match(/github\.com\/([^\/]+)\/([^\/]+)(?:\/tree\/([^\/]+)\/?(.*))?/);
        if (ghMatch) {
            const [, owner, repo, branch, path] = ghMatch;
            zipUrl = `https://api.github.com/repos/${owner}/${repo}/zipball/${branch || ''}`;
            subpath = path || '';
            return { zipUrl, subpath };
        }

        return null;
    };

    const buildTreeData = () => {
        const root = { name: '', children: {}, isDir: true, path: '' };
        vfs.forEach(file => {
            const parts = file.path.split('/').filter(Boolean);
            let current = root;
            parts.forEach((part, i) => {
                const isLast = i === parts.length - 1;
                const isDir = !isLast || file.is_dir;
                if (!current.children[part]) {
                    current.children[part] = {
                        name: part,
                        path: parts.slice(0, i + 1).join('/') + (isDir ? '/' : ''),
                        isDir: isDir,
                        children: {}
                    };
                }
                current = current.children[part];
            });
        });
        return root;
    };

    const CONVERT_SOURCE = { json: 'json', yml: 'yaml', yaml: 'yaml', toml: 'toml' };
    const CONVERT_TARGETS = [
        { formular: 'json', ext: 'json', label: 'JSON' },
        { formular: 'yaml', ext: 'yml', label: 'YML' },
        { formular: 'toml', ext: 'toml', label: 'TOML' },
    ];
    let convertingPath = null;
    let convertMenu = null;
    let convertMenuPath = null;

    const closeConvertMenu = () => {
        convertMenu?.remove();
        convertMenu = null;
        convertMenuPath = null;
    };

    const paintConverting = (path) => {
        ui.fileTree?.querySelectorAll('.tree-item').forEach((row) => {
            const on = Boolean(path) && row.dataset.path === path;
            row.classList.toggle('is-converting', on);
            row.querySelector('.convert-btn')?.classList.toggle('is-converting', on);
        });
    };

    const readDetail = async (response) => {
        try {
            const body = await response.json();
            if (typeof body.detail === 'string' && body.detail) return body.detail;
        } catch (error) {
            /* formular answered with an empty or non-JSON body */
        }
        return `Conversion failed (${response.status}).`;
    };

    const placeConvertMenu = (menu, button) => {
        const rect = button.getBoundingClientRect();
        let left = rect.left;
        if (left + menu.offsetWidth > window.innerWidth - 8) left = window.innerWidth - menu.offsetWidth - 8;
        let top = rect.bottom + 4;
        if (top + menu.offsetHeight > window.innerHeight - 8) top = Math.max(8, rect.top - menu.offsetHeight - 4);
        menu.style.left = `${Math.max(8, left)}px`;
        menu.style.top = `${top}px`;
    };

    const openConvertMenu = (button, path) => {
        if (convertingPath) return;
        if (convertMenu && convertMenuPath === path) {
            closeConvertMenu();
            return;
        }
        closeConvertMenu();
        const filename = path.split('/').pop();
        const dot = filename.lastIndexOf('.');
        const source = dot > 0 ? CONVERT_SOURCE[filename.slice(dot + 1).toLowerCase()] : '';
        if (!source) return;
        const menu = document.createElement('div');
        menu.className = 'convert-menu dropdown-menu-transparent show border custom-font';
        menu.setAttribute('role', 'menu');
        CONVERT_TARGETS.filter((target) => target.formular !== source).forEach((target) => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'convert-menu-item';
            item.setAttribute('role', 'menuitem');
            item.textContent = target.label;
            item.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                closeConvertMenu();
                convertFile(path, target);
            });
            menu.appendChild(item);
        });
        document.body.appendChild(menu);
        placeConvertMenu(menu, button);
        convertMenu = menu;
        convertMenuPath = path;
    };

    const convertFile = async (path, target) => {
        if (convertingPath || window.IS_READONLY) return;
        const file = vfs.find((entry) => entry.path === path && !entry.is_dir);
        if (!file) return;
        const filename = path.split('/').pop();
        const dot = filename.lastIndexOf('.');
        if (dot <= 0) return;
        const stem = filename.slice(0, dot);
        const parent = path.slice(0, path.length - filename.length);
        const newPath = `${parent}${stem}.${target.ext}`;
        if (vfs.some((entry) => entry.path === newPath)) {
            showNotification(`Name '${stem}.${target.ext}' already exists here!`, true);
            return;
        }
        if (typingTimer) {
            clearTimeout(typingTimer);
            typingTimer = null;
            saveStateToHistory();
        }
        if (activeFilePath === path && ui.codeInput) file.content = ui.codeInput.value;
        const wasActive = activeFilePath === path;
        convertingPath = path;
        paintConverting(path);
        beginLoad('Converting');
        try {
            await yieldToUi();
            const body = new FormData();
            body.append('files', new Blob([file.content ?? ''], { type: 'application/octet-stream' }), filename);
            const uploaded = await fetch('/formular/api/files', { method: 'POST', body });
            if (!uploaded.ok) throw new Error(await readDetail(uploaded));
            const created = await uploaded.json();
            const stored = created.files && created.files[0];
            if (!stored || stored.error || !stored.id) throw new Error((stored && stored.error) || 'Conversion failed.');
            const converted = await fetch(`/formular/api/files/${stored.id}/conversions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ to: target.formular }),
            });
            if (!converted.ok) throw new Error(await readDetail(converted));
            const text = await converted.text();
            file.path = newPath;
            file.content = text;
            if (selectedTreeNodes.has(path)) {
                selectedTreeNodes.delete(path);
                selectedTreeNodes.add(newPath);
            }
            if (wasActive) activeFilePath = newPath;
            saveStateToHistory();
            convertingPath = null;
            renderTree();
            if (wasActive) {
                openFile(newPath);
                clearTimeout(typingTimer);
                typingTimer = null;
            }
            checkTotalSize();
        } catch (error) {
            const message = error && error.message ? error.message : 'Conversion failed.';
            showNotification(message === 'Failed to fetch' ? 'Conversion failed.' : message, true);
        } finally {
            convertingPath = null;
            endLoad();
            paintConverting(null);
        }
    };

    const renderTree = () => {
        closeConvertMenu();
        if (vfs.length === 0 && window.IS_READONLY) {
            ui.sidebar.classList.add('d-none');
            ui.resizer.classList.add('d-none');
            ui.toggleSidebarBtn.classList.add('d-none');
            return;
        }
        
        ui.toggleSidebarBtn.classList.remove('d-none');
        if (!ui.sidebar.classList.contains('collapsed')) {
            ui.sidebar.classList.remove('d-none');
            ui.sidebar.classList.add('d-flex');
            ui.resizer.classList.remove('d-none');
        }
        
        const root = buildTreeData();
        ui.fileTree.innerHTML = '';
        const renderList = [];
        
        const flattenNode = (node, indent = 0) => {
            const sortedKeys = Object.keys(node.children).sort((a,b) => {
                const aIsDir = node.children[a].isDir;
                const bIsDir = node.children[b].isDir;
                if (aIsDir && !bIsDir) return -1;
                if (!aIsDir && bIsDir) return 1;
                return a.localeCompare(b);
            });

            sortedKeys.forEach(key => {
                const child = node.children[key];
                renderList.push({ child, indent });
                if (child.isDir && expandedDirs.has(child.path)) flattenNode(child, indent + 1);
            });
        };
        
        flattenNode(root);

        renderList.forEach((item, index) => {
            const { child, indent } = item;
            const div = document.createElement('div');
            div.className = `tree-item d-flex align-items-center flex-nowrap ${child.path === activeFilePath && !child.isDir ? 'active' : ''}`;
            div.style.paddingLeft = `${indent * 15 + 10}px`;
            div.dataset.path = child.path;
            div.dataset.isdir = child.isDir;
            div.dataset.index = index;
            
            if (selectedTreeNodes.has(child.path)) div.classList.add('selected');
            if (focusedIndex === index) div.classList.add('focused-item');
            const fileExt = !child.isDir && child.name.lastIndexOf('.') > 0
                ? child.name.slice(child.name.lastIndexOf('.') + 1).toLowerCase()
                : '';
            const canConvert = Boolean(CONVERT_SOURCE[fileExt]);
            if (child.path === convertingPath) div.classList.add('is-converting');

            const icon = child.isDir ? (expandedDirs.has(child.path) ? 'bi-folder2-open' : 'bi-folder-fill') : 'bi-file-earmark-code';
            const caret = child.isDir ? `<i class="bi ${expandedDirs.has(child.path) ? 'bi-caret-down-fill' : 'bi-caret-right-fill'} me-1 flex-shrink-0" style="font-size:0.7rem;"></i>` : `<span class="me-3 flex-shrink-0"></span>`;
            
            let html = `${caret}<i class="bi ${icon} me-2 tree-icon flex-shrink-0"></i><span class="tree-name text-truncate flex-grow-1">${child.name}</span>`;
            
            if (!window.IS_READONLY) {
                const convertBtn = canConvert
                    ? `<i class="bi bi-arrow-repeat convert-btn action-icon-btn${child.path === convertingPath ? ' is-converting' : ''}" title="Convert"></i>`
                    : '';
                html += `<div class="tree-actions ms-2 flex-shrink-0 d-flex align-items-center">
                            ${convertBtn}
                            <i class="bi bi-pencil rename-btn action-icon-btn${canConvert ? ' ms-2' : ''}" title="Rename"></i>
                            <i class="bi bi-trash delete-btn ms-2 text-danger action-icon-btn" title="Delete"></i>
                         </div>`;
            }
            div.innerHTML = html;
            ui.fileTree.appendChild(div);
        });
        
        bindTreeEvents();
    };

    const bindTreeEvents = () => {
        const items = Array.from(ui.fileTree.querySelectorAll('.tree-item'));
        
        items.forEach((item, index) => {
            item.addEventListener('click', (e) => {
                if (suppressTreeClick) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                e.stopPropagation();
                if (e.target.closest('.convert-btn, .rename-btn, .delete-btn, .inline-edit-input')) return;
                
                const path = item.dataset.path;
                const isDir = item.dataset.isdir === 'true';

                if (isDir && e.target.closest('.bi-caret-down-fill, .bi-caret-right-fill, .bi-folder-fill, .bi-folder2-open')) {
                    if (expandedDirs.has(path)) expandedDirs.delete(path);
                    else expandedDirs.add(path);
                    saveStateToHistory();
                    renderTree();
                    return;
                }

                if (e.shiftKey && anchorIndex !== -1) {
                    const start = Math.min(anchorIndex, index);
                    const end = Math.max(anchorIndex, index);
                    selectedTreeNodes.clear();
                    for (let i = start; i <= end; i++) selectedTreeNodes.add(items[i].dataset.path);
                } else if (e.ctrlKey || e.metaKey) {
                    anchorIndex = index;
                    if (selectedTreeNodes.has(path)) selectedTreeNodes.delete(path);
                    else selectedTreeNodes.add(path);
                } else {
                    anchorIndex = index;
                    selectedTreeNodes.clear();
                    selectedTreeNodes.add(path);
                    if (!isDir) openFile(path);
                }
                
                focusedIndex = index;
                renderTree();
            });

            if (!window.IS_READONLY) {
                const convertBtn = item.querySelector('.convert-btn');
                const renameBtn = item.querySelector('.rename-btn');
                const deleteBtn = item.querySelector('.delete-btn');

                if (convertBtn) convertBtn.addEventListener('click', (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    openConvertMenu(convertBtn, item.dataset.path);
                });
                if (renameBtn) renameBtn.addEventListener('click', () => initiateRenameInline(item));
                if (deleteBtn) deleteBtn.addEventListener('click', () => {
                    const pathToDelete = item.dataset.path;
                    vfs = vfs.filter(f => !f.path.startsWith(pathToDelete));
                    if (activeFilePath?.startsWith(pathToDelete)) showNoFile();
                    selectedTreeNodes.delete(pathToDelete);
                    saveStateToHistory();
                    renderTree();
                });

                item.draggable = true;
                item.addEventListener('dragstart', (e) => {
                    if (e.target.closest('input')) { e.preventDefault(); return; }
                    if (!selectedTreeNodes.has(item.dataset.path)) {
                        selectedTreeNodes.clear();
                        selectedTreeNodes.add(item.dataset.path);
                    }
                    e.dataTransfer.setData('text/plain', JSON.stringify([...selectedTreeNodes]));
                });
                item.addEventListener('dragover', (e) => {
                    if (!e.dataTransfer.types.includes('Files')) {
                        e.preventDefault();
                        item.classList.add('drag-hover');
                    }
                });
                item.addEventListener('dragleave', () => item.classList.remove('drag-hover'));
                item.addEventListener('drop', (e) => {
                    if (e.dataTransfer.types.includes('Files')) return;
                    e.preventDefault(); e.stopPropagation();
                    item.classList.remove('drag-hover');
                    
                    let targetDir = item.dataset.isdir === 'true' ? item.dataset.path : item.dataset.path.split('/').slice(0,-1).join('/') + '/';
                    if (targetDir === '/') targetDir = '';
                    
                    const pathsToMove = JSON.parse(e.dataTransfer.getData('text/plain') || '[]');
                    pathsToMove.forEach(oldPath => {
                        const name = oldPath.split('/').filter(Boolean).pop();
                        const newPath = oldPath.endsWith('/') ? `${targetDir}${name}/` : `${targetDir}${name}`;
                        if (oldPath !== newPath && !newPath.startsWith(oldPath)) renamePath(oldPath, newPath);
                    });
                    selectedTreeNodes.clear();
                    saveStateToHistory();
                    renderTree();
                });

                let touchTimer = null;
                let isTouchDragging = false;
                let ghostEl = null;

                item.addEventListener('touchstart', (e) => {
                    if (e.target.closest('input') || e.target.closest('.action-icon-btn')) return;
                    touchTimer = setTimeout(() => {
                        isTouchDragging = true;
                        ghostEl = item.cloneNode(true);
                        ghostEl.style.position = 'fixed';
                        ghostEl.style.opacity = '0.5';
                        ghostEl.style.pointerEvents = 'none';
                        ghostEl.style.zIndex = '9999';
                        ghostEl.style.width = item.offsetWidth + 'px';
                        document.body.appendChild(ghostEl);
                        
                        if (!selectedTreeNodes.has(item.dataset.path)) {
                            selectedTreeNodes.clear();
                            selectedTreeNodes.add(item.dataset.path);
                            renderTree();
                        }
                    }, 500);
                }, { passive: true });

                item.addEventListener('touchmove', (e) => {
                    if (!isTouchDragging) { clearTimeout(touchTimer); return; }
                    e.preventDefault();
                    const touch = e.touches[0];
                    ghostEl.style.left = touch.clientX + 10 + 'px';
                    ghostEl.style.top = touch.clientY + 10 + 'px';
                    
                    const targetEl = document.elementFromPoint(touch.clientX, touch.clientY);
                    const dropItem = targetEl?.closest('.tree-item');
                    ui.fileTree.querySelectorAll('.tree-item').forEach(i => i.classList.remove('drag-hover'));
                    if (dropItem) dropItem.classList.add('drag-hover');
                }, { passive: false });

                item.addEventListener('touchend', (e) => {
                    clearTimeout(touchTimer);
                    if (isTouchDragging) {
                        isTouchDragging = false;
                        if (ghostEl) ghostEl.remove();
                        const touch = e.changedTouches[0];
                        const targetEl = document.elementFromPoint(touch.clientX, touch.clientY);
                        const dropItem = targetEl?.closest('.tree-item');
                        ui.fileTree.querySelectorAll('.tree-item').forEach(i => i.classList.remove('drag-hover'));
                        
                        if (dropItem) {
                            let targetDir = dropItem.dataset.isdir === 'true' ? dropItem.dataset.path : dropItem.dataset.path.split('/').slice(0,-1).join('/') + '/';
                            if (targetDir === '/') targetDir = '';
                            
                            const pathsToMove = Array.from(selectedTreeNodes);
                            pathsToMove.forEach(oldPath => {
                                const name = oldPath.split('/').filter(Boolean).pop();
                                const newPath = oldPath.endsWith('/') ? `${targetDir}${name}/` : `${targetDir}${name}`;
                                if (oldPath !== newPath && !newPath.startsWith(oldPath)) renamePath(oldPath, newPath);
                            });
                            selectedTreeNodes.clear();
                            saveStateToHistory();
                            renderTree();
                        }
                    }
                });
            }
        });
    };

    const bindLassoSelection = () => {
        let isLassoing = false;
        let lassoBox = null;
        let startX, startY;
        let lassoToken = 0;
        let blockClickToken = 0;
        let blockClickTimer = null;

        const startLasso = (clientX, clientY, e) => {
            if (e.target.closest('.tree-item')) return;
            isLassoing = true;
            lassoToken += 1;
            blockClickToken = lassoToken;
            suppressTreeClick = true;
            startX = clientX;
            startY = clientY + ui.fileTree.scrollTop;
            
            lassoBox = document.createElement('div');
            lassoBox.className = 'lasso-selection';
            ui.fileTree.appendChild(lassoBox);
            
            if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
                selectedTreeNodes.clear();
                focusedIndex = -1;
                Array.from(ui.fileTree.querySelectorAll('.tree-item.selected, .tree-item.focused-item')).forEach(i => {
                    i.classList.remove('selected', 'focused-item');
                });
            }
        };

        ui.fileTree.addEventListener('mousedown', (e) => startLasso(e.clientX, e.clientY, e));
        ui.fileTree.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) startLasso(e.touches[0].clientX, e.touches[0].clientY, e);
        }, { passive: true });

        const moveLasso = (clientX, clientY, e) => {
            if (!isLassoing) return;
            const currentX = clientX;
            const currentY = clientY + ui.fileTree.scrollTop;
            const left = Math.min(startX, currentX);
            const top = Math.min(startY, currentY);
            const width = Math.abs(currentX - startX);
            const height = Math.abs(currentY - startY);
            
            const treeRect = ui.fileTree.getBoundingClientRect();
            lassoBox.style.left = (left - treeRect.left) + 'px';
            lassoBox.style.top = (top - treeRect.top) + 'px';
            lassoBox.style.width = width + 'px';
            lassoBox.style.height = height + 'px';
            
            const items = Array.from(ui.fileTree.querySelectorAll('.tree-item'));
            items.forEach(item => {
                const rect = item.getBoundingClientRect();
                const itemTop = rect.top + ui.fileTree.scrollTop;
                const itemBottom = itemTop + rect.height;
                const itemLeft = rect.left;
                const itemRight = rect.right;
                
                const intersect = !(itemRight < left || itemLeft > left + width || itemBottom < top || itemTop > top + height);
                if (intersect) {
                    selectedTreeNodes.add(item.dataset.path);
                    item.classList.add('selected');
                } else if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
                    selectedTreeNodes.delete(item.dataset.path);
                    item.classList.remove('selected');
                }
            });
        };

        document.addEventListener('mousemove', (e) => {
            if (!e.buttons) return;
            moveLasso(e.clientX, e.clientY, e);
        });
        document.addEventListener('touchmove', (e) => {
            if (isLassoing) {
                moveLasso(e.touches[0].clientX, e.touches[0].clientY, e);
                e.preventDefault(); 
            }
        }, { passive: false });

        const endLasso = () => {
            if (!isLassoing) return;
            isLassoing = false;
            const kept = Array.from(selectedTreeNodes);
            const moved = lassoBox && ((parseFloat(lassoBox.style.width) || 0) > 0 || (parseFloat(lassoBox.style.height) || 0) > 0);
            const token = lassoToken;
            if (!moved) {
                blockClickToken = 0;
                suppressTreeClick = false;
                clearTimeout(blockClickTimer);
            } else {
                suppressTreeClick = true;
                clearTimeout(blockClickTimer);
                blockClickTimer = setTimeout(() => {
                    if (blockClickToken !== token) return;
                    blockClickToken = 0;
                    suppressTreeClick = false;
                }, 400);
            }
            if (lassoBox) {
                lassoBox.remove();
                lassoBox = null;
            }
            if (!moved) return;
            setTimeout(() => {
                if (token !== lassoToken) return;
                selectedTreeNodes = new Set(kept);
                ui.fileTree.querySelectorAll('.tree-item').forEach((item) => {
                    item.classList.toggle('selected', selectedTreeNodes.has(item.dataset.path));
                });
            }, 0);
        };

        document.addEventListener('pointerup', endLasso, true);
        document.addEventListener('pointercancel', endLasso, true);
        document.addEventListener('mouseup', endLasso, true);
        document.addEventListener('touchend', endLasso, true);
        document.addEventListener('click', (e) => {
            if (!suppressTreeClick || blockClickToken === 0) return;
            e.preventDefault();
            e.stopPropagation();
            blockClickToken = 0;
            clearTimeout(blockClickTimer);
            setTimeout(() => { suppressTreeClick = false; }, 0);
        }, true);
    };

    const initiateRenameInline = (itemEl) => {
        const oldPath = itemEl.dataset.path;
        const isDir = itemEl.dataset.isdir === 'true';
        const nameSpan = itemEl.querySelector('.tree-name');
        const originalName = nameSpan.textContent;
        const parentDir = oldPath.split('/').slice(0, oldPath.endsWith('/') ? -2 : -1).join('/') + (oldPath.includes('/') ? '/' : '');
        
        const input = document.createElement('input');
        input.type = 'text';
        input.value = originalName;
        input.className = 'inline-edit-input form-control form-control-sm text-white border-secondary p-0 px-1 ms-1 custom-font flex-grow-1';
        input.style.height = '20px';
        input.style.minWidth = '50px';
        
        nameSpan.replaceWith(input);
        input.focus();
        input.setSelectionRange(0, originalName.lastIndexOf('.') > 0 && !isDir ? originalName.lastIndexOf('.') : originalName.length);

        const commit = () => {
            if (input.dataset.committed) return;
            input.dataset.committed = 'true';
            let newName = input.value.trim();
            if (newName && newName !== originalName) {
                const newPath = parentDir + newName + (isDir ? '/' : '');
                if (vfs.some(f => f.path === newPath)) {
                    showNotification(`Name '${newName}' already exists here!`, true);
                } else {
                    renamePath(oldPath, newPath);
                    saveStateToHistory();
                }
            }
            renderTree();
        };

        const checkDupe = () => {
            let val = input.value.trim();
            if(val !== originalName && vfs.some(f => f.path === parentDir + val + (isDir ? '/' : ''))) input.style.borderColor = 'red';
            else input.style.borderColor = '';
        };

        input.addEventListener('input', checkDupe);
        input.addEventListener('blur', commit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                if(input.style.borderColor === 'red') e.preventDefault();
                else commit();
            }
            if (e.key === 'Escape') { input.dataset.committed = 'true'; renderTree(); }
        });
    };

    const initiateCreateInline = (isDir) => {
        let parentDir = '';
        if (selectedTreeNodes.size > 0) {
            const sel = Array.from(selectedTreeNodes)[0];
            parentDir = sel.endsWith('/') ? sel : sel.split('/').slice(0, -1).join('/') + (sel.includes('/') ? '/' : '');
        }

        const div = document.createElement('div');
        div.className = 'tree-item d-flex align-items-center flex-nowrap ps-4';
        div.innerHTML = `<i class="bi ${isDir ? 'bi-folder' : 'bi-file-earmark-code'} me-2 tree-icon flex-shrink-0"></i>`;
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'inline-edit-input form-control form-control-sm text-white border-secondary p-0 px-1 custom-font flex-grow-1';
        input.style.height = '20px';
        input.placeholder = isDir ? 'Folder Name' : 'File Name';
        div.appendChild(input);

        if (ui.fileTree.firstChild) ui.fileTree.insertBefore(div, ui.fileTree.firstChild);
        else ui.fileTree.appendChild(div);
        
        input.focus();

        const commit = () => {
            if (input.dataset.committed) return;
            input.dataset.committed = 'true';
            let newName = input.value.trim();
            if (newName) {
                const fullPath = parentDir + newName + (isDir ? '/' : '');
                if (vfs.some(f => f.path === fullPath)) {
                    showNotification(`Name '${newName}' already exists here!`, true);
                } else {
                    vfs.push({ path: fullPath, is_dir: isDir, content: '' });
                    if (isDir) expandedDirs.add(fullPath);
                    saveStateToHistory();
                    if (!isDir) openFile(fullPath);
                }
            }
            renderTree();
        };

        const checkDupe = () => {
            let val = input.value.trim();
            if(val && vfs.some(f => f.path === parentDir + val + (isDir ? '/' : ''))) input.style.borderColor = 'red';
            else input.style.borderColor = '';
        };

        input.addEventListener('input', checkDupe);
        input.addEventListener('blur', commit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                if(input.style.borderColor === 'red') e.preventDefault();
                else commit();
            }
            if (e.key === 'Escape') { input.dataset.committed = 'true'; renderTree(); }
        });
    };

    const renamePath = (oldPath, newPath) => {
        vfs.forEach(f => {
            if (f.path === oldPath) f.path = newPath;
            else if (f.path.startsWith(oldPath)) f.path = f.path.replace(oldPath, newPath);
        });
        if (activeFilePath?.startsWith(oldPath)) {
            activeFilePath = activeFilePath.replace(oldPath, newPath);
            updateCurrentFilePathUI(activeFilePath);
        }
    };

    const bindEditEvents = () => {
        ui.codeInput.addEventListener('input', () => {
            if (activeFilePath) {
                const file = vfs.find(f => f.path === activeFilePath);
                if (file) {
                    file.content = ui.codeInput.value;
                    ui.charCount.textContent = `${ui.codeInput.value.length} characters`;
                    clearTimeout(typingTimer);
                    typingTimer = setTimeout(saveStateToHistory, 500);
                }
            }
        });

        ui.addFileBtn?.addEventListener('click', () => initiateCreateInline(false));
        ui.addFolderBtn?.addEventListener('click', () => initiateCreateInline(true));
        
        ui.fileTree.addEventListener('click', (e) => {
            if (suppressTreeClick) return;
            if (!e.target.closest('.tree-item')) {
                selectedTreeNodes.clear();
                focusedIndex = -1;
                renderTree();
            }
        });
    };

    const bindGlobalEvents = () => {
        document.addEventListener('pointerdown', (e) => {
            if (!convertMenu) return;
            if (e.target.closest('.convert-menu, .convert-btn')) return;
            closeConvertMenu();
        });
        ui.fileTree?.addEventListener('scroll', () => closeConvertMenu());
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeConvertMenu();
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const modifier = isMac ? e.metaKey : e.ctrlKey;
            
            if (modifier && (e.code === 'KeyZ' || e.key.toLowerCase() === 'z')) { e.preventDefault(); performUndo(); }
            if (modifier && (e.code === 'KeyY' || e.key.toLowerCase() === 'y')) { e.preventDefault(); performRedo(); }

            if (modifier && (e.code === 'KeyS' || e.key.toLowerCase() === 's')) {
                e.preventDefault();
                if(ui.downloadDropdownBtn) {
                    const bsDropdown = new bootstrap.Dropdown(ui.downloadDropdownBtn);
                    bsDropdown.show();
                }
            }

            if (!['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName) && vfs.length > 0) {
                if ((e.code === 'KeyA' || e.key.toLowerCase() === 'a') && modifier) {
                    e.preventDefault();
                    if (ui.githubPrompt && !ui.githubPrompt.classList.contains('d-none')) return;
                    vfs.forEach(f => selectedTreeNodes.add(f.path));
                    renderTree();
                }
                
                if (e.key === 'Delete' && !window.IS_READONLY && document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    selectedTreeNodes.forEach(pathToDelete => {
                        vfs = vfs.filter(f => !f.path.startsWith(pathToDelete));
                        if (activeFilePath?.startsWith(pathToDelete)) showNoFile();
                    });
                    selectedTreeNodes.clear();
                    saveStateToHistory();
                    renderTree();
                }

                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    if (document.activeElement === ui.fileTree || ui.fileTree.contains(document.activeElement)) {
                        e.preventDefault();
                        const items = Array.from(ui.fileTree.querySelectorAll('.tree-item'));
                        if (items.length === 0) return;

                        let newIndex = focusedIndex;
                        if (e.key === 'ArrowDown') newIndex = Math.min(items.length - 1, focusedIndex + 1);
                        if (e.key === 'ArrowUp') newIndex = Math.max(0, focusedIndex - 1);

                        if (e.shiftKey) {
                            if (anchorIndex === -1) anchorIndex = focusedIndex === -1 ? 0 : focusedIndex;
                            const start = Math.min(anchorIndex, newIndex);
                            const end = Math.max(anchorIndex, newIndex);
                            selectedTreeNodes.clear();
                            for (let i = start; i <= end; i++) selectedTreeNodes.add(items[i].dataset.path);
                        } else {
                            anchorIndex = newIndex;
                            selectedTreeNodes.clear();
                            selectedTreeNodes.add(items[newIndex].dataset.path);
                        }
                        focusedIndex = newIndex;
                        renderTree();
                    }
                }
            }
        });

        document.addEventListener('click', (e) => {
            if (ui.githubPrompt && !ui.githubPrompt.classList.contains('d-none')) {
                if (!ui.githubPrompt.contains(e.target) && !ui.githubBtnToggle.contains(e.target)) {
                    ui.githubPrompt.classList.add('d-none');
                }
            }
        });

        if (!window.IS_READONLY) {
            const dragOverlay = document.createElement('div');
            dragOverlay.className = 'position-fixed top-0 start-0 w-100 h-100 d-none z-3';
            dragOverlay.style.background = 'rgba(0,255,0,0.1)';
            dragOverlay.style.border = '4px dashed lime';
            document.body.appendChild(dragOverlay);

            document.body.addEventListener('dragover', (e) => {
                if (e.dataTransfer.types.includes('Files')) { 
                    e.preventDefault(); 
                    dragOverlay.classList.remove('d-none'); 
                    clearTimeout(dragDebounceTimer);
                    dragDebounceTimer = setTimeout(() => dragOverlay.classList.add('d-none'), 150);
                }
            });
            document.body.addEventListener('drop', async (e) => {
                e.preventDefault();
                dragOverlay.classList.add('d-none');
                if (e.dataTransfer.types.includes('Files')) {
                    beginLoad('Scanning');
                    try {
                        const items = e.dataTransfer.items;
                        const promises = [];
                        for (let i = 0; i < items.length; i++) {
                            const item = items[i].webkitGetAsEntry();
                            if (item) promises.push(traverseFileTree(item));
                        }
                        const results = await Promise.all(promises);
                        const entries = results.flat();
                        if (entries.length > 0) await processFiles(entries);
                    } finally {
                        endLoad();
                    }
                }
            });

            ui.uploadFolderBtn?.addEventListener('click', () => ui.folderInput.click());
            ui.folderInput?.addEventListener('change', async (e) => {
                const entries = Array.from(e.target.files).map(f => ({ path: f.webkitRelativePath || f.name, is_dir: false, file: f }));
                await processFiles(entries);
                ui.folderInput.value = '';
            });

            ui.uploadFilesBtn?.addEventListener('click', () => ui.filesInput.click());
            ui.filesInput?.addEventListener('change', async (e) => {
                const entries = Array.from(e.target.files).map(f => ({ path: f.name, is_dir: false, file: f }));
                await processFiles(entries);
                ui.filesInput.value = '';
            });

            ui.uploadZipBtn?.addEventListener('click', () => ui.zipInput.click());
            ui.zipInput?.addEventListener('change', async (e) => {
                if (e.target.files.length > 0) await handleZipBlob(e.target.files[0]);
                ui.zipInput.value = '';
            });

            document.addEventListener('paste', async (e) => {
                if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
                const items = e.clipboardData.items;
                const promises = [];
                for (let i = 0; i < items.length; i++) {
                    if (items[i].kind === 'file') {
                        const item = items[i].webkitGetAsEntry();
                        if (item) promises.push(traverseFileTree(item));
                    }
                }
                if (promises.length > 0) {
                    e.preventDefault();
                    beginLoad('Scanning');
                    try {
                        const results = await Promise.all(promises);
                        const entries = results.flat();
                        if (entries.length > 0) await processFiles(entries);
                    } finally {
                        endLoad();
                    }
                }
            });

            ui.githubBtnToggle?.addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                ui.githubPrompt.classList.toggle('d-none');
                if (!ui.githubPrompt.classList.contains('d-none')) {
                    ui.githubUrlInput.focus();
                }
            });

            const validateRepoUrl = () => {
                const parsed = parseRepoUrl(ui.githubUrlInput.value);
                if (parsed) {
                    ui.githubSubmitBtn.disabled = false;
                    ui.githubSubmitBtn.innerHTML = '<i class="bi bi-cloud-download"></i>';
                } else {
                    ui.githubSubmitBtn.disabled = true;
                    ui.githubSubmitBtn.innerHTML = '<i class="bi bi-x-circle text-danger"></i>';
                }
            };

            ui.githubUrlInput?.addEventListener('input', validateRepoUrl);
            ui.githubUrlInput?.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !ui.githubSubmitBtn.disabled) {
                    e.preventDefault();
                    ui.githubSubmitBtn.click();
                }
            });

            ui.githubSubmitBtn?.addEventListener('click', () => {
                const url = ui.githubUrlInput.value;
                const parsed = parseRepoUrl(url);
                if (parsed) {
                    ui.githubPrompt.classList.add('d-none');
                    ui.githubUrlInput.value = '';
                    validateRepoUrl();
                    fetchGithubZip(parsed.zipUrl, parsed.subpath);
                }
            });

            ui.publishBtn.addEventListener('click', async () => {
                if (vfs.length === 0) return showNotification('Repository is empty', true);
                if (ui.publishBtn.disabled) return;

                const originalHtml = ui.publishBtn.innerHTML;
                ui.publishBtn.innerHTML = '<i class="bi bi-arrow-repeat spin"></i>';
                ui.publishBtn.disabled = true;

                try {
                    const res = await fetch('/toadcode/api/save', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({ id: crypto.randomUUID(), files: vfs })
                    });
                    if (!res.ok) throw new Error('Save failed');
                    const data = await res.json();
                    localStorage.removeItem('toadcode_vfs');
                    window.location.href = `/toadcode/${data.id}`;
                } catch(e) {
                    showNotification('Database is busy :(', true);
                    ui.publishBtn.innerHTML = originalHtml;
                    ui.publishBtn.disabled = false;
                }
            });
        } else {
            ui.forkBtn?.addEventListener('click', () => {
                try {
                    localStorage.setItem('toadcode_vfs', JSON.stringify(vfs));
                } catch (error) {
                    showNotification('Browser storage is full. The copy could not be opened for editing.', true);
                    return;
                }
                window.location.href = '/toadcode/';
            });
        }

        ui.toggleSidebarBtn?.addEventListener('click', () => {
            ui.sidebar.classList.toggle('collapsed');
            if (ui.sidebar.classList.contains('collapsed')) ui.resizer.classList.add('d-none');
            else ui.resizer.classList.remove('d-none');
        });

        ui.uuidDisplay?.addEventListener('click', () => {
            const url = window.location.origin + window.location.pathname;
            navigator.clipboard.writeText(url).then(() => {
                const origHtml = ui.uuidDisplay.innerHTML;
                ui.uuidDisplay.innerHTML = '<i class="bi bi-check2 text-success"></i> Copied!';
                setTimeout(() => ui.uuidDisplay.innerHTML = origHtml, 2000);
            });
        });

        ui.downloadZip.addEventListener('click', e => { e.preventDefault(); downloadZip(); });
        ui.downloadMd.addEventListener('click', e => { e.preventDefault(); downloadMd(); });
        const togglePreviewMode = () => {
            if (!activeFilePath) return;
            const file = vfs.find(f => f.path === activeFilePath);
            if (!file) return;

            isPreviewMode = !isPreviewMode;
            if (isPreviewMode) {
                ui.previewBtn.innerHTML = '<i class="bi bi-code-slash"></i> Code';
                ui.previewBtn.classList.add('btn-code-mode');
                renderPreview(file);
            } else {
                ui.previewBtn.innerHTML = '<i class="bi bi-eye"></i> Preview';
                ui.previewBtn.classList.remove('btn-code-mode');
                hidePreview();
            }
        };

        ui.previewBtn?.addEventListener('click', togglePreviewMode);

        ui.downloadCurrentFileBtn.addEventListener('click', () => {
            if(activeFilePath) {
                const file = vfs.find(f => f.path === activeFilePath);
                if(file) {
                    const blob = new Blob([file.content], { type: 'text/plain' });
                    triggerDownload(blob, activeFilePath.split('/').pop());
                }
            }
        });
    };

    const SIDEBAR_SIZE_KEY = 'toadcode_sidebar_size';

    const restoreSidebarSize = () => {
        try {
            const saved = JSON.parse(localStorage.getItem(SIDEBAR_SIZE_KEY) || 'null');
            if (!saved || typeof saved !== 'object') return;
            if (typeof saved.width === 'string' && saved.width) {
                ui.sidebar.style.setProperty('--sidebar-width', saved.width);
            }
            if (typeof saved.height === 'string' && saved.height) {
                ui.sidebar.style.setProperty('--sidebar-height', saved.height);
            }
        } catch (_) { /* ignore corrupt storage */ }
    };

    const persistSidebarSize = () => {
        try {
            const width = ui.sidebar.style.getPropertyValue('--sidebar-width').trim();
            const height = ui.sidebar.style.getPropertyValue('--sidebar-height').trim();
            const payload = {};
            if (width) payload.width = width;
            if (height) payload.height = height;
            if (!payload.width && !payload.height) return;
            localStorage.setItem(SIDEBAR_SIZE_KEY, JSON.stringify(payload));
        } catch (_) { /* quota / private mode */ }
    };

    const bindResizer = () => {
        let isResizing = false;
        restoreSidebarSize();
        
        const startResize = () => {
            isResizing = true;
            ui.sidebar.style.transition = 'none';
            document.body.style.cursor = window.innerWidth <= 768 ? 'ns-resize' : 'ew-resize';
        };

        ui.resizer.addEventListener('mousedown', (e) => { startResize(); e.preventDefault(); });
        ui.resizer.addEventListener('touchstart', () => startResize(), { passive: true });

        const handleMove = (clientX, clientY) => {
            if (!isResizing) return;
            if (window.innerWidth <= 768) {
                const workspaceRect = ui.sidebar.parentElement.getBoundingClientRect();
                const newHeight = workspaceRect.bottom - clientY;
                if (newHeight > 50 && newHeight < workspaceRect.height * 0.85) {
                    ui.sidebar.style.setProperty('--sidebar-height', `${newHeight}px`);
                }
            } else {
                const newWidth = document.body.clientWidth - clientX - 10;
                if (newWidth > 150 && newWidth < document.body.clientWidth * 0.8) {
                    ui.sidebar.style.setProperty('--sidebar-width', `${newWidth}px`);
                }
            }
        };

        document.addEventListener('mousemove', (e) => handleMove(e.clientX, e.clientY));
        document.addEventListener('touchmove', (e) => {
            if (isResizing) {
                handleMove(e.touches[0].clientX, e.touches[0].clientY);
                e.preventDefault(); 
            }
        }, { passive: false });

        const stopResize = () => {
            if (isResizing) {
                isResizing = false;
                document.body.style.cursor = 'default';
                ui.sidebar.style.transition = '';
                persistSidebarSize();
            }
        };

        document.addEventListener('mouseup', stopResize);
        document.addEventListener('touchend', stopResize);
    };

    const fetchGithubZip = async (zipUrl, subpath) => {
        beginLoad('Downloading');
        try {
            const res = await fetch(`/toadcode/api/proxy-zip?url=${encodeURIComponent(zipUrl)}`);
            if (!res.ok) throw new Error();
            const blob = await res.blob();
            const loaded = await handleZipBlob(blob, subpath);
            if (loaded) showNotification("Repository loaded successfully!");
        } catch (e) {
            showNotification("Failed to fetch repository. Ensure the URL is valid and public.", true);
        } finally {
            endLoad();
        }
    };

    const getFileTypeByContent = (filename, content) => {
        const lowerName = filename.toLowerCase();
        if (lowerName.endsWith('.md') || lowerName.endsWith('.markdown')) return 'markdown';
        if (lowerName.endsWith('.html') || lowerName.endsWith('.htm')) return 'html';
        
        const trimmed = content.trim();
        if (trimmed.startsWith('<!DOCTYPE html>') || /^<html[\s>]/i.test(trimmed)) return 'html';
        
        return null;
    };

    const renderPreview = (file, fileType) => {
        ui.editorContainer.classList.add('d-none');
        
        if (!fileType) fileType = getFileTypeByContent(file.path, file.content);
        
        if (fileType === 'markdown') {
            ui.mdPreview.classList.remove('d-none');
            ui.htmlPreview.classList.add('d-none');
            if (window.marked && window.DOMPurify) {
                const rawHtml = window.marked.parse(file.content);
                ui.mdPreview.innerHTML = window.DOMPurify.sanitize(rawHtml);
            } else {
                ui.mdPreview.innerHTML = '<p class="text-danger">Markdown parser not loaded.</p>';
            }
        } else if (fileType === 'html') {
            ui.htmlPreview.classList.remove('d-none');
            ui.mdPreview.classList.add('d-none');
            
            if (currentHtmlPreviewUrl) {
                URL.revokeObjectURL(currentHtmlPreviewUrl);
            }
            const blob = new Blob([file.content], { type: 'text/html' });
            currentHtmlPreviewUrl = URL.createObjectURL(blob);
            ui.htmlPreview.src = currentHtmlPreviewUrl;
        }
    };

    const hidePreview = () => {
        ui.mdPreview.classList.add('d-none');
        ui.htmlPreview.classList.add('d-none');
        
        if (currentHtmlPreviewUrl) {
            URL.revokeObjectURL(currentHtmlPreviewUrl);
            currentHtmlPreviewUrl = null;
        }
        ui.htmlPreview.src = '';
        ui.mdPreview.innerHTML = '';
        if (activeFilePath) {
            ui.editorContainer.classList.remove('d-none');
        }
    };

    const openFile = (path) => {
        const file = vfs.find(f => f.path === path);
        if (file && !file.is_dir) {
            activeFilePath = path;
            ui.noFileScreen.style.display = 'none';
            ui.codeInput.dataset.filename = path;
            ui.codeInput.value = file.content;
            
            updateCurrentFilePathUI(path);
            ui.charCount.textContent = `${file.content.length} characters`;
            
            const fileType = getFileTypeByContent(file.path, file.content);
            if (fileType) {
                ui.previewBtn.classList.remove('d-none');
                if (isPreviewMode) {
                    renderPreview(file, fileType);
                } else {
                    ui.editorContainer.classList.remove('d-none');
                    hidePreview();
                }
            } else {
                ui.previewBtn.classList.add('d-none');
                isPreviewMode = false;
                ui.previewBtn.innerHTML = '<i class="bi bi-eye"></i> Preview';
                ui.previewBtn.classList.remove('btn-code-mode');
                ui.editorContainer.classList.remove('d-none');
                hidePreview();
            }

            ui.codeInput.dispatchEvent(new Event('input')); 
            
            Array.from(ui.fileTree.querySelectorAll('.tree-item')).forEach(i => {
                i.classList.toggle('active', i.dataset.path === path && !i.dataset.isdir);
            });
        }
    };

    const checkTotalSize = () => {
        if (window.IS_READONLY) return;
        const size = repoBytes();
        const mb = (size / 1024 / 1024);
        const pct = Math.min((size / maxRepoSize) * 100, 100);
        
        if (ui.repoSizeText && ui.repoSizeProgress) {
            ui.repoSizeText.textContent = mb.toFixed(2);
            ui.repoSizeProgress.style.width = pct + '%';
            ui.repoSizeProgress.className = `progress-bar ${pct > 90 ? 'bg-danger' : 'bg-success'}`;
        }
        
        ui.publishBtn.classList.toggle('btn-danger', size > maxRepoSize);
        ui.publishBtn.disabled = size > maxRepoSize;
    };

    const showNotification = (msg, isError = false) => {
        const notif = document.createElement('div');
        notif.className = `notification ${isError ? 'text-danger border-danger' : 'text-white border-secondary'} dropdown-menu-transparent show border custom-font`;
        notif.style.cssText = 'position:fixed; top:20px; right:20px; padding:12px 24px; border-radius:8px; z-index:9999; opacity:0; transition:opacity 0.3s; pointer-events: none;';
        notif.textContent = msg;
        document.body.appendChild(notif);
        setTimeout(() => notif.style.opacity = '1', 10);
        setTimeout(() => {
            notif.style.opacity = '0';
            setTimeout(() => notif.remove(), 300);
        }, 3000);
    };

    const downloadZip = async () => {
        if (!window.JSZip || vfs.length === 0) return;
        const zip = new JSZip();
        vfs.forEach(f => {
            if (f.is_dir) zip.folder(f.path);
            else zip.file(f.path, f.content);
        });
        const blob = await zip.generateAsync({ type: 'blob' });
        triggerDownload(blob, `toadcode-${window.CODE_ID || 'repo'}.zip`);
    };

    const generateAsciiTree = () => {
        const root = {};
        vfs.forEach(f => {
            const parts = f.path.split('/').filter(Boolean);
            let current = root;
            parts.forEach((p, i) => {
                if (!current[p]) current[p] = (i === parts.length - 1 && !f.is_dir) ? null : {};
                current = current[p];
            });
        });

        let out = '';
        const printTree = (node, prefix = '') => {
            const keys = Object.keys(node).sort();
            keys.forEach((key, index) => {
                const isLast = index === keys.length - 1;
                out += prefix + (isLast ? '└── ' : '├── ') + key + '\n';
                if (node[key]) printTree(node[key], prefix + (isLast ? '    ' : '│   '));
            });
        };
        printTree(root);
        return out;
    };

    const downloadMd = () => {
        if (vfs.length === 0) return;
        let md = `# Toadcode Repository: ${window.CODE_ID || 'Local'}\n\n## Structure\n\`\`\`\n`;
        md += generateAsciiTree();
        md += `\`\`\`\n\n## Files\n\n`;
        
        vfs.filter(f => !f.is_dir).sort((a,b) => a.path.localeCompare(b.path)).forEach(f => {
            const ext = f.path.split('.').pop() || 'txt';
            md += `### ${f.path}\n\`\`\`${ext}\n${f.content}\n\`\`\`\n\n`;
        });
        
        const blob = new Blob([md], { type: 'text/markdown' });
        triggerDownload(blob, `toadcode-${window.CODE_ID || 'repo'}.md`);
    };

    const triggerDownload = (blob, filename) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename; a.click();
        URL.revokeObjectURL(url);
    };

    document.addEventListener('DOMContentLoaded', init);
})();