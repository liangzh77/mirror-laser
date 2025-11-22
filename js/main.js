/**
 * 游戏入口文件
 * 初始化并启动游戏
 */

import { Game } from './game.js';

/**
 * 页面加载完成后启动游戏
 */
window.addEventListener('DOMContentLoaded', () => {
    // 获取Canvas元素
    const canvas = document.getElementById('game-canvas');

    if (!canvas) {
        console.error('找不到Canvas元素');
        return;
    }

    // 创建游戏实例
    const game = new Game(canvas);

    // 启动游戏
    game.start();

    // 开发模式：将游戏实例挂载到window，方便调试
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        window.game = game;
        console.log('🎮 游戏已启动！');
        console.log('💡 调试提示：可以通过 window.game 访问游戏实例');
    }
});
