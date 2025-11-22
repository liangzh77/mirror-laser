/**
 * 渲染引擎模块
 * 负责所有图形绘制
 */

import { CONFIG } from './config.js';

/**
 * 渲染器类
 */
export class Renderer {
    /**
     * 构造函数
     * @param {HTMLCanvasElement} canvas - Canvas元素
     */
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        // 回调函数
        this.onResize = null;

        // 设置Canvas尺寸（自适应窗口）
        this.resizeCanvas();

        // 监听窗口大小变化（防抖）
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this.resizeCanvas();
                if (this.onResize) {
                    this.onResize();
                }
            }, 200);
        });

        // 开启抗锯齿
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
    }

    /**
     * 调整Canvas尺寸以适应窗口
     */
    resizeCanvas() {
        // 获取顶部UI和底部UI的高度
        const topUI = document.getElementById('top-ui');
        const bottomUI = document.getElementById('bottom-ui');
        const topHeight = topUI ? topUI.offsetHeight : 60;
        const bottomHeight = bottomUI ? bottomUI.offsetHeight : 100;

        // 宽度自适应网页宽度，最大1200
        const availableWidth = window.innerWidth - 20;
        this.canvas.width = Math.min(1200, availableWidth);

        // 高度自适应网页高度，确保底部文字框不超出且无滚动条，最大1000
        // 增加更多边距以避免滚动条（80px额外空间）
        const availableHeight = window.innerHeight - topHeight - bottomHeight - 80;
        this.canvas.height = Math.min(1000, Math.max(400, availableHeight));
    }

    /**
     * 清空画布
     */
    clear() {
        this.ctx.fillStyle = CONFIG.CANVAS.BACKGROUND_COLOR;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * 绘制背景
     */
    drawBackground() {
        // 纯白背景已在clear()中绘制
        // 可以在这里添加背景装饰
    }

    /**
     * 绘制墙壁（旋转的薄板）
     * @param {Wall} wall - 墙壁对象
     */
    drawWall(wall) {
        const ctx = this.ctx;

        ctx.save();
        ctx.translate(wall.x, wall.y);
        ctx.rotate(wall.angle);

        // 绘制墙壁填充
        ctx.fillStyle = CONFIG.WALL.COLOR;
        ctx.fillRect(-wall.length / 2, -wall.thickness / 2, wall.length, wall.thickness);

        // 绘制墙壁边框
        ctx.strokeStyle = CONFIG.WALL.BORDER_COLOR;
        ctx.lineWidth = CONFIG.WALL.BORDER_WIDTH;
        ctx.strokeRect(-wall.length / 2, -wall.thickness / 2, wall.length, wall.thickness);

        ctx.restore();
    }

    /**
     * 绘制玩家（火柴人）
     * @param {Player} player - 玩家对象
     * @param {boolean} showCollisionBox - 是否显示碰撞盒
     */
    drawPlayer(player, showCollisionBox = true) {
        if (!player.isAlive) return;

        const ctx = this.ctx;
        const { x, y, headRadius, bodyHeight, limbLength, gunLength, gunWidth, gunAngle, color } = player;

        ctx.save();

        // 调试：绘制碰撞盒
        if (showCollisionBox) {
            const ellipse = {
                x: x,
                y: y + headRadius + bodyHeight * 0.15,
                width: headRadius * 2,
                height: headRadius * 2 + bodyHeight*1
            };
            ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(ellipse.x, ellipse.y, ellipse.width / 2, ellipse.height / 2, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = CONFIG.PLAYER.LINE_WIDTH;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 1. 绘制头部
        ctx.beginPath();
        ctx.arc(x, y, headRadius, 0, Math.PI * 2);
        ctx.stroke();

        // 2. 绘制身体（垂直线）
        const bodyBottom = y + headRadius + bodyHeight;
        ctx.beginPath();
        ctx.moveTo(x, y + headRadius);
        ctx.lineTo(x, bodyBottom);
        ctx.stroke();

        // 3. 绘制手臂
        const armY = y + headRadius + bodyHeight * 0.3;

        // 计算枪的角度，判断左右手
        // 归一化角度到 [-π, π] 范围
        let normalizedAngle = gunAngle % (Math.PI * 2);
        if (normalizedAngle > Math.PI) normalizedAngle -= Math.PI * 2;
        if (normalizedAngle < -Math.PI) normalizedAngle += Math.PI * 2;

        // 根据枪的角度判断哪只手握枪（-90°到90°用右手，其他用左手）
        const useRightHand = normalizedAngle >= -Math.PI / 2 && normalizedAngle <= Math.PI / 2;

        ctx.beginPath();

        if (useRightHand) {
            // 右手握枪，左手自由
            // 左臂（自由摆动）
            ctx.moveTo(x, armY);
            ctx.lineTo(x - limbLength * 0.7, armY + limbLength * 0.5);

            // 右臂（跟随枪）
            ctx.moveTo(x, armY);
            const armEndX = x + Math.cos(gunAngle) * limbLength * 0.8;
            const armEndY = armY + Math.sin(gunAngle) * limbLength * 0.8;
            ctx.lineTo(armEndX, armEndY);
        } else {
            // 左手握枪，右手自由
            // 右臂（自由摆动）
            ctx.moveTo(x, armY);
            ctx.lineTo(x + limbLength * 0.7, armY + limbLength * 0.5);

            // 左臂（跟随枪）
            ctx.moveTo(x, armY);
            const armEndX = x + Math.cos(gunAngle) * limbLength * 0.8;
            const armEndY = armY + Math.sin(gunAngle) * limbLength * 0.8;
            ctx.lineTo(armEndX, armEndY);
        }

        ctx.stroke();

        // 4. 绘制腿（倒V字形）
        ctx.beginPath();
        // 左腿
        ctx.moveTo(x, bodyBottom);
        ctx.lineTo(x - limbLength * 0.6, bodyBottom + limbLength);
        // 右腿
        ctx.moveTo(x, bodyBottom);
        ctx.lineTo(x + limbLength * 0.6, bodyBottom + limbLength);
        ctx.stroke();

        // 5. 绘制枪（矩形）
        ctx.save();
        ctx.translate(x, armY);
        ctx.rotate(gunAngle);

        ctx.fillStyle = color;
        ctx.fillRect(0, -gunWidth / 2, gunLength, gunWidth);

        // 枪口指示器（小圆点）
        ctx.beginPath();
        ctx.arc(gunLength, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // 6. 如果是玩家2的鼠标控制模式，显示状态指示
        if (player.id === 2 && player.controlMode) {
            ctx.font = '12px -apple-system';
            ctx.fillStyle = color;
            ctx.textAlign = 'center';
            ctx.fillText(player.controlMode === 'move' ? '移动' : '控枪', x, y - headRadius - 10);
        }

        ctx.restore();
    }

    /**
     * 绘制子弹
     * @param {Bullet} bullet - 子弹对象
     */
    drawBullet(bullet) {
        if (!bullet.active) return;

        const ctx = this.ctx;

        // 绘制拖尾
        if (bullet.trail.length > 1) {
            ctx.strokeStyle = CONFIG.BULLET.COLOR;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.globalAlpha = 0.3;

            ctx.beginPath();
            ctx.moveTo(bullet.trail[0].x, bullet.trail[0].y);
            for (let i = 1; i < bullet.trail.length; i++) {
                ctx.lineTo(bullet.trail[i].x, bullet.trail[i].y);
            }
            ctx.stroke();

            ctx.globalAlpha = 1.0;
        }

        // 绘制子弹主体
        ctx.fillStyle = CONFIG.BULLET.COLOR;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();

        // 绘制子弹外圈（高光效果）
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    /**
     * 绘制调试信息
     * @param {Object} debugInfo - 调试信息
     */
    drawDebug(debugInfo) {
        if (!CONFIG.DEBUG.ENABLED) return;

        const ctx = this.ctx;
        ctx.save();

        ctx.font = '14px monospace';
        ctx.fillStyle = '#000';
        let y = 20;

        if (CONFIG.DEBUG.SHOW_FPS && debugInfo.fps !== undefined) {
            ctx.fillText(`FPS: ${debugInfo.fps}`, 10, y);
            y += 20;
        }

        if (CONFIG.DEBUG.SHOW_COLLISION_BOXES) {
            // 这里可以绘制碰撞盒
        }

        ctx.restore();
    }

    /**
     * 绘制死亡动画
     * @param {Player} player - 死亡的玩家
     * @param {number} animationProgress - 动画进度 (0-1)
     */
    drawDeathAnimation(player, animationProgress) {
        const ctx = this.ctx;
        ctx.save();

        // 火柴人散架效果
        ctx.globalAlpha = 1 - animationProgress;
        ctx.strokeStyle = player.color;
        ctx.lineWidth = CONFIG.PLAYER.LINE_WIDTH;

        // 简单的淡出效果
        this.drawPlayer(player);

        ctx.restore();
    }

    /**
     * 绘制准星（玩家2鼠标模式）
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {string} mode - 模式 ('move' 或 'aim')
     */
    drawCrosshair(x, y, mode) {
        const ctx = this.ctx;
        ctx.save();

        const size = 10;
        const color = mode === 'move' ? '#007AFF' : '#FF3B30';

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';

        // 十字准星
        ctx.beginPath();
        ctx.moveTo(x - size, y);
        ctx.lineTo(x + size, y);
        ctx.moveTo(x, y - size);
        ctx.lineTo(x, y + size);
        ctx.stroke();

        // 外圈
        ctx.beginPath();
        ctx.arc(x, y, size + 5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    /**
     * 绘制文本（居中）
     * @param {string} text - 文本内容
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {string} color - 颜色
     * @param {number} size - 字体大小
     */
    drawText(text, x, y, color = '#000', size = 16) {
        const ctx = this.ctx;
        ctx.save();

        ctx.font = `${size}px ${CONFIG.UI.FONT_FAMILY}`;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y);

        ctx.restore();
    }

    /**
     * 绘制击中粒子动画
     * @param {Object} particle - 粒子对象 {x, y, radius, life, color}
     */
    drawHitParticle(particle) {
        const ctx = this.ctx;
        ctx.save();

        // 根据生命值计算透明度
        const alpha = particle.life;

        // 解析颜色并添加透明度
        let fillColor;
        if (particle.color.startsWith('#')) {
            const r = parseInt(particle.color.slice(1, 3), 16);
            const g = parseInt(particle.color.slice(3, 5), 16);
            const b = parseInt(particle.color.slice(5, 7), 16);
            fillColor = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        } else {
            fillColor = particle.color;
        }

        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * 获取Canvas尺寸
     * @returns {Object} {width, height}
     */
    getSize() {
        return {
            width: this.canvas.width,
            height: this.canvas.height
        };
    }
}

export default Renderer;
