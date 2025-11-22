/**
 * 游戏配置文件
 * 定义所有游戏常量和默认设置
 */

export const CONFIG = {
    // Canvas 设置
    CANVAS: {
        WIDTH: 1200,
        HEIGHT: 700,
        BACKGROUND_COLOR: '#FFFFFF'
    },

    // 玩家设置
    PLAYER: {
        // 玩家1
        PLAYER1: {
            SPAWN_X: 200,
            SPAWN_Y: 350,
            COLOR: '#007AFF',      // 苹果蓝
            HEAD_RADIUS: 15,
            BODY_HEIGHT: 40,
            LIMB_LENGTH: 30,
            GUN_LENGTH: 40,
            GUN_WIDTH: 6,
            INITIAL_ANGLE: 0
        },
        // 玩家2
        PLAYER2: {
            SPAWN_X: 1000,
            SPAWN_Y: 350,
            COLOR: '#FF3B30',      // 苹果红
            HEAD_RADIUS: 15,
            BODY_HEIGHT: 40,
            LIMB_LENGTH: 30,
            GUN_LENGTH: 40,
            GUN_WIDTH: 6,
            INITIAL_ANGLE: Math.PI  // 面向左
        },
        // 通用属性
        LINE_WIDTH: 3,
        HIT_RADIUS: 20         // 碰撞检测半径
    },

    // 子弹设置
    BULLET: {
        RADIUS: 4,
        COLOR: '#1D1D1F',
        MAX_DISTANCE: 2000,     // 最大飞行距离
        TRAIL_LENGTH: 5         // 拖尾长度
    },

    // 墙壁设置
    WALL: {
        COLOR: '#E5E5EA',
        BORDER_COLOR: '#D1D1D6',
        BORDER_WIDTH: 2,
        MIN_WIDTH: 60,
        MAX_WIDTH: 150,
        MIN_HEIGHT: 60,
        MAX_HEIGHT: 150,
        MARGIN: 50,             // 距离边界的最小距离
        PLAYER_SAFE_ZONE: 150   // 玩家出生点周围的安全区域
    },

    // 游戏默认设置（可通过设置面板调整）
    SETTINGS: {
        BULLET_SPEED: 80,
        PLAYER1_MOVE_SPEED: 5,
        PLAYER1_ROTATE_SPEED: 3,
        PLAYER2_MOVE_SPEED: 5,
        PLAYER2_ROTATE_SPEED: 3,
        WALL_COUNT: 8,
        PLAYER2_AIM_MODE: 'delta',  // 'delta'（增量旋转）或 'mouse'（鼠标方向）
        SHOW_COLLISION_BOXES: true  // 是否显示碰撞盒
    },

    // 物理常量
    PHYSICS: {
        FRICTION: 0.98,         // 摩擦系数
        BOUNCE_DAMPING: 0.95,   // 反弹衰减
        MIN_VELOCITY: 0.1       // 最小速度阈值
    },

    // UI设置
    UI: {
        FONT_FAMILY: '-apple-system, BlinkMacSystemFont, "SF Pro Display"',
        PRIMARY_COLOR: '#007AFF',
        TEXT_COLOR: '#1D1D1F',
        SECONDARY_TEXT_COLOR: '#86868B'
    },

    // 输入设置
    INPUT: {
        PLAYER1_KEYS: {
            UP: 'w',
            DOWN: 's',
            LEFT: 'a',
            RIGHT: 'd',
            ROTATE_CCW: 'g',      // Counter-Clockwise 逆时针
            ROTATE_CW: 'h',       // Clockwise 顺时针
            SHOOT: ' '            // 空格
        },
        PLAYER2_MOUSE: {
            SHOOT: 0,             // 左键
            DRAG_THRESHOLD: 2     // 拖动阈值
        },
        MOUSE_SENSITIVITY: 1.0
    },

    // 存储键名
    STORAGE_KEYS: {
        SCORES: 'duel_game_scores',
        SETTINGS: 'duel_game_settings',
        MAPS: 'duel_game_maps'
    },

    // 游戏状态
    GAME_STATES: {
        PLAYING: 'playing',
        PAUSED: 'paused',
        SETTINGS_OPEN: 'settings_open',
        MAP_LIST_OPEN: 'map_list_open'
    },

    // 性能设置
    PERFORMANCE: {
        TARGET_FPS: 60,
        MAX_DELTA_TIME: 1000 / 30  // 最大帧时间（防止卡顿时物理计算异常）
    },

    // 调试模式
    DEBUG: {
        ENABLED: true,
        SHOW_FPS: true,
        SHOW_COLLISION_BOXES: true,
        SHOW_BULLET_DISTANCE: false
    }
};

/**
 * 角度转弧度
 * @param {number} degrees - 角度
 * @returns {number} 弧度
 */
export function degreesToRadians(degrees) {
    return degrees * Math.PI / 180;
}

/**
 * 弧度转角度
 * @param {number} radians - 弧度
 * @returns {number} 角度
 */
export function radiansToDegrees(radians) {
    return radians * 180 / Math.PI;
}

/**
 * 限制数值范围
 * @param {number} value - 值
 * @param {number} min - 最小值
 * @param {number} max - 最大值
 * @returns {number} 限制后的值
 */
export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

/**
 * 生成随机数
 * @param {number} min - 最小值
 * @param {number} max - 最大值
 * @returns {number} 随机数
 */
export function randomRange(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * 生成随机整数
 * @param {number} min - 最小值
 * @param {number} max - 最大值（包含）
 * @returns {number} 随机整数
 */
export function randomInt(min, max) {
    return Math.floor(randomRange(min, max + 1));
}

/**
 * 生成唯一ID
 * @returns {string} 唯一ID
 */
export function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export default CONFIG;
