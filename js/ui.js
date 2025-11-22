/**
 * UI管理模块
 * 处理所有UI界面的显示和交互
 */

import { StorageManager } from './storage.js';
import { generateId } from './config.js';

/**
 * UI管理器类
 */
export class UIManager {
    /**
     * 构造函数
     */
    constructor() {
        // 获取DOM元素
        this.player1DeathsEl = document.getElementById('player1-deaths');
        this.player2DeathsEl = document.getElementById('player2-deaths');

        this.settingsPanel = document.getElementById('settings-panel');
        this.mapListPanel = document.getElementById('map-list-panel');

        this.refreshMapBtn = document.getElementById('refresh-map-btn');
        this.saveMapBtn = document.getElementById('save-map-btn');
        this.mapListBtn = document.getElementById('map-list-btn');

        this.closeSettingsBtn = document.getElementById('close-settings');
        this.closeMapListBtn = document.getElementById('close-map-list');
        this.clearDataBtn = document.getElementById('clear-data-btn');

        this.mapGrid = document.getElementById('map-grid');
        this.noMapsMessage = document.getElementById('no-maps-message');

        // 设置滑块元素
        this.settingInputs = {
            bulletSpeed: document.getElementById('bullet-speed'),
            player1MoveSpeed: document.getElementById('player1-move-speed'),
            player1RotateSpeed: document.getElementById('player1-rotate-speed'),
            player2MoveSpeed: document.getElementById('player2-move-speed'),
            player2RotateSpeed: document.getElementById('player2-rotate-speed'),
            wallCount: document.getElementById('wall-count'),
            player2AimMode: document.getElementById('player2-aim-mode'),
            showCollisionBoxes: document.getElementById('show-collision-boxes')
        };

        // 设置值显示元素
        this.settingValueDisplays = {
            bulletSpeed: document.getElementById('bullet-speed-value'),
            player1MoveSpeed: document.getElementById('player1-move-speed-value'),
            player1RotateSpeed: document.getElementById('player1-rotate-speed-value'),
            player2MoveSpeed: document.getElementById('player2-move-speed-value'),
            player2RotateSpeed: document.getElementById('player2-rotate-speed-value'),
            wallCount: document.getElementById('wall-count-value')
        };

        // 回调函数
        this.callbacks = {};

        // 绑定事件
        this.bindEvents();
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 地图控制按钮
        this.refreshMapBtn.addEventListener('click', () => {
            if (this.callbacks.onRefreshMap) this.callbacks.onRefreshMap();
        });

        this.saveMapBtn.addEventListener('click', () => {
            if (this.callbacks.onSaveMap) this.callbacks.onSaveMap();
        });

        this.mapListBtn.addEventListener('click', () => {
            this.showMapList();
        });

        // 关闭按钮
        this.closeSettingsBtn.addEventListener('click', () => {
            this.hideSettings();
        });

        this.closeMapListBtn.addEventListener('click', () => {
            this.hideMapList();
        });

        // 点击模态框背景关闭
        this.settingsPanel.addEventListener('click', (e) => {
            if (e.target === this.settingsPanel) {
                this.hideSettings();
            }
        });

        this.mapListPanel.addEventListener('click', (e) => {
            if (e.target === this.mapListPanel) {
                this.hideMapList();
            }
        });

        // 设置滑块事件
        Object.keys(this.settingInputs).forEach(key => {
            const input = this.settingInputs[key];
            const display = this.settingValueDisplays[key];

            input.addEventListener('input', () => {
                if (display) {
                    display.textContent = input.value;
                }
                if (this.callbacks.onSettingsChange) {
                    this.callbacks.onSettingsChange(this.getSettings());
                }
            });

            // 对于select元素和checkbox，也需要监听change事件
            if (input.tagName === 'SELECT' || input.type === 'checkbox') {
                input.addEventListener('change', () => {
                    if (this.callbacks.onSettingsChange) {
                        this.callbacks.onSettingsChange(this.getSettings());
                    }
                });
            }
        });

        // 清空数据按钮
        this.clearDataBtn.addEventListener('click', () => {
            if (confirm('确定要清空所有记录吗？这将删除分数、设置和保存的地图，且无法恢复！')) {
                if (StorageManager.clearAll()) {
                    alert('所有记录已清空');
                    if (this.callbacks.onClearData) this.callbacks.onClearData();
                    this.hideSettings();
                }
            }
        });
    }

    /**
     * 更新分数显示
     * @param {number} player1Deaths - 玩家1死亡次数
     * @param {number} player2Deaths - 玩家2死亡次数
     */
    updateScores(player1Deaths, player2Deaths) {
        this.player1DeathsEl.textContent = player1Deaths;
        this.player2DeathsEl.textContent = player2Deaths;
    }

    /**
     * 显示设置面板
     */
    showSettings() {
        this.settingsPanel.classList.remove('hidden');
    }

    /**
     * 隐藏设置面板
     */
    hideSettings() {
        this.settingsPanel.classList.add('hidden');
    }

    /**
     * 切换设置面板
     */
    toggleSettings() {
        if (this.settingsPanel.classList.contains('hidden')) {
            this.showSettings();
        } else {
            this.hideSettings();
        }
    }

    /**
     * 显示地图列表
     */
    showMapList() {
        this.renderMapList();
        this.mapListPanel.classList.remove('hidden');
    }

    /**
     * 隐藏地图列表
     */
    hideMapList() {
        this.mapListPanel.classList.add('hidden');
    }

