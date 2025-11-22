/**
 * 输入管理模块
 * 处理键盘和鼠标输入
 */

import { CONFIG } from './config.js';

/**
 * 输入管理器类
 */
export class InputManager {
    /**
     * 构造函数
     * @param {HTMLCanvasElement} canvas - Canvas元素
     */
    constructor(canvas) {
        this.canvas = canvas;

        // 键盘状态
        this.keys = {};

        // 鼠标状态
        this.mouse = {
            x: 0,
            y: 0,
            prevX: 0,
            prevY: 0,
            dx: 0,
            dy: 0,
            isDown: false,
            isDragging: false,
            dragStartX: 0,
            dragStartY: 0,
            wheelDelta: 0
        };

        // 玩家2控制模式
        this.player2Mode = 'move';  // 'move' 或 'aim'

        // 绑定事件
        this.bindEvents();
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 键盘事件
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));

        // 鼠标事件
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('wheel', (e) => this.onWheel(e));

        // 防止右键菜单
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    /**
     * 键盘按下事件
     * @param {KeyboardEvent} event
     */
    onKeyDown(event) {
        const key = event.key.toLowerCase();
        this.keys[key] = true;

        // 阻止某些默认行为
        if (key === ' ' || key === 'escape') {
            event.preventDefault();
        }
    }

    /**
     * 键盘抬起事件
     * @param {KeyboardEvent} event
     */
    onKeyUp(event) {
        const key = event.key.toLowerCase();
        this.keys[key] = false;
    }

    /**
     * 鼠标按下事件
     * @param {MouseEvent} event
     */
    onMouseDown(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = event.clientX - rect.left;
        this.mouse.y = event.clientY - rect.top;
        this.mouse.isDown = true;
        this.mouse.dragStartX = this.mouse.x;
        this.mouse.dragStartY = this.mouse.y;
    }

    /**
     * 鼠标移动事件
     * @param {MouseEvent} event
     */
    onMouseMove(event) {
        const rect = this.canvas.getBoundingClientRect();

        this.mouse.prevX = this.mouse.x;
        this.mouse.prevY = this.mouse.y;
        this.mouse.x = event.clientX - rect.left;
        this.mouse.y = event.clientY - rect.top;

        // 计算Delta
        this.mouse.dx = this.mouse.x - this.mouse.prevX;
        this.mouse.dy = this.mouse.y - this.mouse.prevY;

        // 判断是否在拖动
        if (this.mouse.isDown) {
            const dragDist = Math.sqrt(
                Math.pow(this.mouse.x - this.mouse.dragStartX, 2) +
                Math.pow(this.mouse.y - this.mouse.dragStartY, 2)
            );
            if (dragDist > CONFIG.INPUT.PLAYER2_MOUSE.DRAG_THRESHOLD) {
                this.mouse.isDragging = true;
            }
        }
    }

    /**
     * 鼠标抬起事件
     * @param {MouseEvent} event
     */
    onMouseUp(event) {
        this.mouse.isDown = false;
        this.mouse.isDragging = false;
    }

    /**
     * 鼠标滚轮事件
     * @param {WheelEvent} event
     */
    onWheel(event) {
        event.preventDefault();
        this.mouse.wheelDelta = event.deltaY;

        // 切换玩家2控制模式
        this.togglePlayer2Mode();
    }

    /**
     * 切换玩家2控制模式
     */
    togglePlayer2Mode() {
        this.player2Mode = this.player2Mode === 'move' ? 'aim' : 'move';
    }

    /**
     * 获取玩家1输入状态
     * @returns {Object} 输入状态
     */
    getPlayer1Input() {
        const keys = CONFIG.INPUT.PLAYER1_KEYS;

        return {
            moveX: (this.keys[keys.RIGHT] ? 1 : 0) - (this.keys[keys.LEFT] ? 1 : 0),
            moveY: (this.keys[keys.DOWN] ? 1 : 0) - (this.keys[keys.UP] ? 1 : 0),
            rotateCCW: this.keys[keys.ROTATE_CCW],
            rotateCW: this.keys[keys.ROTATE_CW],
            shoot: this.keys[keys.SHOOT]
        };
    }

    /**
     * 获取玩家2输入状态
     * @param {Player} player2 - 玩家2对象
     * @param {string} aimMode - 瞄准模式 ('delta' 或 'mouse')
     * @returns {Object} 输入状态
     */
    getPlayer2Input(player2, aimMode = 'delta') {
        const mode = this.player2Mode;
        const sensitivity = CONFIG.INPUT.MOUSE_SENSITIVITY;

        const input = {
            mode: mode,
            moveX: 0,
            moveY: 0,
            rotateAngle: 0,
            targetAngle: null,
            shoot: false
        };

        // 移动模式
        if (mode === 'move') {
            if (this.mouse.isDown && player2) {
                // 按下鼠标时，朝向鼠标方向移动
                const dx = this.mouse.x - player2.x;
                const dy = this.mouse.y - player2.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                // 归一化方向向量
                if (distance > 5) {  // 避免抖动
                    input.moveX = dx / distance;
                    input.moveY = dy / distance;
                }
            }
        }
        // 控枪模式
        else if (mode === 'aim') {
            if (aimMode === 'mouse') {
                // 鼠标方向模式：枪口直接指向鼠标
                if (player2) {
                    const armY = player2.y + player2.headRadius + player2.bodyHeight * 0.3;
                    const dx = this.mouse.x - player2.x;
                    const dy = this.mouse.y - armY;
                    input.targetAngle = Math.atan2(dy, dx);
                }
            } else {
                // 增量旋转模式：根据鼠标移动调整枪口角度
                // 向上或向左 = 逆时针，向下或向右 = 顺时针
                const rotateDelta = (this.mouse.dx + this.mouse.dy) * 0.02 * sensitivity;
                input.rotateAngle = rotateDelta;
            }

            // 只有在控枪模式下，鼠标点击才发射
            if (this.mouse.isDown && !this.mouse.isDragging) {
                input.shoot = true;
            }
        }

        return input;
    }

    /**
     * 检查是否按下ESC键
     * @returns {boolean}
     */
    isEscapePressed() {
        return this.keys['escape'];
    }

    /**
     * 重置输入状态
     */
    reset() {
        this.keys = {};
        this.mouse.dx = 0;
        this.mouse.dy = 0;
        this.mouse.wheelDelta = 0;
    }

    /**
     * 更新（每帧调用）
     */
    update() {
        // 重置每帧的Delta值
        this.mouse.dx = 0;
        this.mouse.dy = 0;
        this.mouse.wheelDelta = 0;
    }

    /**
     * 获取鼠标位置
     * @returns {Object} {x, y}
     */
    getMousePosition() {
        return {
            x: this.mouse.x,
            y: this.mouse.y
        };
    }

    /**
     * 清除按键状态（用于防止按键卡住）
     * @param {string} key - 按键名
     */
    clearKey(key) {
        this.keys[key.toLowerCase()] = false;
    }
}

export default InputManager;
