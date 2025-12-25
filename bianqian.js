// 便签管理器
class NoteManager {
    constructor() {
        this.notes = JSON.parse(localStorage.getItem('bianqian_notes')) || [];
        this.currentNote = null;
        this.drawingHistory = [];
        this.historyIndex = -1;
        this.isDrawing = false;
        this.isDarkMode = document.body.classList.contains('dark-theme');
        this.init();
    }

    init() {
        this.renderNotes();
        this.setupEventListeners();
        this.loadBackgrounds();
    }

    setupEventListeners() {
    // 确保DOM完全加载后再添加事件监听器
    const addButton = document.querySelector('.add-square-button');
    if (addButton) {
        // 移除可能存在的旧监听器（避免重复）
        addButton.replaceWith(addButton.cloneNode(true));
        
        // 重新获取按钮
        const newAddButton = document.querySelector('.add-square-button');
        
        // 添加新的点击事件
        newAddButton.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleAddMenu();
        });
        
        // 点击其他地方关闭菜单
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.add-menu') && !e.target.closest('.add-square-button')) {
                this.closeAddMenu();
            }
        });
    }
}

    toggleAddMenu() {
        const menu = document.querySelector('.add-menu');
        if (menu && menu.classList.contains('show')) {
            this.closeAddMenu();
        } else {
            this.openAddMenu();
        }
    }

    openAddMenu() {
        // 如果菜单已存在，先移除
        this.closeAddMenu();
        
        const menu = document.createElement('div');
        menu.className = 'add-menu show';
        menu.innerHTML = `
            <div class="add-menu-item" data-action="new">
                <span class="add-menu-item-icon">📝</span>
                新增便签
            </div>
            <div class="add-menu-item" data-action="settings">
                <span class="add-menu-item-icon">⚙️</span>
                设置
            </div>
        `;
        
        // 定位到加号按钮旁边
        const addButton = document.querySelector('.add-square-button');
        const rect = addButton.getBoundingClientRect();
        menu.style.top = `${rect.bottom + 5}px`;
        menu.style.right = `${window.innerWidth - rect.right}px`;
        
        document.body.appendChild(menu);
        
        // 添加菜单项点击事件
        menu.addEventListener('click', (e) => {
            const item = e.target.closest('.add-menu-item');
            if (!item) return;
            
            const action = item.dataset.action;
            if (action === 'new') {
                this.createNewNote();
            } else if (action === 'settings') {
                this.openSettings();
            }
            
            this.closeAddMenu();
        });
    }

    closeAddMenu() {
        const menu = document.querySelector('.add-menu');
        if (menu) {
            menu.classList.remove('show');
            setTimeout(() => {
                menu.remove();
            }, 200);
        }
    }

    createNewNote() {
        this.currentNote = {
            id: Date.now(),
            title: '新便签',
            content: '',
            drawings: [],
            images: [],
            tags: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            pinned: false
        };
        
        this.openNoteEditor();
    }

    openNoteEditor() {
        // 创建编辑器遮罩
        const overlay = document.createElement('div');
        overlay.className = 'note-editor-overlay show';
        
        // 创建编辑器内容
        overlay.innerHTML = `
            <div class="note-editor">
                <div class="editor-header">
                    <input type="text" class="editor-title-input" placeholder="便签标题" value="${this.currentNote.title}">
                </div>
                
                <div class="editor-toolbar">
                    <button class="toolbar-button active" data-mode="text">
                        <span>📝</span> 文字
                    </button>
                    <button class="toolbar-button" data-mode="draw">
                        <span>✏️</span> 绘图
                    </button>
                    <button class="toolbar-button" data-mode="image">
                        <span>🖼️</span> 图片
                    </button>
                    <button class="toolbar-button" data-action="undo" disabled>
                        <span>↶</span> 撤销
                    </button>
                    <button class="toolbar-button" data-action="redo" disabled>
                        <span>↷</span> 重做
                    </button>
                </div>
                
                <div class="editor-content">
                    <div class="text-editor" style="display: block;">
                        <textarea id="noteContent" placeholder="请输入便签内容...">${this.currentNote.content}</textarea>
                    </div>
                    
                    <div class="drawing-editor" style="display: none;">
                        <div class="canvas-tools">
                            <button class="canvas-tool active" data-tool="brush" title="画笔">✏️</button>
                            <button class="canvas-tool" data-tool="eraser" title="橡皮擦">🧽</button>
                            <input type="color" class="color-picker" value="#000000" title="选择颜色">
                            <input type="range" min="1" max="20" value="5" class="brush-size" title="画笔大小">
                            <button class="toolbar-button" data-action="clear-canvas">清空画布</button>
                        </div>
                        <canvas id="noteCanvas"></canvas>
                    </div>
                    
                    <div class="image-editor" style="display: none;">
                        <div class="upload-container">
                            <div class="upload-icon">📁</div>
                            <div class="upload-text">点击或拖拽上传图片</div>
                            <div class="upload-hint">支持 JPG, PNG, GIF</div>
                            <input type="file" id="imageUpload" accept="image/*" multiple>
                        </div>
                        <div class="image-preview-container">
                            ${this.currentNote.images.map(img => `
                                <div class="image-preview-wrapper">
                                    <img src="${img}" class="image-preview">
                                    <button class="remove-image" data-src="${img}">×</button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
                
                <div class="editor-footer">
                    <button class="action-button secondary" data-action="cancel">
                        取消
                    </button>
                    <div style="display: flex; gap: 10px;">
                        <button class="action-button danger" data-action="delete" ${!this.currentNote.id ? 'style="display:none;"' : ''}>
                            删除
                        </button>
                        <button class="action-button primary" data-action="save">
                            保存
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        this.setupEditorEvents(overlay);
        
        // 初始化画布
        if (this.currentNote.drawings.length > 0) {
            this.initCanvas(overlay);
        }
    }

    setupEditorEvents(overlay) {
        const editor = overlay.querySelector('.note-editor');
        
        // 标题输入
        const titleInput = editor.querySelector('.editor-title-input');
        titleInput.value = this.currentNote.title;
        titleInput.addEventListener('input', (e) => {
            this.currentNote.title = e.target.value;
        });
        
        // 内容输入
        const contentTextarea = editor.querySelector('#noteContent');
        contentTextarea.value = this.currentNote.content;
        contentTextarea.addEventListener('input', (e) => {
            this.currentNote.content = e.target.value;
        });
        
        // 工具按钮切换
        editor.querySelectorAll('[data-mode]').forEach(button => {
            button.addEventListener('click', (e) => {
                const mode = e.currentTarget.dataset.mode;
                
                // 更新按钮状态
                editor.querySelectorAll('[data-mode]').forEach(btn => {
                    btn.classList.remove('active');
                });
                e.currentTarget.classList.add('active');
                
                // 显示对应的编辑器
                editor.querySelectorAll('.text-editor, .drawing-editor, .image-editor').forEach(section => {
                    section.style.display = 'none';
                });
                editor.querySelector(`.${mode}-editor`).style.display = 'block';
                
                // 如果是绘图模式，初始化画布
                if (mode === 'draw') {
                    this.initCanvas(overlay);
                }
            });
        });
        
        // 操作按钮
        editor.querySelectorAll('[data-action]').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = e.currentTarget.dataset.action;
                
                switch(action) {
                    case 'save':
                        this.saveNote();
                        this.closeEditor();
                        break;
                    case 'cancel':
                        this.closeEditor();
                        break;
                    case 'delete':
                        if (confirm('确定要删除这个便签吗？')) {
                            this.deleteNote(this.currentNote.id);
                            this.closeEditor();
                        }
                        break;
                    case 'undo':
                        this.undoDrawing(overlay);
                        break;
                    case 'redo':
                        this.redoDrawing(overlay);
                        break;
                    case 'clear-canvas':
                        this.clearCanvas(overlay);
                        break;
                }
            });
        });
        
        // 图片上传
        const imageUpload = editor.querySelector('#imageUpload');
        const uploadContainer = editor.querySelector('.upload-container');
        
        uploadContainer.addEventListener('click', () => {
            imageUpload.click();
        });
        
        uploadContainer.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadContainer.style.borderColor = '#007AFF';
        });
        
        uploadContainer.addEventListener('dragleave', () => {
            uploadContainer.style.borderColor = 'rgba(0, 0, 0, 0.2)';
        });
        
        uploadContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadContainer.style.borderColor = 'rgba(0, 0, 0, 0.2)';
            this.handleImageUpload(e.dataTransfer.files, overlay);
        });
        
        imageUpload.addEventListener('change', (e) => {
            this.handleImageUpload(e.target.files, overlay);
        });
        
        // 移除图片
        editor.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-image')) {
                const src = e.target.dataset.src;
                this.currentNote.images = this.currentNote.images.filter(img => img !== src);
                e.target.parentElement.remove();
            }
        });
        
        // 点击遮罩层关闭
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                this.closeEditor();
            }
        });
    }

    initCanvas(overlay) {
        const canvas = overlay.querySelector('#noteCanvas');
        const ctx = canvas.getContext('2d');
        
        // 设置画布大小
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = 300;
        
        // 设置初始绘图状态
        let isDrawing = false;
        let lastX = 0;
        let lastY = 0;
        let currentColor = '#000000';
        let currentBrushSize = 5;
        let currentTool = 'brush';
        
        // 设置画布背景
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 加载之前的绘图
        if (this.currentNote.drawings && this.currentNote.drawings.length > 0) {
            this.redrawCanvas(ctx, this.currentNote.drawings);
        }
        
        // 工具选择
        overlay.querySelectorAll('[data-tool]').forEach(tool => {
            tool.addEventListener('click', (e) => {
                currentTool = e.currentTarget.dataset.tool;
                overlay.querySelectorAll('[data-tool]').forEach(t => t.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });
        
        // 颜色选择
        const colorPicker = overlay.querySelector('.color-picker');
        colorPicker.addEventListener('change', (e) => {
            currentColor = e.target.value;
        });
        
        // 画笔大小
        const brushSize = overlay.querySelector('.brush-size');
        brushSize.addEventListener('input', (e) => {
            currentBrushSize = parseInt(e.target.value);
        });
        
        // 开始绘图
        canvas.addEventListener('mousedown', (e) => {
            isDrawing = true;
            [lastX, lastY] = [e.offsetX, e.offsetY];
            this.currentNote.drawings.push({
                type: 'start',
                x: lastX,
                y: lastY,
                color: currentColor,
                size: currentBrushSize,
                tool: currentTool
            });
        });
        
        // 绘图过程
        canvas.addEventListener('mousemove', (e) => {
            if (!isDrawing) return;
            
            const x = e.offsetX;
            const y = e.offsetY;
            
            if (currentTool === 'brush') {
                ctx.beginPath();
                ctx.moveTo(lastX, lastY);
                ctx.lineTo(x, y);
                ctx.strokeStyle = currentColor;
                ctx.lineWidth = currentBrushSize;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.stroke();
                
                this.currentNote.drawings.push({
                    type: 'draw',
                    from: { x: lastX, y: lastY },
                    to: { x, y },
                    color: currentColor,
                    size: currentBrushSize
                });
            } else if (currentTool === 'eraser') {
                ctx.clearRect(x - currentBrushSize/2, y - currentBrushSize/2, currentBrushSize, currentBrushSize);
            }
            
            [lastX, lastY] = [x, y];
        });
        
        // 结束绘图
        canvas.addEventListener('mouseup', () => {
            isDrawing = false;
            this.currentNote.drawings.push({ type: 'end' });
        });
        
        canvas.addEventListener('mouseleave', () => {
            isDrawing = false;
        });
    }

    redrawCanvas(ctx, drawings) {
        drawings.forEach(drawing => {
            if (drawing.type === 'draw') {
                ctx.beginPath();
                ctx.moveTo(drawing.from.x, drawing.from.y);
                ctx.lineTo(drawing.to.x, drawing.to.y);
                ctx.strokeStyle = drawing.color;
                ctx.lineWidth = drawing.size;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.stroke();
            }
        });
    }

    clearCanvas(overlay) {
        const canvas = overlay.querySelector('#noteCanvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        this.currentNote.drawings = [];
    }

    undoDrawing(overlay) {
        // 这里实现撤销逻辑
        console.log('撤销');
    }

    redoDrawing(overlay) {
        // 这里实现重做逻辑
        console.log('重做');
    }

    handleImageUpload(files, overlay) {
        Array.from(files).forEach(file => {
            if (!file.type.startsWith('image/')) return;
            
            const reader = new FileReader();
            reader.onload = (e) => {
    const imageData = e.target.result;
    this.currentNote.images.push(imageData);
                
                const previewContainer = overlay.querySelector('.image-preview-container');
                const wrapper = document.createElement('div');
                wrapper.className = 'image-preview-wrapper';
                wrapper.innerHTML = `
                    <img src="${imageData}" class="image-preview">
                    <button class="remove-image" data-src="${imageData}">×</button>
                `;
                previewContainer.appendChild(wrapper);
            };
            reader.readAsDataURL(file);
        });
    }

    saveNote() {
        if (!this.currentNote) return;
        
        this.currentNote.updatedAt = new Date().toISOString();
        
        // 如果是新便签，添加到列表
        const existingIndex = this.notes.findIndex(n => n.id === this.currentNote.id);
        if (existingIndex === -1) {
            this.notes.unshift(this.currentNote);
        } else {
            this.notes[existingIndex] = this.currentNote;
        }
        
        this.saveToLocalStorage();
        this.renderNotes();
    }

    deleteNote(id) {
        this.notes = this.notes.filter(note => note.id !== id);
        this.saveToLocalStorage();
        this.renderNotes();
    }

    closeEditor() {
        const overlay = document.querySelector('.note-editor-overlay');
        if (overlay) {
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.remove();
            }, 300);
        }
    }

    openSettings() {
        // 创建设置界面遮罩
        const overlay = document.createElement('div');
        overlay.className = 'settings-overlay show';
        
        overlay.innerHTML = `
            <div class="settings-panel">
                <div class="settings-header">
                    <h2 style="margin: 0; font-size: 18px;">设置</h2>
                </div>
                
                <div class="settings-content">
                    <div class="setting-item">
                        <label class="setting-label">列表背景</label>
                        <div class="setting-options">
                            <div class="setting-option active" data-bg="default">
                                默认
                            </div>
                            <div class="setting-option" data-bg="light">
                                浅色
                            </div>
                            <div class="setting-option" data-bg="dark">
                                深色
                            </div>
                        </div>
                    </div>
                    
                    <div class="setting-item">
                        <label class="setting-label">列表排序</label>
                        <div class="setting-options">
                            <div class="setting-option active" data-sort="updated">
                                修改时间
                            </div>
                            <div class="setting-option" data-sort="created">
                                创建时间
                            </div>
                            <div class="setting-option" data-sort="title">
                                标题
                            </div>
                        </div>
                    </div>
                    
                    <div class="setting-item">
                        <label class="setting-label">自定义背景</label>
                        <div class="upload-container" id="bgUpload">
                            <div class="upload-icon">🖼️</div>
                            <div class="upload-text">点击上传背景图片</div>
                            <input type="file" id="backgroundImage" accept="image/*">
                        </div>
                        <img class="background-preview" id="bgPreview">
                    </div>
                </div>
                
                <div style="padding: 20px; border-top: 1px solid rgba(0,0,0,0.08);">
                    <button class="action-button primary" style="width: 100%;" data-action="close-settings">
                        完成
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        // 设置事件监听
        overlay.querySelectorAll('.setting-option').forEach(option => {
            option.addEventListener('click', (e) => {
                const parent = e.currentTarget.parentElement;
                parent.querySelectorAll('.setting-option').forEach(o => o.classList.remove('active'));
                e.currentTarget.classList.add('active');
                
                const type = parent.parentElement.querySelector('.setting-label').textContent;
                if (type === '列表背景') {
                    this.changeBackground(e.currentTarget.dataset.bg);
                } else if (type === '列表排序') {
                    this.changeSort(e.currentTarget.dataset.sort);
                }
            });
        });
        
        // 背景图片上传
        const bgUpload = overlay.querySelector('#bgUpload');
        const bgInput = overlay.querySelector('#backgroundImage');
        const bgPreview = overlay.querySelector('#bgPreview');
        
        bgUpload.addEventListener('click', () => {
            bgInput.click();
        });
        
        bgInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageData = e.target.result;
                this.changeBackground('custom', imageData);
                bgPreview.src = imageData;
                bgPreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        });
        
        // 关闭设置
        overlay.querySelector('[data-action="close-settings"]').addEventListener('click', () => {
            this.closeSettings();
        });
        
        // 点击遮罩层关闭
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                this.closeSettings();
            }
        });
    }

    changeBackground(bgType, customImage = null) {
        const bottomSection = document.querySelector('.bottom-section');
        
        // 移除所有背景类
        bottomSection.classList.remove('bg-default', 'bg-light', 'bg-dark', 'bg-custom');
        bottomSection.style.backgroundImage = '';
        
        switch(bgType) {
            case 'default':
                bottomSection.style.backgroundColor = '#F5F5F5';
                bottomSection.classList.add('bg-default');
                break;
            case 'light':
                bottomSection.style.backgroundColor = '#FFFFFF';
                bottomSection.classList.add('bg-light');
                break;
            case 'dark':
                bottomSection.style.backgroundColor = '#000000';
                bottomSection.classList.add('bg-dark');
                break;
            case 'custom':
                if (customImage) {
                    bottomSection.style.backgroundImage = `url(${customImage})`;
                    bottomSection.style.backgroundSize = 'cover';
                    bottomSection.style.backgroundPosition = 'center';
                    bottomSection.classList.add('bg-custom');
                    localStorage.setItem('bianqian_custom_bg', customImage);
                }
                break;
        }
        
        localStorage.setItem('bianqian_background', bgType);
    }

    changeSort(sortType) {
        switch(sortType) {
            case 'updated':
                this.notes.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
                break;
            case 'created':
                this.notes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                break;
            case 'title':
                this.notes.sort((a, b) => a.title.localeCompare(b.title));
                break;
        }
        
        localStorage.setItem('bianqian_sort', sortType);
        this.renderNotes();
    }

    loadBackgrounds() {
        const bgType = localStorage.getItem('bianqian_background') || 'default';
        const customBg = localStorage.getItem('bianqian_custom_bg');
        
        if (bgType === 'custom' && customBg) {
            this.changeBackground('custom', customBg);
        } else {
            this.changeBackground(bgType);
        }
    }

    closeSettings() {
        const overlay = document.querySelector('.settings-overlay');
        if (overlay) {
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.remove();
            }, 300);
        }
    }

    renderNotes() {
        const bottomSection = document.querySelector('.bottom-section');
        if (!bottomSection) return;
        
        // 应用排序
        const sortType = localStorage.getItem('bianqian_sort') || 'updated';
        this.changeSort(sortType);
        
        // 先显示置顶的便签
        const pinnedNotes = this.notes.filter(note => note.pinned);
        const normalNotes = this.notes.filter(note => !note.pinned);
        const sortedNotes = [...pinnedNotes, ...normalNotes];
        
        if (sortedNotes.length === 0) {
            bottomSection.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📝</div>
                    <div class="empty-text">还没有便签</div>
                    <div class="empty-subtext">点击右上角 + 号创建第一个便签</div>
                </div>
            `;
            return;
        }
        
        let html = '<div class="notes-container">';
        
        sortedNotes.forEach(note => {
            const date = new Date(note.updatedAt);
            const timeStr = date.toLocaleDateString('zh-CN') + ' ' + 
                           date.getHours().toString().padStart(2, '0') + ':' + 
                           date.getMinutes().toString().padStart(2, '0');
            
            let contentPreview = note.content || '';
            if (contentPreview.length > 100) {
                contentPreview = contentPreview.substring(0, 100) + '...';
            }
            
            let imagePreview = '';
            if (note.images && note.images.length > 0) {
                imagePreview = `<img src="${note.images[0]}" class="note-preview-image">`;
            }
            
            let tagsHtml = '';
            if (note.tags && note.tags.length > 0) {
                tagsHtml = `<div class="note-tags">${note.tags.map(tag => 
                    `<span class="note-tag">${tag}</span>`
                ).join('')}</div>`;
            }
            
            html += `
                <div class="note-item ${note.pinned ? 'pinned' : ''}" data-id="${note.id}">
                    <div class="note-item-header">
                        <div class="note-title">${note.title}</div>
                        <div class="note-time">${timeStr}</div>
                    </div>
                    <div class="note-content">${contentPreview}</div>
                    ${imagePreview}
                    ${tagsHtml}
                </div>
            `;
        });
        
        html += '</div>';
        bottomSection.innerHTML = html;
        
        // 添加点击事件
        bottomSection.querySelectorAll('.note-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.context-menu')) {
                    const id = parseInt(item.dataset.id);
                    this.openNote(id);
                }
            });
            
            // 长按事件（右键菜单）
            let pressTimer;
            item.addEventListener('touchstart', (e) => {
                pressTimer = setTimeout(() => {
                    this.showContextMenu(item, e.touches[0]);
                }, 500);
            });
            
            item.addEventListener('touchend', () => {
                clearTimeout(pressTimer);
            });
            
            item.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showContextMenu(item, e);
            });
        });
    }

    openNote(id) {
        this.currentNote = this.notes.find(note => note.id === id);
        if (this.currentNote) {
            this.openNoteEditor();
        }
    }

    showContextMenu(item, event) {
        // 移除现有的菜单
        const existingMenu = document.querySelector('.context-menu');
        if (existingMenu) existingMenu.remove();
        
        const noteId = parseInt(item.dataset.id);
        const note = this.notes.find(n => n.id === noteId);
        if (!note) return;
        
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        
        // 计算菜单位置
        const x = event.clientX || event.pageX;
        const y = event.clientY || event.pageY;
        
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
        
        menu.innerHTML = `
            <div class="context-menu-item" data-action="pin">
                <span class="context-menu-icon">📌</span>
                ${note.pinned ? '取消置顶' : '置顶'}
            </div>
            <div class="context-menu-item" data-action="export-txt">
                <span class="context-menu-icon">📄</span>
                导出为TXT
            </div>
            <div class="context-menu-item" data-action="delete">
                <span class="context-menu-icon">🗑️</span>
                <span style="color: #FF3B30;">删除</span>
            </div>
        `;
        
        document.body.appendChild(menu);
        
        setTimeout(() => {
            menu.classList.add('show');
        }, 10);
        
        // 点击菜单项
        menu.addEventListener('click', (e) => {
            const actionItem = e.target.closest('.context-menu-item');
            if (!actionItem) return;
            
            const action = actionItem.dataset.action;
            
            switch(action) {
                case 'pin':
                    this.togglePinNote(noteId);
                    break;
                case 'export-txt':
                    this.exportNoteAsTxt(note);
                    break;
                case 'delete':
                    if (confirm('确定要删除这个便签吗？')) {
                        this.deleteNote(noteId);
                    }
                    break;
            }
            
            menu.remove();
        });
        
        // 点击其他地方关闭菜单
        const closeMenu = () => {
            if (menu) {
                menu.classList.remove('show');
                setTimeout(() => {
                    menu.remove();
                }, 200);
            }
            document.removeEventListener('click', closeMenu);
            document.removeEventListener('touchstart', closeMenu);
        };
        
        setTimeout(() => {
            document.addEventListener('click', closeMenu);
            document.addEventListener('touchstart', closeMenu);
        }, 100);
    }

    togglePinNote(id) {
        const noteIndex = this.notes.findIndex(n => n.id === id);
        if (noteIndex !== -1) {
            this.notes[noteIndex].pinned = !this.notes[noteIndex].pinned;
            this.saveToLocalStorage();
            this.renderNotes();
        }
    }

    exportNoteAsTxt(note) {
        let content = `标题: ${note.title}\n`;
        content += `创建时间: ${new Date(note.createdAt).toLocaleString('zh-CN')}\n`;
        content += `最后修改: ${new Date(note.updatedAt).toLocaleString('zh-CN')}\n`;
        content += `内容:\n${note.content}\n`;
        
        if (note.drawings && note.drawings.length > 0) {
            content += `\n包含${note.drawings.length}笔绘画记录\n`;
        }
        
        if (note.images && note.images.length > 0) {
            content += `\n包含${note.images.length}张图片\n`;
        }
        
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${note.title}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    saveToLocalStorage() {
        localStorage.setItem('bianqian_notes', JSON.stringify(this.notes));
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    // 等待主题切换脚本加载完成
    setTimeout(() => {
        const noteManager = new NoteManager();
        window.noteManager = noteManager; // 方便调试
    }, 100);
});