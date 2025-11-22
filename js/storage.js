/**
 * 存储管理模块
 * 处理LocalStorage数据持久化
 */

import { CONFIG } from './config.js';

/**
 * 存储管理器 (静态类)
 */
export class StorageManager {
    /**
     * 保存分数
     * @param {Object} scores - 分数对象 {player1: number, player2: number}
     */
    static saveScores(scores) {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.SCORES, JSON.stringify(scores));
        } catch (error) {
            console.error('保存分数失败:', error);
        }
    }

    /**
     * 加载分数
     * @returns {Object} 分数对象 {player1: number, player2: number}
     */
    static loadScores() {
        try {
            const data = localStorage.getItem(CONFIG.STORAGE_KEYS.SCORES);
            if (data) {
                return JSON.parse(data);
            }
        } catch (error) {
            console.error('加载分数失败:', error);
        }
        return { player1: 0, player2: 0 };
    }

    /**
     * 保存设置
     * @param {Object} settings - 设置对象
     */
    static saveSettings(settings) {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
        } catch (error) {
            console.error('保存设置失败:', error);
        }
    }

    /**
     * 加载设置
     * @returns {Object} 设置对象
     */
    static loadSettings() {
        try {
            const data = localStorage.getItem(CONFIG.STORAGE_KEYS.SETTINGS);
            if (data) {
                return { ...CONFIG.SETTINGS, ...JSON.parse(data) };
            }
        } catch (error) {
            console.error('加载设置失败:', error);
        }
        return { ...CONFIG.SETTINGS };
    }

    /**
     * 保存地图
     * @param {Object} map - 地图对象 {id, name, thumbnail, walls, createdAt}
     */
    static saveMap(map) {
        try {
            const maps = this.loadMaps();
            maps.push(map);
            localStorage.setItem(CONFIG.STORAGE_KEYS.MAPS, JSON.stringify(maps));
            return true;
        } catch (error) {
            console.error('保存地图失败:', error);
            // 如果是存储空间不足，提示用户
            if (error.name === 'QuotaExceededError') {
                alert('存储空间不足，请删除一些地图后再试');
            }
            return false;
        }
    }

    /**
     * 加载所有地图
     * @returns {Array} 地图数组
     */
    static loadMaps() {
        try {
            const data = localStorage.getItem(CONFIG.STORAGE_KEYS.MAPS);
            if (data) {
                return JSON.parse(data);
            }
        } catch (error) {
            console.error('加载地图失败:', error);
        }
        return [];
    }

    /**
     * 删除地图
     * @param {string} mapId - 地图ID
     */
    static deleteMap(mapId) {
        try {
            const maps = this.loadMaps();
            const filteredMaps = maps.filter(m => m.id !== mapId);
            localStorage.setItem(CONFIG.STORAGE_KEYS.MAPS, JSON.stringify(filteredMaps));
            return true;
        } catch (error) {
            console.error('删除地图失败:', error);
            return false;
        }
    }

    /**
     * 获取指定地图
     * @param {string} mapId - 地图ID
     * @returns {Object|null} 地图对象或null
     */
    static getMap(mapId) {
        const maps = this.loadMaps();
        return maps.find(m => m.id === mapId) || null;
    }

    /**
     * 清空所有数据
     */
    static clearAll() {
        try {
            localStorage.removeItem(CONFIG.STORAGE_KEYS.SCORES);
            localStorage.removeItem(CONFIG.STORAGE_KEYS.SETTINGS);
            localStorage.removeItem(CONFIG.STORAGE_KEYS.MAPS);
            return true;
        } catch (error) {
            console.error('清空数据失败:', error);
            return false;
        }
    }

    /**
     * 获取存储使用情况
     * @returns {Object} {used: number, total: number, percentage: number}
     */
    static getStorageInfo() {
        try {
            let used = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    used += localStorage[key].length + key.length;
                }
            }

            // LocalStorage 通常限制为 5MB (5 * 1024 * 1024 bytes)
            const total = 5 * 1024 * 1024;
            const percentage = (used / total * 100).toFixed(2);

            return {
                used,
                total,
                percentage,
                usedMB: (used / 1024 / 1024).toFixed(2),
                totalMB: (total / 1024 / 1024).toFixed(2)
            };
        } catch (error) {
            console.error('获取存储信息失败:', error);
            return null;
        }
    }
}

export default StorageManager;
