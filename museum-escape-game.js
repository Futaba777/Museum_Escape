// 博物馆逃生游戏 - 纯JavaScript版本

class MuseumEscapeGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // 设置Canvas分辨率
        this.CANVAS_WIDTH = 1280;
        this.CANVAS_HEIGHT = 720;
        this.canvas.width = this.CANVAS_WIDTH;
        this.canvas.height = this.CANVAS_HEIGHT;

        // 游戏状态枚举
        this.GAME_STATES = {
            START_SCREEN: 'start_screen',
            PLAYING: 'playing',
            GAME_OVER: 'game_over'
        };
        
        // 当前游戏状态
        this.currentGameState = this.GAME_STATES.START_SCREEN;
        
        // 开始按钮
        this.startButton = null;
        
        // 加载背景图片
        this.backgroundImage = new Image();
        this.backgroundImage.src = 'art/bg.png';
        this.backgroundLoaded = false;
        this.backgroundImage.onload = () => {
            this.backgroundLoaded = true;
        };
        
        // 加载主角图片
        this.heroImage = new Image();
        this.heroImage.src = 'art/hero.png';
        this.heroLoaded = false;
        this.heroImage.onload = () => {
            this.heroLoaded = true;
        };
        
        // 加载道具图片
        this.fireImage = new Image();
        this.fireImage.src = 'art/fire.png';
        this.fireLoaded = false;
        this.fireImage.onload = () => {
            this.fireLoaded = true;
        };
        
        this.unfireImage = new Image();
        this.unfireImage.src = 'art/unfire.png';
        this.unfireLoaded = false;
        this.unfireImage.onload = () => {
            this.unfireLoaded = true;
        };
        
        this.goodsImage = new Image();
        this.goodsImage.src = 'art/goods.png';
        this.goodsLoaded = false;
        this.goodsImage.onload = () => {
            this.goodsLoaded = true;
        };
        
        this.exitImage = new Image();
        this.exitImage.src = 'art/exit.png';
        this.exitLoaded = false;
        this.exitImage.onload = () => {
            this.exitLoaded = true;
        };
        
        // 加载背景音乐
        this.bgmAudio = new Audio();
        this.bgmAudio.src = 'art/bgm.mp3';
        this.bgmAudio.loop = true; // 循环播放
        this.bgmAudio.volume = 0.3; // 设置音量为30%
        this.bgmLoaded = false;
        this.bgmAudio.addEventListener('canplaythrough', () => {
            this.bgmLoaded = true;
        });
        
        // 网格系统设置
        this.GRID_COLS = 16;
        this.GRID_ROWS = 9;
        this.GRID_SIZE = Math.min(this.CANVAS_WIDTH / this.GRID_COLS, this.CANVAS_HEIGHT / this.GRID_ROWS);
        
        // 玩家大小
        this.PLAYER_SIZE = this.GRID_SIZE * 0.6;
        
        // 动画相关
        this.animationTime = 0;
        this.isMoving = false;
        this.movingStartTime = 0;
        this.walkAnimationDuration = 300; // 300ms的走路动画
        
        // 倒计时和道路坍塌系统
        this.gameStartTime = 0;
        this.totalGameTime = 60000; // 1分钟倒计时（毫秒）
        this.collapsedEdges = new Set(); // 坍塌的边
        this.lastCollapseTime = 0;
        this.collapseInterval = 2000; // 每2秒坍塌一批道路
        this.GRID_COLS = 16;  // 17个点，16个间隔
        this.GRID_ROWS = 9;   // 10个点，9个间隔
        this.GRID_SIZE = Math.min(
            (this.CANVAS_WIDTH - 200) / this.GRID_COLS,  // 留出边距
            (this.CANVAS_HEIGHT - 100) / this.GRID_ROWS
        );
        
        // 计算网格在Canvas中的偏移量（居中显示）
        this.GRID_OFFSET_X = (this.CANVAS_WIDTH - (this.GRID_COLS * this.GRID_SIZE)) / 2;
        this.GRID_OFFSET_Y = (this.CANVAS_HEIGHT - (this.GRID_ROWS * this.GRID_SIZE)) / 2;
        
        this.PLAYER_SIZE = Math.max(20, this.GRID_SIZE * 0.4);
        
        // 游戏元素类型
        this.ELEMENT_TYPES = {
            EMPTY: 0,
            PLAYER: 1,
            TOOL: 2,
            FIRE: 3,
            ARTIFACT: 4,
            EXIT: 5
        };
        
        // 初始化游戏但不开始
        this.initGameData();
        this.setupEventListeners();
        this.startGameLoop();
    }
    
    // 重命名原来的initGame方法
    initGameData() {
        // 游戏状态
        this.gameState = {
            player: { 
                gridX: 1, // 网格顶点X坐标 (0-16)
                gridY: this.GRID_ROWS  // 网格顶点Y坐标 (0-9)
            },
            tools: 0,
            artifacts: 0,
            gameOver: false,
            won: false
        };
        
        // 顶点元素映射
        this.vertexElements = new Map();
        
        // 追踪走过的边
        this.usedEdges = new Set();
        
        // 重置倒计时和坍塌系统
        this.gameStartTime = 0; // 不立即开始
        this.collapsedEdges = new Set();
        this.lastCollapseTime = 0;
        
        // 初始化游戏元素位置
        this.setupGameElements();
        
        this.updateUI();
    }

    // 开始游戏
    startGame() {
        this.currentGameState = this.GAME_STATES.PLAYING;
        this.gameStartTime = Date.now();
        this.playBackgroundMusic();
    }
    
    // 设置游戏元素在顶点上的位置 - 适配新网格
    setupGameElements() {
        this.vertexElements.clear();
        
        // 设置道具位置（灭火器）- 分布更广
        this.setVertexElement(3, 2, this.ELEMENT_TYPES.TOOL);
        this.setVertexElement(8, 3, this.ELEMENT_TYPES.TOOL);
        this.setVertexElement(13, 5, this.ELEMENT_TYPES.TOOL);
        
        // 设置火灾位置 - 增加数量
        this.setVertexElement(6, 2, this.ELEMENT_TYPES.FIRE);
        this.setVertexElement(10, 1, this.ELEMENT_TYPES.FIRE);
        this.setVertexElement(5, 5, this.ELEMENT_TYPES.FIRE);
        this.setVertexElement(12, 4, this.ELEMENT_TYPES.FIRE);
        this.setVertexElement(7, 7, this.ELEMENT_TYPES.FIRE);
        
        // 设置展品位置 - 分布更广
        this.setVertexElement(9, 4, this.ELEMENT_TYPES.ARTIFACT);
        this.setVertexElement(4, 7, this.ELEMENT_TYPES.ARTIFACT);
        this.setVertexElement(14, 6, this.ELEMENT_TYPES.ARTIFACT);
        
        // 设置出口位置
        this.setVertexElement(this.GRID_COLS, 0, this.ELEMENT_TYPES.EXIT);
    }
    
    // 在指定顶点设置元素
    setVertexElement(gridX, gridY, elementType) {
        const key = `${gridX},${gridY}`;
        this.vertexElements.set(key, elementType);
    }
    
    // 获取指定顶点的元素
    getVertexElement(gridX, gridY) {
        const key = `${gridX},${gridY}`;
        return this.vertexElements.get(key) || this.ELEMENT_TYPES.EMPTY;
    }
    
    // 移除指定顶点的元素
    removeVertexElement(gridX, gridY) {
        const key = `${gridX},${gridY}`;
        this.vertexElements.delete(key);
    }
    
    // 将网格顶点坐标转换为像素坐标
    gridToPixel(gridX, gridY) {
        return {
            x: gridX * this.GRID_SIZE + this.GRID_OFFSET_X,
            y: gridY * this.GRID_SIZE + this.GRID_OFFSET_Y
        };
    }
    
    // 检查边是否已经被使用过
    isEdgeUsed(fromX, fromY, toX, toY) {
        const edge1 = `${fromX},${fromY}-${toX},${toY}`;
        const edge2 = `${toX},${toY}-${fromX},${fromY}`;
        return this.usedEdges.has(edge1) || this.usedEdges.has(edge2);
    }
    
    // 标记边为已使用
    markEdgeAsUsed(fromX, fromY, toX, toY) {
        const edge = `${fromX},${fromY}-${toX},${toY}`;
        this.usedEdges.add(edge);
    }
    
    // 检查指定网格顶点是否可以移动到
    canMoveToVertex(gridX, gridY) {
        // 检查边界 - 适配新网格大小
        if (gridX < 0 || gridX > this.GRID_COLS || gridY < 0 || gridY > this.GRID_ROWS) {
            return false;
        }
        
        // 检查是否试图走已经使用过的边
        const currentX = this.gameState.player.gridX;
        const currentY = this.gameState.player.gridY;
        
        if (this.isEdgeUsed(currentX, currentY, gridX, gridY)) {
            return false;
        }
        
        // 检查是否试图走已经坍塌的边
        if (this.isEdgeCollapsed(currentX, currentY, gridX, gridY)) {
            return false;
        }
        
        return true;
    }
    
    // 移动玩家到指定的网格顶点
    movePlayer(dx, dy) {
        if (this.gameState.gameOver) return;
        
        const newGridX = this.gameState.player.gridX + dx;
        const newGridY = this.gameState.player.gridY + dy;
        
        // 检查是否可以移动到新顶点
        if (!this.canMoveToVertex(newGridX, newGridY)) {
            return;
        }
        
        // 标记当前边为已使用
        this.markEdgeAsUsed(this.gameState.player.gridX, this.gameState.player.gridY, newGridX, newGridY);
        
        // 触发走路动画
        this.isMoving = true;
        this.movingStartTime = Date.now();
        
        // 移动玩家
        this.gameState.player.gridX = newGridX;
        this.gameState.player.gridY = newGridY;
        
        // 检查当前顶点的元素
        this.checkCurrentVertex();
        
        this.updateUI();
    }
    
    // 检查玩家当前顶点的元素
    checkCurrentVertex() {
        const gridX = this.gameState.player.gridX;
        const gridY = this.gameState.player.gridY;
        const elementType = this.getVertexElement(gridX, gridY);
        
        switch (elementType) {
            case this.ELEMENT_TYPES.FIRE:
                if (this.gameState.tools > 0) {
                    this.gameState.tools--;
                    this.removeVertexElement(gridX, gridY);
                    this.showMessage('使用灭火器扑灭了火灾！');
                } else {
                    this.gameState.gameOver = true;
                    this.showMessage('游戏失败！被火烧伤了！', 'error');
                }
                break;
                
            case this.ELEMENT_TYPES.TOOL:
                this.gameState.tools++;
                this.removeVertexElement(gridX, gridY);
                this.showMessage('获得了灭火器！');
                break;
                
            case this.ELEMENT_TYPES.ARTIFACT:
                this.gameState.artifacts++;
                this.removeVertexElement(gridX, gridY);
                this.showMessage('收集到珍贵展品！');
                break;
                
            case this.ELEMENT_TYPES.EXIT:
                this.handleExit();
                break;
        }
    }
    
    draw() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
        
        if (this.currentGameState === this.GAME_STATES.START_SCREEN) {
            this.drawStartScreen();
        } else if (this.currentGameState === this.GAME_STATES.PLAYING) {
            // 绘制游戏背景
            this.drawBackground();
            
            // 绘制连接线
            this.drawConnectingLines();
            
            // 绘制顶点
            this.drawVertices();
            
            // 绘制游戏元素
            this.drawGameElements();
            
            // 绘制玩家
            this.drawPlayer();
            
            // 绘制UI
            this.drawUI();
        }
        
        // 绘制游戏结束弹出框（如果有）
        if (this.gameEndModal && this.gameEndModal.show) {
            this.drawGameEndModal();
        }
    }
    
    // 绘制开始页面
    drawStartScreen() {
        // 绘制背景渐变
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.CANVAS_HEIGHT);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#16213e');
        gradient.addColorStop(1, '#0f3460');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
        
        // 绘制标题
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 72px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        const titleY = this.CANVAS_HEIGHT * 0.3;
        this.ctx.fillText('博物馆逃生', this.CANVAS_WIDTH / 2, titleY);
        
        // 绘制副标题
        this.ctx.fillStyle = '#cccccc';
        this.ctx.font = '32px Arial';
        const subtitleY = titleY + 80;
        this.ctx.fillText('Museum Escape Game', this.CANVAS_WIDTH / 2, subtitleY);
        
        // 绘制游戏说明
        this.ctx.fillStyle = '#aaaaaa';
        this.ctx.font = '24px Arial';
        const instructionY = subtitleY + 80;
        this.ctx.fillText('收集展品，扑灭火灾，在道路坍塌前逃出博物馆！', this.CANVAS_WIDTH / 2, instructionY);
        
        // 绘制开始按钮
        const buttonWidth = 200;
        const buttonHeight = 60;
        const buttonX = (this.CANVAS_WIDTH - buttonWidth) / 2;
        const buttonY = this.CANVAS_HEIGHT * 0.7;
        
        // 保存按钮位置用于点击检测
        this.startButton = {
            x: buttonX,
            y: buttonY,
            width: buttonWidth,
            height: buttonHeight
        };
        
        // 绘制按钮背景
        this.ctx.fillStyle = '#4CAF50';
        this.ctx.fillRect(buttonX, buttonY, buttonWidth, buttonHeight);
        
        // 绘制按钮边框
        this.ctx.strokeStyle = '#45a049';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(buttonX, buttonY, buttonWidth, buttonHeight);
        
        // 绘制按钮文字
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 28px Arial';
        this.ctx.fillText('开始游戏', this.CANVAS_WIDTH / 2, buttonY + buttonHeight / 2);
        
        // 绘制控制说明
        this.ctx.fillStyle = '#888888';
        this.ctx.font = '18px Arial';
        const controlY = this.CANVAS_HEIGHT * 0.9;
        this.ctx.fillText('使用 WASD 或方向键移动 | 按 R 键重新开始', this.CANVAS_WIDTH / 2, controlY);
    }

    // 新增：绘制游戏结束弹出框
    drawGameEndModal() {
        const modal = this.gameEndModal;
        
        // 半透明背景遮罩
        this.ctx.fillStyle = `rgba(0, 0, 0, ${0.7 * modal.alpha})`;
        this.ctx.fillRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
        
        // 弹出框尺寸和位置
        const modalWidth = 400;
        const modalHeight = 250;
        const modalX = (this.CANVAS_WIDTH - modalWidth) / 2;
        const modalY = (this.CANVAS_HEIGHT - modalHeight) / 2;
        
        // 弹出框背景
        this.ctx.fillStyle = `rgba(255, 255, 255, ${modal.alpha})`;
        this.ctx.fillRect(modalX, modalY, modalWidth, modalHeight);
        
        // 弹出框边框
        this.ctx.strokeStyle = modal.type === 'success' ? '#4CAF50' : '#F44336';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(modalX, modalY, modalWidth, modalHeight);
        
        // 标题
        this.ctx.fillStyle = modal.type === 'success' ? '#4CAF50' : '#F44336';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.globalAlpha = modal.alpha;
        this.ctx.fillText(modal.title, modalX + modalWidth / 2, modalY + 60);
        
        // 消息内容
        this.ctx.fillStyle = '#333';
        this.ctx.font = '18px Arial';
        const lines = modal.message.split('\n');
        lines.forEach((line, index) => {
            this.ctx.fillText(line, modalX + modalWidth / 2, modalY + 110 + index * 25);
        });
        
        // 重新开始按钮
        const buttonWidth = 120;
        const buttonHeight = 40;
        const buttonX = modalX + (modalWidth - buttonWidth) / 2;
        const buttonY = modalY + modalHeight - 70;
        
        this.ctx.fillStyle = '#2196F3';
        this.ctx.fillRect(buttonX, buttonY, buttonWidth, buttonHeight);
        
        this.ctx.fillStyle = 'white';
        this.ctx.font = '16px Arial';
        this.ctx.fillText('重新开始', buttonX + buttonWidth / 2, buttonY + 25);
        
        this.ctx.globalAlpha = 1;
        
        // 存储按钮位置用于点击检测
        this.restartButton = {
            x: buttonX,
            y: buttonY,
            width: buttonWidth,
            height: buttonHeight
        };
    }
    
    // 绘制UI界面
    drawUI() {
        // 绘制左上角信息栏
        this.drawInfoPanel();
        
        // 绘制底部控制按钮
        this.drawControlButtons();
    }
    
    // 绘制左上角信息栏
    drawInfoPanel() {
        const panelX = 20;
        const panelY = 20;
        const panelWidth = 200;
        const panelHeight = 80;
        
        // 绘制信息栏背景
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(panelX, panelY, panelWidth, panelHeight);
        
        // 绘制边框
        this.ctx.strokeStyle = '#555';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);
        
        // 设置文字样式
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '16px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'top';
        
        // 显示展品数量
        this.ctx.fillStyle = '#e74c3c';
        this.ctx.fillText(`获取展品数量: ${this.gameState.artifacts}`, panelX + 10, panelY + 15);
        
        // 显示道具数量
        this.ctx.fillStyle = '#3498db';
        this.ctx.fillText(`道具数量: ${this.gameState.tools}`, panelX + 10, panelY + 40);
    }
    
    // 绘制底部控制按钮
    drawControlButtons() {
        const buttonSize = 60;
        const buttonSpacing = 20;
        const bottomMargin = 30;
        
        // 计算按钮位置
        const centerX = this.CANVAS_WIDTH / 2;
        const buttonY = this.CANVAS_HEIGHT - bottomMargin - buttonSize;
        
        // 方向按钮位置
        const upButton = { x: centerX - buttonSize/2, y: buttonY - buttonSize - buttonSpacing };
        const downButton = { x: centerX - buttonSize/2, y: buttonY };
        const leftButton = { x: centerX - buttonSize - buttonSpacing - buttonSize/2, y: buttonY };
        const rightButton = { x: centerX + buttonSpacing + buttonSize/2, y: buttonY };
        
        // 重新开始按钮位置
        const restartButton = { x: centerX + 150, y: buttonY };
        
        // 存储按钮位置供点击检测使用
        this.uiButtons = {
            up: { ...upButton, width: buttonSize, height: buttonSize },
            down: { ...downButton, width: buttonSize, height: buttonSize },
            left: { ...leftButton, width: buttonSize, height: buttonSize },
            right: { ...rightButton, width: buttonSize, height: buttonSize },
            restart: { ...restartButton, width: 100, height: buttonSize }
        };
        
        // 绘制方向按钮
        this.drawButton(upButton.x, upButton.y, buttonSize, buttonSize, '↑', '#3498db');
        this.drawButton(downButton.x, downButton.y, buttonSize, buttonSize, '↓', '#3498db');
        this.drawButton(leftButton.x, leftButton.y, buttonSize, buttonSize, '←', '#3498db');
        this.drawButton(rightButton.x, rightButton.y, buttonSize, buttonSize, '→', '#3498db');
        
        // 绘制重新开始按钮
        this.drawButton(restartButton.x, restartButton.y, 100, buttonSize, '重新开始', '#e74c3c');
    }
    
    // 绘制单个按钮
    drawButton(x, y, width, height, text, color) {
        // 绘制按钮背景
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, width, height);
        
        // 绘制按钮边框
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, width, height);
        
        // 绘制按钮文字
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = width > 80 ? '14px Arial' : '24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, x + width/2, y + height/2);
    }
    
    // 绘制倒计时
    drawTimer() {
        // 双重检查：如果游戏已获胜，不显示倒计时
        if (this.gameState.won || this.gameState.gameOver) {
            return;
        }
        
        const remainingTime = this.getRemainingTime();
        const minutes = Math.floor(remainingTime / 60);
        const seconds = remainingTime % 60;
        
        this.ctx.fillStyle = remainingTime <= 30 ? '#e74c3c' : '#ffffff';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'top';
        
        // 添加阴影效果
        this.ctx.shadowColor = '#000000';
        this.ctx.shadowBlur = 4;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;
        
        const timeText = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        this.ctx.fillText(timeText, this.CANVAS_WIDTH / 2, 20);
        
        // 重置阴影
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
        
        // 绘制进度条
        const gameElapsed = Date.now() - this.gameStartTime;
        const progress = Math.min(gameElapsed / this.totalGameTime, 1);
        
        const barWidth = 300;
        const barHeight = 10;
        const barX = (this.CANVAS_WIDTH - barWidth) / 2;
        const barY = 60;
        
        // 背景条
        this.ctx.fillStyle = '#333333';
        this.ctx.fillRect(barX, barY, barWidth, barHeight);
        
        // 进度条
        this.ctx.fillStyle = progress > 0.75 ? '#e74c3c' : progress > 0.5 ? '#f39c12' : '#27ae60';
        this.ctx.fillRect(barX, barY, barWidth * progress, barHeight);
    }
    
    // 绘制背景图片
    drawBackground() {
        if (this.backgroundLoaded && this.backgroundImage) {
            // 将背景图片缩放到适合Canvas尺寸
            this.ctx.drawImage(
                this.backgroundImage, 
                0, 0, 
                this.CANVAS_WIDTH, 
                this.CANVAS_HEIGHT
            );
            
            // 添加半透明遮罩以确保游戏元素清晰可见
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.fillRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
        } else {
            // 如果背景图片未加载，使用默认渐变背景
            const gradient = this.ctx.createLinearGradient(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
            gradient.addColorStop(0, '#2c2c2c');
            gradient.addColorStop(1, '#1a1a1a');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
        }
    }
    
    // 绘制点之间的连接线
    drawConnectingLines() {
        this.ctx.lineWidth = 3;
        
        // 绘制水平连接线
        for (let y = 0; y <= this.GRID_ROWS; y++) {
            for (let x = 0; x < this.GRID_COLS; x++) {
                const startPos = this.gridToPixel(x, y);
                const endPos = this.gridToPixel(x + 1, y);
                
                // 检查这条边的状态
                const isUsed = this.isEdgeUsed(x, y, x + 1, y);
                const isCollapsed = this.isEdgeCollapsed(x, y, x + 1, y);
                
                // 设置颜色：坍塌=深红色，已使用=红色，正常=灰色
                if (isCollapsed) {
                    this.ctx.strokeStyle = '#8b0000'; // 深红色表示坍塌
                    this.ctx.lineWidth = 5; // 更粗的线表示坍塌
                } else if (isUsed) {
                    this.ctx.strokeStyle = '#e74c3c'; // 红色表示已使用
                    this.ctx.lineWidth = 3;
                } else {
                    this.ctx.strokeStyle = '#666666'; // 灰色表示可用
                    this.ctx.lineWidth = 3;
                }
                
                this.ctx.beginPath();
                this.ctx.moveTo(startPos.x, startPos.y);
                this.ctx.lineTo(endPos.x, endPos.y);
                this.ctx.stroke();
            }
        }
        
        // 绘制垂直连接线
        for (let x = 0; x <= this.GRID_COLS; x++) {
            for (let y = 0; y < this.GRID_ROWS; y++) {
                const startPos = this.gridToPixel(x, y);
                const endPos = this.gridToPixel(x, y + 1);
                
                // 检查这条边的状态
                const isUsed = this.isEdgeUsed(x, y, x, y + 1);
                const isCollapsed = this.isEdgeCollapsed(x, y, x, y + 1);
                
                // 设置颜色：坍塌=深红色，已使用=红色，正常=灰色
                if (isCollapsed) {
                    this.ctx.strokeStyle = '#8b0000'; // 深红色表示坍塌
                    this.ctx.lineWidth = 5; // 更粗的线表示坍塌
                } else if (isUsed) {
                    this.ctx.strokeStyle = '#e74c3c'; // 红色表示已使用
                    this.ctx.lineWidth = 3;
                } else {
                    this.ctx.strokeStyle = '#666666'; // 灰色表示可用
                    this.ctx.lineWidth = 3;
                }
                
                this.ctx.beginPath();
                this.ctx.moveTo(startPos.x, startPos.y);
                this.ctx.lineTo(endPos.x, endPos.y);
                this.ctx.stroke();
            }
        }
    }
    
    // 绘制网格顶点
    drawVertices() {
        this.ctx.fillStyle = '#888888';
        
        for (let y = 0; y <= this.GRID_ROWS; y++) {
            for (let x = 0; x <= this.GRID_COLS; x++) {
                const pixelPos = this.gridToPixel(x, y);
                this.ctx.beginPath();
                this.ctx.arc(pixelPos.x, pixelPos.y, 6, 0, 2 * Math.PI);
                this.ctx.fill();
            }
        }
    }
    
    // 绘制游戏元素
    drawGameElements() {
        for (let [key, elementType] of this.vertexElements) {
            const [gridX, gridY] = key.split(',').map(Number);
            const pixelPos = this.gridToPixel(gridX, gridY);
            
            this.drawElement(elementType, pixelPos.x, pixelPos.y);
        }
    }
    
    // 绘制单个游戏元素
    drawElement(elementType, x, y) {
        const size = Math.max(24, this.GRID_SIZE * 0.4);
        const bgRadius = size * 0.8;
        const imageSize = size * 3; // 图片大小放大一倍（原来是1.5，现在是3）
        
        switch (elementType) {
            case this.ELEMENT_TYPES.TOOL:
                if (this.unfireLoaded) {
                    // 绘制灭火器图片
                    this.ctx.drawImage(
                        this.unfireImage,
                        x - imageSize / 2,
                        y - imageSize / 2,
                        imageSize,
                        imageSize
                    );
                } else {
                    // 备用方案：绘制原来的emoji
                    this.ctx.fillStyle = '#f1c40f';
                    this.ctx.beginPath();
                    this.ctx.arc(x, y, bgRadius, 0, 2 * Math.PI);
                    this.ctx.fill();
                    this.ctx.fillStyle = '#000';
                    this.ctx.font = `${size}px Arial`;
                    this.ctx.textAlign = 'center';
                    this.ctx.textBaseline = 'middle';
                    this.ctx.fillText('🧯', x, y);
                }
                break;
                
            case this.ELEMENT_TYPES.FIRE:
                if (this.fireLoaded) {
                    // 绘制火焰图片
                    this.ctx.drawImage(
                        this.fireImage,
                        x - imageSize / 2,
                        y - imageSize / 2,
                        imageSize,
                        imageSize
                    );
                } else {
                    // 备用方案：绘制原来的emoji
                    this.ctx.fillStyle = '#e74c3c';
                    this.ctx.beginPath();
                    this.ctx.arc(x, y, bgRadius, 0, 2 * Math.PI);
                    this.ctx.fill();
                    this.ctx.fillStyle = '#000';
                    this.ctx.font = `${size}px Arial`;
                    this.ctx.textAlign = 'center';
                    this.ctx.textBaseline = 'middle';
                    this.ctx.fillText('🔥', x, y);
                }
                break;
                
            case this.ELEMENT_TYPES.ARTIFACT:
                if (this.goodsLoaded) {
                    // 绘制展品图片
                    this.ctx.drawImage(
                        this.goodsImage,
                        x - imageSize / 2,
                        y - imageSize / 2,
                        imageSize,
                        imageSize
                    );
                } else {
                    // 备用方案：绘制原来的emoji
                    this.ctx.fillStyle = '#9b59b6';
                    this.ctx.beginPath();
                    this.ctx.arc(x, y, bgRadius, 0, 2 * Math.PI);
                    this.ctx.fill();
                    this.ctx.fillStyle = '#000';
                    this.ctx.font = `${size}px Arial`;
                    this.ctx.textAlign = 'center';
                    this.ctx.textBaseline = 'middle';
                    this.ctx.fillText('💎', x, y);
                }
                break;
                
            case this.ELEMENT_TYPES.EXIT:
                if (this.exitLoaded) {
                    // 绘制出口图片
                    const exitSize = imageSize * 1.2; // 出口稍大一些，也放大一倍
                    this.ctx.drawImage(
                        this.exitImage,
                        x - exitSize / 2,
                        y - exitSize / 2,
                        exitSize,
                        exitSize
                    );
                } else {
                    // 备用方案：绘制原来的emoji
                    this.ctx.fillStyle = '#27ae60';
                    this.ctx.beginPath();
                    this.ctx.arc(x, y, bgRadius * 1.2, 0, 2 * Math.PI);
                    this.ctx.fill();
                    this.ctx.fillStyle = '#000';
                    this.ctx.font = `${size}px Arial`;
                    this.ctx.textAlign = 'center';
                    this.ctx.textBaseline = 'middle';
                    this.ctx.fillText('🚪', x, y);
                }
                break;
        }
    }
    
    drawPlayer() {
        const pixelPos = this.gridToPixel(this.gameState.player.gridX, this.gameState.player.gridY);
        
        // 更新动画时间
        this.animationTime = Date.now();
        
        // 检查是否还在移动动画中
        if (this.isMoving && (this.animationTime - this.movingStartTime) > this.walkAnimationDuration) {
            this.isMoving = false;
        }
        
        // 计算上下摇摆偏移
        let bobOffset = 0;
        if (this.isMoving) {
            // 使用正弦波创建上下摇摆效果
            const progress = (this.animationTime - this.movingStartTime) / this.walkAnimationDuration;
            const frequency = 4; // 摇摆频率
            const amplitude = 3; // 摇摆幅度
            bobOffset = Math.sin(progress * Math.PI * frequency) * amplitude;
        }
        
        const drawY = pixelPos.y + bobOffset;
        
        if (this.heroLoaded) {
            // 使用hero图片绘制主角，保持原始比例但增加宽度，并放大一倍
            const baseSize = this.PLAYER_SIZE * 2; // 放大一倍
            const drawWidth = baseSize * 1.3; // 增加宽度
            const drawHeight = baseSize; // 保持高度
            
            this.ctx.drawImage(
                this.heroImage,
                pixelPos.x - drawWidth / 2,
                drawY - drawHeight / 2,
                drawWidth,
                drawHeight
            );
        } else {
            // 备用方案：绘制圆形和表情
            const radius = this.PLAYER_SIZE * 2; // 放大一倍
            
            // 绘制玩家背景圆圈
            this.ctx.fillStyle = '#3498db';
            this.ctx.beginPath();
            this.ctx.arc(pixelPos.x, drawY, radius, 0, 2 * Math.PI);
            this.ctx.fill();
            
            // 绘制玩家表情
            this.ctx.fillStyle = '#000';
            this.ctx.font = `${radius * 1.2}px Arial`; // 字体也放大
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('😊', pixelPos.x, drawY);
        }
    }
    
    handleExit() {
        // 无论展品数量如何，到达出口就结束游戏
        this.gameState.gameOver = true;
        
        // 停止背景音乐
        if (!this.bgmAudio.paused) {
            this.bgmAudio.pause();
        }
        
        // 根据展品数量判断胜负并显示弹出框
        if (this.gameState.artifacts >= 3) {
            this.gameState.won = true;
            this.showGameEndModal('胜利！', '恭喜！成功逃出博物馆！\n收集到了所有展品！', 'success');
        } else {
            this.gameState.won = false;
            this.showGameEndModal('失败！', `游戏结束！\n只收集到 ${this.gameState.artifacts} 个展品\n未能完成任务！`, 'error');
        }
        
        // 强制重绘一次以立即隐藏倒计时
        this.draw();
    }
    
    // 新增：显示游戏结束弹出框
    showGameEndModal(title, message, type) {
        this.gameEndModal = {
            show: true,
            title: title,
            message: message,
            type: type,
            alpha: 0
        };
        
        // 淡入动画
        const fadeIn = () => {
            if (this.gameEndModal.alpha < 1) {
                this.gameEndModal.alpha += 0.05;
                this.draw();
                requestAnimationFrame(fadeIn);
            }
        };
        fadeIn();
    }
    
    showMessage(text, type = 'info') {
        const statusElement = document.getElementById('gameStatus');
        if (statusElement) {
            statusElement.textContent = text;
            statusElement.className = type === 'success' ? 'win' : (type === 'error' ? 'error' : '');
        }
        
        if (type === 'info') {
            setTimeout(() => {
                if (statusElement && !this.gameState.gameOver) {
                    statusElement.textContent = '';
                }
            }, 3000);
        }
    }
    
    updateUI() {
        const toolElement = document.getElementById('toolCount');
        const artifactElement = document.getElementById('artifactCount');
        
        if (toolElement) toolElement.textContent = this.gameState.tools;
        if (artifactElement) artifactElement.textContent = this.gameState.artifacts;
    }
    
    restart() {
        // 重置游戏状态
        this.currentGameState = this.GAME_STATES.START_SCREEN;
        this.gameEndModal = null;
        
        // 停止背景音乐
        if (this.bgmAudio) {
            this.bgmAudio.pause();
            this.bgmAudio.currentTime = 0;
        }
        
        // 移除音乐按钮
        const musicButton = document.getElementById('musicButton');
        if (musicButton) {
            musicButton.remove();
        }
        
        // 重新初始化游戏数据
        this.initGameData();
    }
    
    setupEventListeners() {
        // 键盘事件监听
        document.addEventListener('keydown', (event) => {
            event.preventDefault();
            
            // 第一次按键时尝试播放音乐
            if (this.bgmAudio.paused) {
                this.playBackgroundMusic();
            }
            
            // R键重新开始游戏（任何时候都可以）
            if (event.key.toLowerCase() === 'r') {
                this.restart();
                return;
            }

            // 在开始页面，空格键或回车键开始游戏
            if (this.currentGameState === this.GAME_STATES.START_SCREEN) {
                if (event.key === ' ' || event.key === 'Enter') {
                    this.startGame();
                    return;
                }
            }
            
            // 只在游戏进行中处理移动
            if (this.currentGameState !== this.GAME_STATES.PLAYING || this.gameState.gameOver) {
                return;
            }
            
            // 其他按键只在游戏进行中有效
            if (this.gameState.gameOver || this.gameState.won) return;
            
            switch(event.key.toLowerCase()) {
                case 'w':
                case 'arrowup':
                    this.movePlayer(0, -1);
                    break;
                case 's':
                case 'arrowdown':
                    this.movePlayer(0, 1);
                    break;
                case 'a':
                case 'arrowleft':
                    this.movePlayer(-1, 0);
                    break;
                case 'd':
                case 'arrowright':
                    this.movePlayer(1, 0);
                    break;
            }
        });
        
        // 添加鼠标点击事件监听
        this.canvas.addEventListener('click', (event) => {
            this.handleCanvasClick(event);
        });
        
        this.setupTouchControls();
    }
    
    setupTouchControls() {
        let touchStartX = 0;
        let touchStartY = 0;
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            touchStartX = touch.clientX;
            touchStartY = touch.clientY;
            
            // 检查是否点击了UI按钮
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            
            const x = (touch.clientX - rect.left) * scaleX;
            const y = (touch.clientY - rect.top) * scaleY;
            
            if (this.uiButtons) {
                if (this.isPointInButton(x, y, this.uiButtons.up)) {
                    this.movePlayer(0, -1);
                    return;
                } else if (this.isPointInButton(x, y, this.uiButtons.down)) {
                    this.movePlayer(0, 1);
                    return;
                } else if (this.isPointInButton(x, y, this.uiButtons.left)) {
                    this.movePlayer(-1, 0);
                    return;
                } else if (this.isPointInButton(x, y, this.uiButtons.right)) {
                    this.movePlayer(1, 0);
                    return;
                } else if (this.isPointInButton(x, y, this.uiButtons.restart)) {
                    this.restart();
                    return;
                }
            }
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            const touch = e.changedTouches[0];
            const deltaX = touch.clientX - touchStartX;
            const deltaY = touch.clientY - touchStartY;
            
            // 判断滑动方向
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                if (deltaX > 30) {
                    this.movePlayer(1, 0); // 右
                } else if (deltaX < -30) {
                    this.movePlayer(-1, 0); // 左
                }
            } else {
                if (deltaY > 30) {
                    this.movePlayer(0, 1); // 下
                } else if (deltaY < -30) {
                    this.movePlayer(0, -1); // 上
                }
            }
        });
    }
    
    // 处理画布点击事件
    handleCanvasClick(event) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const x = (event.clientX - rect.left) * scaleX;
        const y = (event.clientY - rect.top) * scaleY;
        
        console.log('点击坐标:', x, y);
        console.log('游戏状态:', this.gameState);
        console.log('弹出框状态:', this.gameEndModal);
        console.log('重新开始按钮:', this.restartButton);

        // 如果在开始页面，检查开始按钮点击
        if (this.currentGameState === this.GAME_STATES.START_SCREEN) {
            if (this.startButton && this.isPointInButton(x, y, this.startButton)) {
                this.startGame();
                return;
            }
        }
        
        // 优先检查游戏结束弹出框的重新开始按钮
        if (this.gameEndModal && this.gameEndModal.show && this.restartButton) {
            console.log('检查弹出框按钮点击');
            if (this.isPointInButton(x, y, this.restartButton)) {
                console.log('点击了重新开始按钮');
                this.gameEndModal.show = false;
                this.restart();
                return;
            }
        }
        
        // 如果游戏结束且没有弹出框显示，则不处理其他点击
        if (this.gameState.gameOver && (!this.gameEndModal || !this.gameEndModal.show)) {
            console.log('游戏结束，忽略点击');
            return;
        }
        
        // 检查是否点击了UI按钮（只在游戏进行中）
        if (this.uiButtons && !this.gameState.gameOver) {
            if (this.isPointInButton(x, y, this.uiButtons.up)) {
                this.movePlayer(0, -1);
            } else if (this.isPointInButton(x, y, this.uiButtons.down)) {
                this.movePlayer(0, 1);
            } else if (this.isPointInButton(x, y, this.uiButtons.left)) {
                this.movePlayer(-1, 0);
            } else if (this.isPointInButton(x, y, this.uiButtons.right)) {
                this.movePlayer(1, 0);
            } else if (this.isPointInButton(x, y, this.uiButtons.restart)) {
                this.restart();
            }
        }
    }
    
    // 检查点是否在按钮内
    isPointInButton(x, y, button) {
        return x >= button.x && x <= button.x + button.width &&
               y >= button.y && y <= button.y + button.height;
    }
    
    startGameLoop() {
        const gameLoop = () => {
            this.draw();
            
            // 只在游戏进行中更新道路坍塌
            if (this.currentGameState === this.GAME_STATES.PLAYING && !this.gameState.gameOver) {
                this.updateRoadCollapse();
            }
            
            // 游戏循环始终继续，以便处理所有界面交互
            requestAnimationFrame(gameLoop);
        };
        requestAnimationFrame(gameLoop);
    }
    
    // 播放背景音乐
    playBackgroundMusic() {
        if (this.bgmLoaded && this.bgmAudio.paused) {
            const playPromise = this.bgmAudio.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    console.log('背景音乐开始播放');
                }).catch(error => {
                    console.log('背景音乐自动播放被阻止，需要用户交互:', error);
                    // 显示提示让用户点击开始音乐
                    this.showMusicPrompt();
                });
            }
        }
    }
    
    // 显示音乐提示
    showMusicPrompt() {
        // 创建音乐按钮
        if (!document.getElementById('musicButton')) {
            const musicButton = document.createElement('button');
            musicButton.id = 'musicButton';
            musicButton.textContent = '🔊 点击开启背景音乐';
            musicButton.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 1000;
                padding: 10px 15px;
                background: #4CAF50;
                color: white;
                border: none;
                border-radius: 5px;
                cursor: pointer;
                font-size: 14px;
            `;
            
            musicButton.addEventListener('click', () => {
                this.bgmAudio.play().then(() => {
                    console.log('用户手动开启背景音乐');
                    musicButton.remove();
                }).catch(error => {
                    console.log('音乐播放失败:', error);
                });
            });
            
            document.body.appendChild(musicButton);
        }
    }
    
    // 检查边是否坍塌
    isEdgeCollapsed(fromX, fromY, toX, toY) {
        const edge1 = `${fromX},${fromY}-${toX},${toY}`;
        const edge2 = `${toX},${toY}-${fromX},${fromY}`;
        return this.collapsedEdges.has(edge1) || this.collapsedEdges.has(edge2);
    }
    
    // 标记边为坍塌
    markEdgeAsCollapsed(fromX, fromY, toX, toY) {
        const edge = `${fromX},${fromY}-${toX},${toY}`;
        this.collapsedEdges.add(edge);
    }
    
    // 更新道路坍塌
    updateRoadCollapse() {
        const currentTime = Date.now();
        const gameElapsed = currentTime - this.gameStartTime;
        
        // 检查游戏是否超时
        if (gameElapsed >= this.totalGameTime) {
            this.gameState.gameOver = true;
            // 停止背景音乐
            if (!this.bgmAudio.paused) {
                this.bgmAudio.pause();
            }
            this.showMessage('时间到！道路全部坍塌了！', 'error');
            return;
        }
        
        // 检查是否需要坍塌新的道路
        if (currentTime - this.lastCollapseTime >= this.collapseInterval) {
            this.collapseNextRoads();
            this.lastCollapseTime = currentTime;
        }
    }
    
    // 坍塌下一批道路（从左下角到右上角）
    collapseNextRoads() {
        const totalEdges = (this.GRID_COLS * (this.GRID_ROWS + 1)) + ((this.GRID_COLS + 1) * this.GRID_ROWS);
        const gameElapsed = Date.now() - this.gameStartTime;
        const collapseProgress = Math.min(gameElapsed / this.totalGameTime, 1);
        const targetCollapsedCount = Math.floor(totalEdges * collapseProgress * 0.7); // 70%的道路会坍塌
        
        // 按从左下角到右上角的顺序坍塌道路
        const edgesToCollapse = [];
        
        // 收集所有边，按从左下角到右上角的距离排序
        for (let y = 0; y <= this.GRID_ROWS; y++) {
            for (let x = 0; x < this.GRID_COLS; x++) {
                // 水平边 - 修正距离计算，从左下角开始
                const distance = x + (this.GRID_ROWS - y); // 到左下角的距离
                edgesToCollapse.push({
                    fromX: x, fromY: y, toX: x + 1, toY: y,
                    distance: distance
                });
            }
        }
        
        for (let x = 0; x <= this.GRID_COLS; x++) {
            for (let y = 0; y < this.GRID_ROWS; y++) {
                // 垂直边 - 修正距离计算，从左下角开始
                const distance = x + (this.GRID_ROWS - y);
                edgesToCollapse.push({
                    fromX: x, fromY: y, toX: x, toY: y + 1,
                    distance: distance
                });
            }
        }
        
        // 按距离排序（距离小的先坍塌，即从左下角开始）
        edgesToCollapse.sort((a, b) => a.distance - b.distance);
        
        // 坍塌指定数量的边
        for (let i = 0; i < Math.min(targetCollapsedCount, edgesToCollapse.length); i++) {
            const edge = edgesToCollapse[i];
            if (!this.isEdgeCollapsed(edge.fromX, edge.fromY, edge.toX, edge.toY) &&
                !this.isEdgeUsed(edge.fromX, edge.fromY, edge.toX, edge.toY)) {
                this.markEdgeAsCollapsed(edge.fromX, edge.fromY, edge.toX, edge.toY);
            }
        }
    }
    
    // 获取剩余时间（秒）
    getRemainingTime() {
        const gameElapsed = Date.now() - this.gameStartTime;
        const remaining = Math.max(0, this.totalGameTime - gameElapsed);
        return Math.ceil(remaining / 1000);
    }
}

class GameUtils {
    static createCanvas(width, height) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        return canvas;
    }
    
    static loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
    }
    
    static playSound(frequency, duration) {
        if (typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined') {
            const audioContext = new (AudioContext || webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration);
        }
    }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MuseumEscapeGame, GameUtils };
};