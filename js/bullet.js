/**
 * 子弹类模块
 */

import { CONFIG } from './config.js';
import { Physics } from './physics.js';

/**
 * 子弹类
 */
export class Bullet {
    /**
     * 构造函数
     * @param {number} x - 初始X坐标
     * @param {number} y - 初始Y坐标
     * @param {number} angle - 发射角度（弧度）
     * @param {number} speed - 速度
     * @param {number} ownerId - 发射者ID (1或2)
     */
    constructor(x, y, angle, speed, ownerId) {
        this.x = x;
        this.y = y;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.speed = speed;
        this.ownerId = ownerId;
        this.travelDistance = 0;
        this.maxDistance = CONFIG.BULLET.MAX_DISTANCE;
        this.radius = CONFIG.BULLET.RADIUS;
        this.active = true;

        // 轨迹记录（用于绘制拖尾效果）
        this.trail = [];
        this.maxTrailLength = CONFIG.BULLET.TRAIL_LENGTH;

        // 无敌时间（防止发射时立即击中自己）
        this.invincibleTime = 0.1;  // 0.1秒无敌时间
        this.age = 0;
    }

    /**
     * 更新子弹状态
     * @param {number} deltaTime - 帧时间间隔
     * @param {Array} walls - 墙壁数组
     * @param {number} canvasWidth - 画布宽度
     * @param {number} canvasHeight - 画布高度
     * @returns {boolean} 是否仍然活跃
     */
    update(deltaTime, walls, canvasWidth, canvasHeight) {
        if (!this.active) return false;

        // 更新子弹年龄
        this.age += deltaTime;

        // 保存当前位置（作为移动前的位置）
        this.lastX = this.x;
        this.lastY = this.y;

        // 保存当前位置到轨迹
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }

        // 计算移动距离
        const moveX = this.vx * deltaTime;
        const moveY = this.vy * deltaTime;
        const moveDist = Math.sqrt(moveX * moveX + moveY * moveY);

        // 更新累计飞行距离
        this.travelDistance += moveDist;

        // 检查是否超过最大飞行距离
        if (this.travelDistance >= this.maxDistance) {
            this.destroy();
            return false;
        }

        // 计算新位置
        const newX = this.x + moveX;
        const newY = this.y + moveY;

        // 检查与墙壁的碰撞
        const collision = this.checkWallCollision(newX, newY, walls);

        if (collision) {
            // 发生碰撞，进行反弹
            this.handleBounce(collision);
        } else {
            // 更新位置
            this.x = newX;
            this.y = newY;
        }

        // 检查是否飞出画布边界
        if (this.checkCanvasBounds(canvasWidth, canvasHeight)) {
            this.destroy();
            return false;
        }

        return this.active;
    }

    /**
     * 检查与墙壁的碰撞
     * @param {number} newX - 新的X坐标
     * @param {number} newY - 新的Y坐标
     * @param {Array} walls - 墙壁数组
     * @returns {Object|null} 碰撞信息
     */
    checkWallCollision(newX, newY, walls) {
        const line = {
            x1: this.x,
            y1: this.y,
            x2: newX,
            y2: newY
        };

        let closestCollision = null;
        let minDistance = Infinity;

        for (const wall of walls) {
            const rect = wall.getBounds();
            const collision = Physics.checkLineRect(line, rect);

            if (collision) {
                const dist = Physics.distance(this.x, this.y, collision.point.x, collision.point.y);
                if (dist < minDistance) {
                    minDistance = dist;
                    closestCollision = collision;
                }
            }
        }

        return closestCollision;
    }

    /**
     * 处理反弹
     * @param {Object} collision - 碰撞信息 {point, normal}
     */
    handleBounce(collision) {
        // 计算反射速度
        const velocity = { x: this.vx, y: this.vy };
        const reflected = Physics.reflect(velocity, collision.normal);

        // 应用反弹衰减
        this.vx = reflected.x * CONFIG.PHYSICS.BOUNCE_DAMPING;
        this.vy = reflected.y * CONFIG.PHYSICS.BOUNCE_DAMPING;

        // 将位置设置到碰撞点，然后沿法线方向偏移（使用子弹半径+安全边距）
        // 这确保子弹完全在墙外
        const offset = this.radius + 1;  // 子弹半径 + 1像素安全边距
        this.x = collision.point.x + collision.normal.x * offset;
        this.y = collision.point.y + collision.normal.y * offset;
    }

    /**
     * 检查是否飞出画布边界
     * @param {number} canvasWidth - 画布宽度
     * @param {number} canvasHeight - 画布高度
     * @returns {boolean} 是否出界
     */
    checkCanvasBounds(canvasWidth, canvasHeight) {
        return this.x < 0 || this.x > canvasWidth ||
               this.y < 0 || this.y > canvasHeight;
    }

    /**
     * 检查是否击中玩家
     * @param {Object} player - 玩家对象
     * @returns {boolean} 是否击中
     */
    checkPlayerHit(player) {
        // 子弹未激活
        if (!this.active) return false;

        // 玩家已死亡
        if (!player.isAlive) return false;

        // 无敌时间内不能击中（防止刚发射时立即击中）
        if (this.age < this.invincibleTime) return false;

        // 椭圆碰撞检测
        const playerEllipse = {
            x: player.x,
            y: player.y + player.headRadius + player.bodyHeight * 0.45,  // 椭圆中心稍微靠上
            width: player.headRadius * 2,
            height: player.headRadius * 2 + player.bodyHeight * 0.9  // 完整头部 + 90%身体
        };

        // 使用线段检测（从上一帧位置到当前位置）
        const lastX = this.lastX !== undefined ? this.lastX : this.x;
        const lastY = this.lastY !== undefined ? this.lastY : this.y;

        const bulletLine = {
            x1: lastX,
            y1: lastY,
            x2: this.x,
            y2: this.y
        };

        const hit = Physics.lineEllipseIntersect(bulletLine, playerEllipse);

        // 详细调试输出
        if (hit) {
            console.log(`✓ 子弹击中！拥有者=${this.ownerId}, 玩家=${player.id}
  椭圆中心=(${playerEllipse.x.toFixed(1)}, ${playerEllipse.y.toFixed(1)}), 尺寸=${playerEllipse.width.toFixed(1)}x${playerEllipse.height.toFixed(1)}
  子弹轨迹: (${lastX.toFixed(1)}, ${lastY.toFixed(1)}) -> (${this.x.toFixed(1)}, ${this.y.toFixed(1)})`);
        }

        return hit;
    }

    /**
     * 销毁子弹
     */
    destroy() {
        this.active = false;
    }

    /**
     * 获取当前速度大小
     * @returns {number}
     */
    getSpeed() {
        return Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    }

    /**
     * 获取当前角度
     * @returns {number} 弧度
     */
    getAngle() {
        return Math.atan2(this.vy, this.vx);
    }
}

export default Bullet;