    /**
     * 渲染地图列表
     */
    renderMapList() {
        const maps = StorageManager.loadMaps();

        // 清空现有内容
        this.mapGrid.innerHTML = '';

        if (maps.length === 0) {
            // 没有地图，显示提示消息
            this.noMapsMessage.classList.remove('hidden');
        } else {
            // 有地图，隐藏提示消息
            this.noMapsMessage.classList.add('hidden');

            // 渲染每个地图卡片
            maps.forEach(map => {
                const card = this.createMapCard(map);
                this.mapGrid.appendChild(card);
            });
        }
    }

    /**
     * 创建地图卡片
     * @param {Object} map - 地图数据
     * @returns {HTMLElement}
     */
    createMapCard(map) {
        const card = document.createElement('div');
        card.className = 'map-card';

        // 缩略图
        const thumbnail = document.createElement('img');
        thumbnail.className = 'map-thumbnail';
        thumbnail.src = map.thumbnail;
        thumbnail.alt = map.name;
        card.appendChild(thumbnail);

        // 地图信息
        const info = document.createElement('div');
        info.className = 'map-info';

        const name = document.createElement('div');
        name.className = 'map-name';
        name.textContent = map.name;
        info.appendChild(name);

        const date = document.createElement('div');
        date.className = 'map-date';
        date.textContent = this.formatDate(map.createdAt);
        info.appendChild(date);

        card.appendChild(info);

        // 删除按钮
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-map-btn';
        deleteBtn.innerHTML = '&times;';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteMap(map.id);
        });
        card.appendChild(deleteBtn);

        // 点击加载地图
        card.addEventListener('click', () => {
            this.loadMap(map);
        });

        return card;
    }

    /**
     * 删除地图
     * @param {string} mapId - 地图ID
     */
    deleteMap(mapId) {
        if (StorageManager.deleteMap(mapId)) {
            this.renderMapList();
        }
    }

    /**
     * 加载地图
     * @param {Object} map - 地图数据
     */
    loadMap(map) {
        if (this.callbacks.onLoadMap) {
            this.callbacks.onLoadMap(map);
        }
        this.hideMapList();
    }

    /**
     * 格式化日期
     * @param {number} timestamp - 时间戳
     * @returns {string}
     */
    formatDate(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;

        // 一天内显示相对时间
        if (diff < 24 * 60 * 60 * 1000) {
            const hours = Math.floor(diff / (60 * 60 * 1000));
            if (hours < 1) {
                const minutes = Math.floor(diff / (60 * 1000));
                return minutes < 1 ? '刚刚' : `${minutes}分钟前`;
            }
            return `${hours}小时前`;
        }

        // 否则显示日期
        return `${date.getMonth() + 1}/${date.getDate()}`;
    }

    /**
     * 设置设置值
     * @param {Object} settings - 设置对象
     */
    setSettings(settings) {
        this.settingInputs.bulletSpeed.value = settings.BULLET_SPEED;
        this.settingInputs.player1MoveSpeed.value = settings.PLAYER1_MOVE_SPEED;
        this.settingInputs.player1RotateSpeed.value = settings.PLAYER1_ROTATE_SPEED;
        this.settingInputs.player2MoveSpeed.value = settings.PLAYER2_MOVE_SPEED;
        this.settingInputs.player2RotateSpeed.value = settings.PLAYER2_ROTATE_SPEED;
        this.settingInputs.wallCount.value = settings.WALL_COUNT;
        this.settingInputs.player2AimMode.value = settings.PLAYER2_AIM_MODE || 'delta';
        this.settingInputs.showCollisionBoxes.checked = settings.SHOW_COLLISION_BOXES !== undefined ? settings.SHOW_COLLISION_BOXES : true;

        // 更新显示值
        Object.keys(this.settingInputs).forEach(key => {
            const input = this.settingInputs[key];
            const display = this.settingValueDisplays[key];
            if (display) {
                display.textContent = input.value;
            }
        });
    }

    /**
     * 获取当前设置
     * @returns {Object}
     */
    getSettings() {
        return {
            BULLET_SPEED: parseFloat(this.settingInputs.bulletSpeed.value),
            PLAYER1_MOVE_SPEED: parseFloat(this.settingInputs.player1MoveSpeed.value),
            PLAYER1_ROTATE_SPEED: parseFloat(this.settingInputs.player1RotateSpeed.value),
            PLAYER2_MOVE_SPEED: parseFloat(this.settingInputs.player2MoveSpeed.value),
            PLAYER2_ROTATE_SPEED: parseFloat(this.settingInputs.player2RotateSpeed.value),
            WALL_COUNT: parseInt(this.settingInputs.wallCount.value),
            PLAYER2_AIM_MODE: this.settingInputs.player2AimMode.value,
            SHOW_COLLISION_BOXES: this.settingInputs.showCollisionBoxes.checked
        };
    }

    /**
     * 注册回调函数
     * @param {string} event - 事件名
     * @param {Function} callback - 回调函数
     */
    on(event, callback) {
        this.callbacks[event] = callback;
    }

    /**
     * 检查是否有面板打开
     * @returns {boolean}
     */
    isAnyPanelOpen() {
        return !this.settingsPanel.classList.contains('hidden') ||
               !this.mapListPanel.classList.contains('hidden');
    }

    /**
     * 关闭所有面板
     */
    closeAllPanels() {
        this.settingsPanel.classList.add('hidden');
        this.mapListPanel.classList.add('hidden');
    }
}

export default UIManager;
