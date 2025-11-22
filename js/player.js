/**
 * 玩家类模块
 */

import { CONFIG } from './config.js';
import { Bullet } from './bullet.js';
import { Physics } from './physics.js';

/**
 * 玩家类
 */
export class Player {
    /**
     * 构造函数
     * @param {number} id - 玩家ID (1或2)
     * @param {Object} config - 玩家配置
     */
    constructor(id, config) {
        this.id = id;
        this.spawnX = config.SPAWN_X;
        this.spawnY = config.SPAWN_Y;
        this.x = config.SPAWN_X;
        this.y = config.SPAWN_Y;
        this.vx = 0;
        this.vy = 0;
        this.gunAngle = config.INITIAL_ANGLE;
        this.color = config.COLOR;
        this.isAlive = true;
        this.bullet = null;  // 当前发射的子弹

        // 视觉属性
        this.headRadius = config.HEAD_RADIUS;
        this.bodyHeight = config.BODY_HEIGHT;
        this.limbLength = config.LIMB_LENGTH;
        this.gunLength = config.GUN_LENGTH;
        this.gunWidth = config.GUN_WIDTH;

        // 移动速度
        this.moveSpeed = id === 1 ? CONFIG.SETTINGS.PLAYER1_MOVE_SPEED : CONFIG.SETTINGS.PLAYER2_MOVE_SPEED;
        this.rotateSpeed = id === 1 ? CONFIG.SETTINGS.PLAYER1_ROTATE_SPEED : CONFIG.SETTINGS.PLAYER2_ROTATE_SPEED;
    }

    /**
     * 更新玩家状态
     * @param {number} deltaTime - 帧时间间隔
     * @param {Array} walls - 墙壁数组
     * @param {number} canvasWidth - 画布宽度
     * @param {number} canvasHeight - 画布高度
     */
    update(deltaTime, walls, canvasWidth, canvasHeight) {
        if (!this.isAlive) return;

        // 更新位置
        const newX = this.x + this.vx * deltaTime;
        const newY = this.y + this.vy * deltaTime;

        // 检查边界
        let finalX = Math.max(this.headRadius, Math.min(canvasWidth - this.headRadius, newX));
        let finalY = Math.max(this.headRadius, Math.min(canvasHeight - this.headRadius, newY));

        // 检查与墙壁的碰撞
        const playerEllipse = {
            x: finalX,
            y: finalY + this.headRadius + this.bodyHeight * 0.15,  // 椭圆中心在头部+身体中间
            width: this.headRadius * 2,  // 椭圆宽度
            height: this.headRadius * 2 + this.bodyHeight * 1  // 完整头部 + 完整身体
        };
        let collided = false;

        for (const wall of walls) {
            const rect = wall.getBounds();
            if (Physics.checkEllipseRect(playerEllipse, rect)) {
                collided = true;
                break;
            }
        }

        // 如果没有碰撞，更新位置
        if (!collided) {
            this.x = finalX;
            this.y = finalY;
        }

        // 应用摩擦力
        this.vx *= CONFIG.PHYSICS.FRICTION;
        this.vy *= CONFIG.PHYSICS.FRICTION;

        // 停止微小的移动
        if (Math.abs(this.vx) < CONFIG.PHYSICS.MIN_VELOCITY) this.vx = 0;
        if (Math.abs(this.vy) < CONFIG.PHYSICS.MIN_VELOCITY) this.vy = 0;
    }

    /**
     * 移动玩家
     * @param {number} dx - X方向移动量
     * @param {number} dy - Y方向移动量
     */
    move(dx, dy) {
        if (!this.isAlive) return;
        this.vx = dx * this.moveSpeed;
        this.vy = dy * this.moveSpeed;
    }

    /**
     * 设置移动速度
     * @param {number} vx - X方向速度
     * @param {number} vy - Y方向速度
     */
    setVelocity(vx, vy) {
        if (!this.isAlive) return;
        this.vx = vx;
        this.vy = vy;
    }

    /**
     * 旋转枪口
     * @param {number} delta - 旋转角度增量（弧度）
     */
    rotateGun(delta) {
        if (!this.isAlive) return;
        this.gunAngle += delta;
    }

    /**
     * 设置枪口角度
     * @param {number} angle - 角度（弧度）
     */
    setGunAngle(angle) {
        if (!this.isAlive) return;
        this.gunAngle = angle;
    }

    /**
     * 发射子弹
     * @param {number} bulletSpeed - 子弹速度
     * @returns {Bullet|null} 子弹对象或null
     */
    shoot(bulletSpeed) {
        if (!this.isAlive) return null;

        // 如果已有子弹在飞行，不能发射
        if (this.bullet && this.bullet.active) {
            return null;
        }

        // 计算枪的起始位置（手臂位置）
        const armY = this.y + this.headRadius + this.bodyHeight * 0.3;

        // 计算子弹发射位置（从枪口发射）
        const gunTipX = this.x + Math.cos(this.gunAngle) * this.gunLength;
        const gunTipY = armY + Math.sin(this.gunAngle) * this.gunLength;

        // 创建子弹
        this.bullet = new Bullet(gunTipX, gunTipY, this.gunAngle, bulletSpeed, this.id);

        return this.bullet;
    }

    /**
     * 受到伤害
     */
    takeDamage() {
        if (!this.isAlive) return;
        this.isAlive = false;
    }

    /**
     * 重置到出生点
     */
    reset() {
        this.x = this.spawnX;
        this.y = this.spawnY;
        this.vx = 0;
        this.vy = 0;
        this.isAlive = true;
        if (this.bullet) {
            this.bullet.destroy();
            this.bullet = null;
        }
    }

    /**
     * 更新设置
     * @param {Object} settings - 设置对象
     */
    updateSettings(settings) {
        if (this.id === 1) {
            this.moveSpeed = settings.PLAYER1_MOVE_SPEED;
            this.rotateSpeed = settings.PLAYER1_ROTATE_SPEED;
        } else {
            this.moveSpeed = settings.PLAYER2_MOVE_SPEED;
            this.rotateSpeed = settings.PLAYER2_ROTATE_SPEED;
        }
    }

    /**
     * 获取枪口位置
     * @returns {Object} {x, y}
     */
    getGunTip() {
        const armY = this.y + this.headRadius + this.bodyHeight * 0.3;
        return {
            x: this.x + Math.cos(this.gunAngle) * this.gunLength,
            y: armY + Math.sin(this.gunAngle) * this.gunLength
        };
    }

    /**
     * 获取碰撞圆形
     * @returns {Object} {x, y, radius}
     */
    getHitCircle() {
        return {
            x: this.x,
            y: this.y,
            radius: CONFIG.PLAYER.HIT_RADIUS
        };
    }
}

export default Player;
