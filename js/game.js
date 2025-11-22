/**
 * 游戏主控制器
 * 协调所有模块，控制游戏流程
 */

import { CONFIG, generateId } from './config.js';
import { Renderer } from './renderer.js';
import { InputManager } from './input.js';
import { UIManager } from './ui.js';
import { StorageManager } from './storage.js';
import { Player } from './player.js';
import { Wall, WallFactory } from './wall.js';

/**
 * 游戏主类
 */
export class Game {
    /**
     * 构造函数
     * @param {HTMLCanvasElement} canvas - Canvas元素
     */
    constructor(canvas) {
        // 核心模块
        this.renderer = new Renderer(canvas);
        this.inputManager = new InputManager(canvas);
        this.uiManager = new UIManager();

        // 游戏状态
        this.state = CONFIG.GAME_STATES.PLAYING;
        this.isPaused = false;

        // 游戏设置
        this.settings = StorageManager.loadSettings();

        // 玩家
        this.player1 = new Player(1, CONFIG.PLAYER.PLAYER1);
        this.player2 = new Player(2, CONFIG.PLAYER.PLAYER2);

        // 存储玩家2的控制模式
        this.player2.controlMode = 'move';

        // 更新玩家设置
        this.player1.updateSettings(this.settings);
        this.player2.updateSettings(this.settings);

        // 墙壁
        this.walls = [];

        // 分数
        this.scores = StorageManager.loadScores();

        // 游戏循环相关
        this.lastTime = 0;
        this.fps = 60;
        this.fpsCounter = 0;
        this.fpsTime = 0;

        // 击中动画
        this.hitAnimations = [];

        // 初始化
        this.init();

        // 监听窗口大小变化
        this.renderer.onResize = () => {
            this.onWindowResize();
        };
    }

    /**
     * 初始化游戏
     */
    init() {
        // 生成初始地图
        this.generateMap();

        // 设置UI
        this.uiManager.setSettings(this.settings);
        this.uiManager.updateScores(this.scores.player1, this.scores.player2);

        // 注册UI回调
        this.uiManager.on('onRefreshMap', () => this.refreshMap());
        this.uiManager.on('onSaveMap', () => this.saveMap());
        this.uiManager.on('onLoadMap', (map) => this.loadMap(map));
        this.uiManager.on('onSettingsChange', (settings) => this.onSettingsChange(settings));
        this.uiManager.on('onClearData', () => this.onClearData());
    }

    /**
     * 生成地图
     */
    generateMap() {
        const size = this.renderer.getSize();

        // 定义玩家安全区域
        const safeZones = [
            { x: this.player1.spawnX, y: this.player1.spawnY, radius: CONFIG.WALL.PLAYER_SAFE_ZONE },
            { x: this.player2.spawnX, y: this.player2.spawnY, radius: CONFIG.WALL.PLAYER_SAFE_ZONE }
        ];

        // 生成随机墙壁
        this.walls = WallFactory.createRandomWalls(
            this.settings.WALL_COUNT,
            size.width,
            size.height,
            safeZones
        );
    }

    /**
     * 刷新地图
     */
    refreshMap() {
        this.generateMap();
        this.resetPlayers();
    }

    /**
     * 保存地图
     */
    saveMap() {
        // 生成地图缩略图
        const thumbnail = this.renderer.canvas.toDataURL('image/png', 0.5);

        // 创建地图数据
        const mapData = {
            id: generateId(),
            name: `地图 ${StorageManager.loadMaps().length + 1}`,
            thumbnail: thumbnail,
            walls: this.walls.map(w => w.toJSON()),
            createdAt: Date.now()
        };

        // 保存
        StorageManager.saveMap(mapData);
    }

    /**
     * 加载地图
     * @param {Object} mapData - 地图数据
     */
    loadMap(mapData) {
        this.walls = mapData.walls.map(w => Wall.fromJSON(w));
        this.resetPlayers();
    }

    /**
     * 设置改变回调
     * @param {Object} settings - 新设置
     */
    onSettingsChange(settings) {
        this.settings = settings;
        this.player1.updateSettings(settings);
        this.player2.updateSettings(settings);
        StorageManager.saveSettings(settings);

        // 调试输出
        console.log('设置已更新:', settings);

        // 如果墙壁数量改变，重新生成地图
        const currentWallCount = this.walls.length;
        if (currentWallCount !== settings.WALL_COUNT) {
            this.generateMap();
            this.resetPlayers();
        }
    }

