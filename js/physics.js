/**
 * 物理引擎模块
 * 处理碰撞检测、反弹计算等物理相关功能
 */

/**
 * 物理引擎类 (静态方法)
 */
export class Physics {
    /**
     * AABB (Axis-Aligned Bounding Box) 碰撞检测
     * 检测两个矩形是否碰撞
     * @param {Object} rect1 - 矩形1 {x, y, width, height}
     * @param {Object} rect2 - 矩形2 {x, y, width, height}
     * @returns {boolean} 是否碰撞
     */
    static checkAABB(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    /**
     * 圆形与矩形碰撞检测
     * @param {Object} circle - 圆形 {x, y, radius}
     * @param {Object} rect - 矩形 {x, y, width, height} 或旋转矩形 {x, y, length, thickness, angle, corners}
     * @returns {boolean} 是否碰撞
     */
    static checkCircleRect(circle, rect) {
        // 如果是旋转矩形（有corners属性）
        if (rect.corners) {
            return this.checkCirclePolygon(circle, rect.corners);
        }

        // 普通矩形检测
        const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
        const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));

        const distanceX = circle.x - closestX;
        const distanceY = circle.y - closestY;
        const distanceSquared = distanceX * distanceX + distanceY * distanceY;

        return distanceSquared < (circle.radius * circle.radius);
    }

    /**
     * 圆形与多边形碰撞检测
     * @param {Object} circle - 圆形 {x, y, radius}
     * @param {Array} polygon - 多边形顶点数组 [{x, y}, ...]
     * @returns {boolean} 是否碰撞
     */
    static checkCirclePolygon(circle, polygon) {
        // 检查圆心是否在多边形内
        if (this.pointInPolygon({x: circle.x, y: circle.y}, polygon)) {
            return true;
        }

        // 检查圆是否与多边形的任何边相交
        for (let i = 0; i < polygon.length; i++) {
            const j = (i + 1) % polygon.length;
            const edge = {
                x1: polygon[i].x,
                y1: polygon[i].y,
                x2: polygon[j].x,
                y2: polygon[j].y
            };

            if (this.lineCircleIntersect(edge, circle)) {
                return true;
            }
        }

        return false;
    }

    /**
     * 线段与圆形相交检测
     * @param {Object} line - 线段 {x1, y1, x2, y2}
     * @param {Object} circle - 圆形 {x, y, radius}
     * @returns {boolean}
     */
    static lineCircleIntersect(line, circle) {
        const dx = line.x2 - line.x1;
        const dy = line.y2 - line.y1;
        const fx = line.x1 - circle.x;
        const fy = line.y1 - circle.y;

        const a = dx * dx + dy * dy;
        const b = 2 * (fx * dx + fy * dy);
        const c = fx * fx + fy * fy - circle.radius * circle.radius;

        let discriminant = b * b - 4 * a * c;

        if (discriminant < 0) {
            return false;
        }

        discriminant = Math.sqrt(discriminant);
        const t1 = (-b - discriminant) / (2 * a);
        const t2 = (-b + discriminant) / (2 * a);

        return (t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1) || (t1 < 0 && t2 > 1);
    }

    /**
     * 点是否在多边形内
     * @param {Object} point - 点 {x, y}
     * @param {Array} polygon - 多边形顶点
     * @returns {boolean}
     */
    static pointInPolygon(point, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i].x, yi = polygon[i].y;
            const xj = polygon[j].x, yj = polygon[j].y;

            const intersect = ((yi > point.y) !== (yj > point.y))
                && (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    /**
     * 线段与矩形碰撞检测 (用于子弹与墙壁)
     * @param {Object} line - 线段 {x1, y1, x2, y2}
     * @param {Object} rect - 矩形 {x, y, width, height} 或旋转矩形 {corners, angle}
     * @returns {Object|null} 碰撞信息 {point: {x, y}, normal: {x, y}, edge: string} 或 null
     */
    static checkLineRect(line, rect) {
        // 如果是旋转矩形（有corners属性）
        if (rect.corners) {
            return this.checkLinePolygon(line, rect.corners, rect.angle);
        }

        // 普通矩形的四条边
        const edges = [
            { x1: rect.x, y1: rect.y, x2: rect.x + rect.width, y2: rect.y, normal: {x: 0, y: -1}, edge: 'top' },
            { x1: rect.x + rect.width, y1: rect.y, x2: rect.x + rect.width, y2: rect.y + rect.height, normal: {x: 1, y: 0}, edge: 'right' },
            { x1: rect.x, y1: rect.y + rect.height, x2: rect.x + rect.width, y2: rect.y + rect.height, normal: {x: 0, y: 1}, edge: 'bottom' },
            { x1: rect.x, y1: rect.y, x2: rect.x, y2: rect.y + rect.height, normal: {x: -1, y: 0}, edge: 'left' }
        ];

        let closest = null;
        let minDistance = Infinity;

        for (const edge of edges) {
            const intersection = this.lineIntersection(line, edge);
            if (intersection) {
                const dist = this.distance(line.x1, line.y1, intersection.x, intersection.y);
                if (dist < minDistance) {
                    minDistance = dist;
                    closest = {
                        point: intersection,
                        normal: edge.normal,
                        edge: edge.edge
                    };
                }
            }
        }

        return closest;
    }

    /**
     * 线段与多边形碰撞检测
     * @param {Object} line - 线段 {x1, y1, x2, y2}
     * @param {Array} polygon - 多边形顶点
     * @param {number} wallAngle - 墙壁角度（用于计算法线）
     * @returns {Object|null} 碰撞信息
     */
    static checkLinePolygon(line, polygon, wallAngle = 0) {
        let closest = null;
        let minDistance = Infinity;

        for (let i = 0; i < polygon.length; i++) {
            const j = (i + 1) % polygon.length;
            const edge = {
                x1: polygon[i].x,
                y1: polygon[i].y,
                x2: polygon[j].x,
                y2: polygon[j].y
            };

            const intersection = this.lineIntersection(line, edge);
            if (intersection) {
                const dist = this.distance(line.x1, line.y1, intersection.x, intersection.y);
                if (dist < minDistance) {
                    minDistance = dist;

                    // 计算该边的法线
                    const edgeDx = edge.x2 - edge.x1;
                    const edgeDy = edge.y2 - edge.y1;
                    const edgeLength = Math.sqrt(edgeDx * edgeDx + edgeDy * edgeDy);

                    // 法线是边的垂直方向（逆时针旋转90度）
                    let normal = {
                        x: -edgeDy / edgeLength,
                        y: edgeDx / edgeLength
                    };

                    // 确保法线指向子弹来的方向（墙外）
                    // 计算从碰撞点到子弹起点的向量
                    const toBullet = {
                        x: line.x1 - intersection.x,
                        y: line.y1 - intersection.y
                    };

                    // 如果法线与toBullet方向相反，翻转法线
                    const dot = normal.x * toBullet.x + normal.y * toBullet.y;
                    if (dot < 0) {
                        normal.x = -normal.x;
                        normal.y = -normal.y;
                    }

                    closest = {
                        point: intersection,
                        normal: normal,
                        edge: `edge${i}`
                    };
                }
            }
        }

        return closest;
    }

    /**
     * 两线段相交检测
     * @param {Object} line1 - 线段1 {x1, y1, x2, y2}
     * @param {Object} line2 - 线段2 {x1, y1, x2, y2}
     * @returns {Object|null} 交点 {x, y} 或 null
     */
    static lineIntersection(line1, line2) {
        const x1 = line1.x1, y1 = line1.y1, x2 = line1.x2, y2 = line1.y2;
        const x3 = line2.x1, y3 = line2.y1, x4 = line2.x2, y4 = line2.y2;

        const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
        if (Math.abs(denom) < 1e-10) return null;  // 平行或重合

        const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
        const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;

        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
            return {
                x: x1 + t * (x2 - x1),
                y: y1 + t * (y2 - y1)
            };
        }

        return null;
    }

    /**
     * 计算反射向量
     * 根据入射向量和法线计算反射向量
     * 公式: R = V - 2(V·N)N
     * @param {Object} velocity - 速度向量 {x, y}
     * @param {Object} normal - 法线向量 {x, y} (需要是单位向量)
     * @returns {Object} 反射后的速度向量 {x, y}
     */
    static reflect(velocity, normal) {
        // 确保法线是单位向量
        const len = Math.sqrt(normal.x * normal.x + normal.y * normal.y);
        const nx = normal.x / len;
        const ny = normal.y / len;

        // 计算点积
        const dot = velocity.x * nx + velocity.y * ny;

        // 反射公式
        return {
            x: velocity.x - 2 * dot * nx,
            y: velocity.y - 2 * dot * ny
        };
    }

    /**
     * 计算两点之间的距离
     * @param {number} x1 - 点1的x坐标
     * @param {number} y1 - 点1的y坐标
     * @param {number} x2 - 点2的x坐标
     * @param {number} y2 - 点2的y坐标
     * @returns {number} 距离
     */
    static distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * 向量长度
     * @param {Object} vec - 向量 {x, y}
     * @returns {number} 长度
     */
    static vectorLength(vec) {
        return Math.sqrt(vec.x * vec.x + vec.y * vec.y);
    }

    /**
     * 归一化向量 (转为单位向量)
     * @param {Object} vec - 向量 {x, y}
     * @returns {Object} 单位向量 {x, y}
     */
    static normalize(vec) {
        const len = this.vectorLength(vec);
        if (len === 0) return { x: 0, y: 0 };
        return { x: vec.x / len, y: vec.y / len };
    }

    /**
     * 点积
     * @param {Object} vec1 - 向量1 {x, y}
     * @param {Object} vec2 - 向量2 {x, y}
     * @returns {number} 点积结果
     */
    static dot(vec1, vec2) {
        return vec1.x * vec2.x + vec1.y * vec2.y;
    }

    /**
     * 检测点是否在矩形内
     * @param {Object} point - 点 {x, y}
     * @param {Object} rect - 矩形 {x, y, width, height}
     * @returns {boolean} 是否在内
     */
    static pointInRect(point, rect) {
        return point.x >= rect.x &&
               point.x <= rect.x + rect.width &&
               point.y >= rect.y &&
               point.y <= rect.y + rect.height;
    }

    /**
     * 椭圆与矩形碰撞检测
     * @param {Object} ellipse - 椭圆 {x, y, width, height} (中心点坐标)
     * @param {Object} rect - 矩形 {x, y, width, height} 或旋转矩形 {corners, angle}
     * @returns {boolean} 是否碰撞
     */
    static checkEllipseRect(ellipse, rect) {
        // 如果是旋转矩形（有corners属性）
        if (rect.corners) {
            return this.checkEllipsePolygon(ellipse, rect.corners);
        }

        // 普通矩形检测
        // 将椭圆坐标系转换到矩形坐标系
        const halfWidth = ellipse.width / 2;
        const halfHeight = ellipse.height / 2;

        // 找到矩形上距离椭圆中心最近的点
        const closestX = Math.max(rect.x, Math.min(ellipse.x, rect.x + rect.width));
        const closestY = Math.max(rect.y, Math.min(ellipse.y, rect.y + rect.height));

        // 计算在椭圆坐标系中的距离
        const dx = (closestX - ellipse.x) / halfWidth;
        const dy = (closestY - ellipse.y) / halfHeight;

        // 检查是否在椭圆内
        return (dx * dx + dy * dy) <= 1;
    }

    /**
     * 椭圆与多边形碰撞检测
     * @param {Object} ellipse - 椭圆 {x, y, width, height}
     * @param {Array} polygon - 多边形顶点数组 [{x, y}, ...]
     * @returns {boolean} 是否碰撞
     */
    static checkEllipsePolygon(ellipse, polygon) {
        const halfWidth = ellipse.width / 2;
        const halfHeight = ellipse.height / 2;

        // 检查椭圆中心是否在多边形内
        if (this.pointInPolygon({x: ellipse.x, y: ellipse.y}, polygon)) {
            return true;
        }

        // 检查椭圆是否与多边形的任何边相交
        for (let i = 0; i < polygon.length; i++) {
            const j = (i + 1) % polygon.length;
            const edge = {
                x1: polygon[i].x,
                y1: polygon[i].y,
                x2: polygon[j].x,
                y2: polygon[j].y
            };

            if (this.lineEllipseIntersect(edge, ellipse)) {
                return true;
            }
        }

        return false;
    }

    /**
     * 线段与椭圆相交检测
     * @param {Object} line - 线段 {x1, y1, x2, y2}
     * @param {Object} ellipse - 椭圆 {x, y, width, height}
     * @returns {boolean}
     */
    static lineEllipseIntersect(line, ellipse) {
        const halfWidth = ellipse.width / 2;
        const halfHeight = ellipse.height / 2;

        // 将线段转换到椭圆坐标系
        const x1 = (line.x1 - ellipse.x) / halfWidth;
        const y1 = (line.y1 - ellipse.y) / halfHeight;
        const x2 = (line.x2 - ellipse.x) / halfWidth;
        const y2 = (line.y2 - ellipse.y) / halfHeight;

        // 线段方向向量
        const dx = x2 - x1;
        const dy = y2 - y1;

        // 线段起点到椭圆中心的向量
        const fx = x1;
        const fy = y1;

        // 解二次方程：A*t^2 + B*t + C = 0
        const A = dx * dx + dy * dy;
        const B = 2 * (fx * dx + fy * dy);
        const C = fx * fx + fy * fy - 1;

        let discriminant = B * B - 4 * A * C;

        if (discriminant < 0) {
            return false;
        }

        discriminant = Math.sqrt(discriminant);
        const t1 = (-B - discriminant) / (2 * A);
        const t2 = (-B + discriminant) / (2 * A);

        return (t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1) || (t1 < 0 && t2 > 1);
    }

    /**
     * 椭圆与圆形碰撞检测
     * @param {Object} ellipse - 椭圆 {x, y, width, height}（x,y是椭圆中心）
     * @param {Object} circle - 圆形 {x, y, radius}
     * @returns {boolean} 是否碰撞
     */
    static checkEllipseCircle(ellipse, circle) {
        const a = ellipse.width / 2;   // 椭圆半长轴（水平）
        const b = ellipse.height / 2;  // 椭圆半短轴（垂直）

        // 圆心到椭圆中心的距离
        const dx = circle.x - ellipse.x;
        const dy = circle.y - ellipse.y;

        // 将圆心坐标归一化到椭圆坐标系
        const nx = dx / a;
        const ny = dy / b;
        const normalizedDistance = Math.sqrt(nx * nx + ny * ny);

        // 如果圆心在椭圆内部，肯定碰撞
        if (normalizedDistance < 1) {
            return true;
        }

        // 找到椭圆上距离圆心最近的点
        // 在归一化坐标系中，椭圆上的点到原点距离为1
        const closestNx = nx / normalizedDistance;
        const closestNy = ny / normalizedDistance;

        // 转换回实际坐标
        const closestX = ellipse.x + closestNx * a;
        const closestY = ellipse.y + closestNy * b;

        // 检查椭圆上最近的点是否在圆内
        const distToCircle = Math.sqrt(
            (closestX - circle.x) * (closestX - circle.x) +
            (closestY - circle.y) * (closestY - circle.y)
        );

        return distToCircle <= circle.radius;
    }

    /**
     * 圆形之间的碰撞检测
     * @param {Object} circle1 - 圆形1 {x, y, radius}
     * @param {Object} circle2 - 圆形2 {x, y, radius}
     * @returns {boolean} 是否碰撞
     */
    static checkCircleCircle(circle1, circle2) {
        const dist = this.distance(circle1.x, circle1.y, circle2.x, circle2.y);
        return dist < (circle1.radius + circle2.radius);
    }
}

export default Physics;
