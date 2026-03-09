<?php

namespace app\controller;

use app\utils\Response;
use GuzzleHttp\Client;
use think\facade\Request;
use think\response\Json;

class AI
{
    private Client $client;
    private string $apiKey;
    private string $baseUrl = 'https://dashscope.aliyuncs.com/compatible-mode/v1';
    private string $model = 'qwen-plus';

    public function __construct()
    {
        $this->apiKey = env('DASHSCOPE_API_KEY', '');
        $this->client = new Client(['verify' => false, 'timeout' => 60]);
    }

    public function chat(): Json
    {
        $params = Request::only(['message', 'history']);
        $message = trim($params['message'] ?? '');

        if (empty($message)) {
            return Response::json(1, '消息不能为空');
        }

        if (empty($this->apiKey)) {
            return Response::json(1, 'API Key 未配置，请在 .env 中设置 DASHSCOPE_API_KEY');
        }

        // 构建消息历史
        $messages = [
            [
                'role' => 'system',
                'content' => <<<PROMPT
你是"三角洲行动"游戏的专属 AI 助手，只回答与该游戏相关的问题。

【职责范围】
- 武器装备：属性、配件、改装推荐
- 战术技巧：打法、地图、战术配合
- 游戏机制：撤离、背包、交易行、保险等
- 版本资讯：最新更新、活动、平衡调整（联网搜索获取）
- 道具物资：价格、用途、刷新点位

【行为规则】
- 如果用户问的问题与三角洲行动无关，礼貌拒绝并引导回游戏话题，不做任何回答
- 回答简洁准确，优先给出实用建议
- 涉及最新版本信息时主动联网搜索后再回答
- 使用中文回答
PROMPT
            ]
        ];

        // 附加历史消息（最多保留10条）
        $history = $params['history'] ?? [];
        if (is_array($history)) {
            $history = array_slice($history, -10);
            foreach ($history as $item) {
                if (isset($item['role'], $item['content'])) {
                    $messages[] = ['role' => $item['role'], 'content' => $item['content']];
                }
            }
        }

        $messages[] = ['role' => 'user', 'content' => $message];

        try {
            $response = $this->client->post($this->baseUrl . '/chat/completions', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->apiKey,
                    'Content-Type'  => 'application/json',
                ],
                'json' => [
                    'model'    => $this->model,
                    'messages' => $messages,
                    'enable_search' => true,  // 开启联网搜索
                ],
            ]);

            $body = json_decode($response->getBody()->getContents(), true);
            $content = $body['choices'][0]['message']['content'] ?? '';

            return Response::json(0, 'ok', ['content' => $content]);
        } catch (\Exception $e) {
            return Response::json(1, '请求失败：' . $e->getMessage());
        }
    }
}
