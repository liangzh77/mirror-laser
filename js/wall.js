/**
 * 墙壁类模块
 */

import { CONFIG, randomRange, randomInt, generateId } from './config.js';

/**
 * 墙壁类（现在是薄板）
 */
export class Wall {
    /**
     * 构造函数
     * @param {number} x - 中心X坐标
     * @param {number} y - 中心Y坐标
     * @param {number} length - 长度
     * @param {number} thickness - 厚度
     * @param {number} angle - 角度（弧度）
     */
    constructor(x, y, length, thickness = 10, angle = 0) {
        this.x = x;
        this.y = y;
        this.length = length;
        this.thickness = thickness;
        this.angle = angle;
    }

    /**
     * 获取四个角的坐标（用于碰撞检测和绘制）
     * @returns {Array} [{x, y}, {x, y}, {x, y}, {x, y}]
     */
    getCorners() {
        const halfLength = this.length / 2;
        const halfThickness = this.thickness / 2;
        const cos = Math.cos(this.angle);
        const sin = Math.sin(this.angle);

        // 四个角（相对于中心点）
        const corners = [
            { x: -halfLength, y: -halfThickness },
            { x: halfLength, y: -halfThickness },
            { x: halfLength, y: halfThickness },
            { x: -halfLength, y: halfThickness }
        ];

        // 旋转并平移
        return corners.map(corner => ({
            x: this.x + corner.x * cos - corner.y * sin,
            y: this.y + corner.x * sin + corner.y * cos
        }));
    }

    /**
     * 获取边界框 (用于碰撞检测)
     * @returns {Object} {x, y, width, height, angle, corners}
     */
    getBounds() {
        return {
            x: this.x,
            y: this.y,
            length: this.length,
            thickness: this.thickness,
            angle: this.angle,
            corners: this.getCorners()
        };
    }

    /**
     * 序列化 (用于保存地图)
     * @returns {Object}
     */
    toJSON() {
        return {
            x: this.x,
            y: this.y,
            length: this.length,
            thickness: this.thickness,
            angle: this.angle
        };
    }

    /**
     * 从JSON数据创建墙壁
     * @param {Object} data - JSON数据
     * @returns {Wall}
     */
    static fromJSON(data) {
        return new Wall(data.x, data.y, data.length, data.thickness || 10, data.angle || 0);
    }
}

/**
 * 墙壁工厂类
 */
export class WallFactory {
    /**
     * 生成随机墙壁（薄板）
     * @param {number} count - 墙壁数量
     * @param {number} canvasWidth - 画布宽度
     * @param {number} canvasHeight - 画布高度
     * @param {Array} safeZones - 安全区域 [{x, y, radius}, ...]
     * @returns {Array<Wall>} 墙壁数组
     */
    static createRandomWalls(count, canvasWidth, canvasHeight, safeZones = []) {
        const walls = [];
        const { MIN_WIDTH, MAX_WIDTH, MARGIN } = CONFIG.WALL;
        const thickness = 10;  // 固定厚度
        const maxAttempts = 100;  // 每个墙壁最多尝试生成次数

        for (let i = 0; i < count; i++) {
            let wall = null;
            let attempts = 0;

            while (!wall && attempts < maxAttempts) {
                attempts++;

                // 随机生成墙壁长度
                const length = randomRange(MIN_WIDTH, MAX_WIDTH);

                // 随机角度（0-360度）
                const angle = randomRange(0, Math.PI * 2);

                // 随机生成位置 (留出边界margin)
                const x = randomRange(MARGIN + length/2, canvasWidth - length/2 - MARGIN);
                const y = randomRange(MARGIN + length/2, canvasHeight - length/2 - MARGIN);

                const testWall = new Wall(x, y, length, thickness, angle);

                // 检查是否在安全区域内
                if (this.isInSafeZone(testWall, safeZones)) {
                    continue;
                }

                // 检查是否与已存在的墙壁重叠
                if (this.isOverlapping(testWall, walls)) {
                    continue;
                }

                // 通过所有检查，添加墙壁
                wall = testWall;
            }

            if (wall) {
                walls.push(wall);
            }
        }

        return walls;
    }

    /**
     * 检查墙壁是否在安全区域内
     * @param {Wall} wall - 墙壁
     * @param {Array} safeZones - 安全区域数组
     * @returns {boolean}
     */
    static isInSafeZone(wall, safeZones) {
        for (const zone of safeZones) {
            // 检查墙壁的中心点和四个角是否在安全区域内
            const corners = wall.getCorners();
            const points = [
                { x: wall.x, y: wall.y },  // 中心点
                ...corners
            ];

            for (const point of points) {
                const dx = point.x - zone.x;
                const dy = point.y - zone.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < zone.radius) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * 检查墙壁是否与其他墙壁重叠
     * @param {Wall} wall - 墙壁
     * @param {Array<Wall>} existingWalls - 已存在的墙壁
     * @returns {boolean}
     */
    static isOverlapping(wall, existingWalls) {
        const minGap = 30;  // 墙壁之间的最小间距

        for (const existing of existingWalls) {
            // 简单的距离检测
            const dx = wall.x - existing.x;
            const dy = wall.y - existing.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const minDistance = (wall.length + existing.length) / 2 + minGap;

            if (distance < minDistance) {
                return true;
            }
        }
        return false;
    }
}

export default Wall;