    /**
     * 清空数据回调
     */
    onClearData() {
        this.scores = { player1: 0, player2: 0 };
        this.settings = { ...CONFIG.SETTINGS };
        this.uiManager.setSettings(this.settings);
        this.uiManager.updateScores(0, 0);
        this.refreshMap();
    }

    /**
     * 重置玩家到出生点
     */
    resetPlayers() {
        this.player1.reset();
        this.player2.reset();
    }

    /**
     * 启动游戏循环
     */
    start() {
        this.lastTime = performance.now();
        this.gameLoop();
    }

    /**
     * 游戏主循环
     */
    gameLoop = (currentTime = performance.now()) => {
        // 计算帧时间
        let deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // 限制最大帧时间（防止卡顿时物理计算异常）
        deltaTime = Math.min(deltaTime, CONFIG.PERFORMANCE.MAX_DELTA_TIME / 1000);

        // FPS计算
        this.fpsCounter++;
        this.fpsTime += deltaTime;
        if (this.fpsTime >= 1) {
            this.fps = this.fpsCounter;
            this.fpsCounter = 0;
            this.fpsTime = 0;
        }

        // 处理输入
        this.handleInput();

        // 更新游戏状态
        if (!this.isPaused && !this.uiManager.isAnyPanelOpen()) {
            this.update(deltaTime);
        }

        // 渲染
        this.render();

        // 继续循环
        requestAnimationFrame(this.gameLoop);
    }

    /**
     * 处理输入
     */
    handleInput() {
        // 检查ESC键
        if (this.inputManager.isEscapePressed()) {
            // 如果有面板打开，关闭所有面板
            if (this.uiManager.isAnyPanelOpen()) {
                this.uiManager.closeAllPanels();
            } else {
                // 否则打开设置面板
                this.uiManager.toggleSettings();
            }
            this.inputManager.clearKey('escape');
        }

        // 如果有面板打开，不处理游戏输入
        if (this.uiManager.isAnyPanelOpen()) {
            return;
        }

        // 玩家1输入
        const p1Input = this.inputManager.getPlayer1Input();
        this.player1.move(p1Input.moveX, p1Input.moveY);

        if (p1Input.rotateCCW) {
            this.player1.rotateGun(-this.player1.rotateSpeed * 0.05);
        }
        if (p1Input.rotateCW) {
            this.player1.rotateGun(this.player1.rotateSpeed * 0.05);
        }
        if (p1Input.shoot) {
            // 限制子弹速度在合理范围内 (50-1000)
            const bulletSpeed = Math.min(1000, Math.max(50, this.settings.BULLET_SPEED));
            this.player1.shoot(bulletSpeed);
            this.inputManager.clearKey(' ');
        }

        // 玩家2输入
        const p2Input = this.inputManager.getPlayer2Input(this.player2, this.settings.PLAYER2_AIM_MODE);
        this.player2.controlMode = p2Input.mode;

        if (p2Input.mode === 'move') {
            // moveX和moveY现在是归一化的方向向量，需要乘以速度
            this.player2.move(p2Input.moveX, p2Input.moveY);
        } else if (p2Input.mode === 'aim') {
            // 如果有目标角度（鼠标方向模式），直接设置
            if (p2Input.targetAngle !== null) {
                this.player2.setGunAngle(p2Input.targetAngle);
            } else {
                // 增量旋转模式
                this.player2.rotateGun(p2Input.rotateAngle * this.player2.rotateSpeed * 0.1);
            }
        }

        if (p2Input.shoot) {
            // 限制子弹速度在合理范围内 (50-1000)
            const bulletSpeed = Math.min(1000, Math.max(50, this.settings.BULLET_SPEED));
            this.player2.shoot(bulletSpeed);
        }

        // 更新输入管理器
        this.inputManager.update();
    }

    /**
     * 更新游戏状态
     * @param {number} deltaTime - 帧时间
     */
    update(deltaTime) {
        const size = this.renderer.getSize();

        // 更新玩家
        this.player1.update(deltaTime, this.walls, size.width, size.height);
        this.player2.update(deltaTime, this.walls, size.width, size.height);

        // 更新子弹
        [this.player1, this.player2].forEach(player => {
            if (player.bullet && player.bullet.active) {
                player.bullet.update(deltaTime, this.walls, size.width, size.height);

                // 检查子弹是否击中玩家
                if (player.bullet.checkPlayerHit(this.player1)) {
                    this.onPlayerHit(player.bullet, this.player1);
                }
                if (player.bullet.checkPlayerHit(this.player2)) {
                    this.onPlayerHit(player.bullet, this.player2);
                }
            }
        });

        // 更新击中动画
        this.updateHitAnimations(deltaTime);
    }

