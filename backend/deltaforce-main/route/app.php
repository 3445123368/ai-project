<?php

use think\facade\Route;

Route::group('qq', function () {
    Route::rule('sig', 'QQ/getQrSig');
    Route::rule('status', 'QQ/getAction');
    Route::rule('access', 'QQ/getAccessToken');
    Route::rule('update_access', 'QQ/updateAccessToken');
});
Route::group('wechat', function () {
    Route::rule('login', 'Wechat/login');
    Route::rule('status', 'Wechat/status');
    Route::rule('access', 'Wechat/getAccessToken');
    Route::rule('update_access', 'Wechat/updateAccessToken');
});
Route::group('qqsafe', function () {
    Route::rule('sig', 'QQSafe/getQrSig');
    Route::rule('status', 'QQSafe/getAction');
    Route::rule('access', 'QQSafe/getAccessToken');
    Route::rule('report', 'QQSafe/report');
    Route::rule('bannedList', 'QQSafe/bannedList');
});
Route::group('wegame', function () {
    Route::group('qq', function () {
        Route::rule('sig', 'Wegame/getQrSig');
        Route::rule('status', 'Wegame/getAction');
        Route::rule('access', 'Wegame/getAccessToken');
    });
    Route::group('wechat', function () {
        Route::rule('login', 'Wegame/login');
        Route::rule('status', 'Wegame/status');
        Route::rule('access', 'Wegame/getWechatAccessToken');
    });
    Route::rule('gift', 'Wegame/gift');
    Route::rule('card', 'Wegame/card');
});
Route::group('tools', function () {
    Route::rule('draw', 'Tools/drawByGridAndGrade');
});
Route::group('ai', function () {
    Route::rule('chat', 'AI/chat');
});
Route::group('game', function () {
    Route::rule('password', 'Game/password');
    Route::rule('manufacture', 'Game/manufacture');
    Route::rule('items', 'Game/items');
    Route::rule('price', 'Game/price');
    Route::rule('recommendation', 'Game/recommendation');
    Route::rule('player', 'Game/player');
    Route::rule('assets', 'Game/assets');
    Route::rule('recent', 'Game/recent');
});
