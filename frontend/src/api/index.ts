import request from './request'

// 获取密码门密码
export const getPassword = () => {
  return request.get('/game/password')
}

// 获取物品信息
export const getItems = (params?: { type?: string; sub_type?: string; item_id?: string }) => {
  return request.get('/game/items', { params })
}

// 获取物品价格
export const getItemPrice = (params: { ids: string; recent?: number }) => {
  return request.get('/game/price', { params })
}

// 获取特勤处制造信息
export const getManufactureRecommend = () => {
  return request.get('/game/manufacture')
}


// 获取制造台推荐（特勤处）
export const getRecommendation = (place?: string) => {
  return request.get('/game/recommendation', { params: { place: place || 'tech' } })
}

// 获取玩家信息
export const getPlayer = (params?: { season_id?: number }) => {
  return request.get('/game/player', { params })
}

// 获取资产信息
export const getAssets = () => {
  return request.get('/game/assets')
}

// 获取最近收益
export const getRecent = () => {
  return request.get('/game/recent')
}

// 摸金模拟器抽奖
export const drawGold = (params?: { times?: number; candidateCount?: number }) => {
  return request.get('/tools/draw', { params, timeout: 30000 })
}