    /**
     * 子弹击中玩家处理
     * @param {Bullet} bullet - 子弹对象
     * @param {Player} player - 被击中的玩家
     */
    onPlayerHit(bullet, player) {
        // 创建击中动画
        this.createHitAnimation(bullet.x, bullet.y, player.color);

        // 销毁子弹
        bullet.destroy();

        // 如果玩家还活着，触发死亡
        if (player.isAlive) {
            this.onPlayerDeath(player);
        }
    }

    /**
     * 创建击中动画
     * @param {number} x - 击中位置X
     * @param {number} y - 击中位置Y
     * @param {string} color - 玩家颜色
     */
    createHitAnimation(x, y, color) {
        // 创建6-8个粒子
        const particleCount = 6 + Math.floor(Math.random() * 3);

        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.5;
            const speed = 100 + Math.random() * 100;

            this.hitAnimations.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,  // 生命值从1.0到0
                maxLife: 0.5 + Math.random() * 0.3,  // 持续0.5-0.8秒
                radius: 3 + Math.random() * 2,  // 半径3-5像素
                color: color
            });
        }
    }

    /**
     * 更新击中动画
     * @param {number} deltaTime - 帧时间
     */
    updateHitAnimations(deltaTime) {
        for (let i = this.hitAnimations.length - 1; i >= 0; i--) {
            const anim = this.hitAnimations[i];

            // 更新位置
            anim.x += anim.vx * deltaTime;
            anim.y += anim.vy * deltaTime;

            // 应用重力
            anim.vy += 300 * deltaTime;

            // 减少生命值
            anim.life -= deltaTime / anim.maxLife;

            // 移除已结束的动画
            if (anim.life <= 0) {
                this.hitAnimations.splice(i, 1);
            }
        }
    }

    /**
     * 玩家死亡处理
     * @param {Player} player - 死亡的玩家
     */
    onPlayerDeath(player) {
        if (!player.isAlive) return;

        player.takeDamage();

        // 更新分数（对方得分）
        if (player.id === 1) {
            this.scores.player2++;  // 玩家1被击中，玩家2得分
        } else {
            this.scores.player1++;  // 玩家2被击中，玩家1得分
        }

        // 保存分数
        StorageManager.saveScores(this.scores);
        this.uiManager.updateScores(this.scores.player1, this.scores.player2);

        // 延迟重置玩家
        setTimeout(() => {
            this.resetPlayers();
        }, 1000);
    }

    /**
     * 渲染游戏画面
     */
    render() {
        // 清空画布
        this.renderer.clear();

        // 绘制背景
        this.renderer.drawBackground();

        // 绘制墙壁
        this.walls.forEach(wall => this.renderer.drawWall(wall));

        // 绘制玩家
        this.renderer.drawPlayer(this.player1, this.settings.SHOW_COLLISION_BOXES);
        this.renderer.drawPlayer(this.player2, this.settings.SHOW_COLLISION_BOXES);

        // 绘制子弹
        if (this.player1.bullet && this.player1.bullet.active) {
            this.renderer.drawBullet(this.player1.bullet);
        }
        if (this.player2.bullet && this.player2.bullet.active) {
            this.renderer.drawBullet(this.player2.bullet);
        }

        // 绘制击中动画粒子
        this.hitAnimations.forEach(particle => {
            this.renderer.drawHitParticle(particle);
        });

        // 绘制玩家2鼠标准星
        if (this.player2.controlMode && !this.uiManager.isAnyPanelOpen()) {
            const mousePos = this.inputManager.getMousePosition();
            this.renderer.drawCrosshair(mousePos.x, mousePos.y, this.player2.controlMode);
        }

        // 绘制调试信息
        if (CONFIG.DEBUG.ENABLED) {
            this.renderer.drawDebug({ fps: this.fps });
        }
    }

    /**
     * 窗口大小改变处理
     */
    onWindowResize() {
        // 重新生成地图和重置玩家位置
        this.generateMap();
        this.resetPlayers();
    }

    /**
     * 暂停游戏
     */
    pause() {
        this.isPaused = true;
    }

    /**
     * 恢复游戏
     */
    resume() {
        this.isPaused = false;
    }
}

export default Game;
