<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { getPlayer, getAssets, getRecent, getItems } from '../api'

const authStore = useAuthStore()
const playerData = ref<any>(null)
const assetsData = ref<any>(null)
const recentData = ref<any>(null)
const topItemsData = ref<any[]>([])
const loading = ref(false)
const itemsLoading = ref(false)

const CACHE_KEY = 'profile_cache'
const today = new Date().toDateString()

function saveCache(data: any) {
  localStorage.setItem(CACHE_KEY, JSON.stringify({ date: today, ...data }))
}

function loadCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const cache = JSON.parse(raw)
    return cache.date === today ? cache : null
  } catch {
    return null
  }
}

const formatMoney = (value: number | string) => {
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(num)) return '0'
  return num >= 0 ? `+${num}` : `${num}`
}

const isNegativeMoney = (value: number | string) => {
  const num = typeof value === 'string' ? parseFloat(value) : value
  return !isNaN(num) && num < 0
}

const loadAllData = async () => {
  // 先尝试读缓存
  const cache = loadCache()
  if (cache) {
    playerData.value = cache.playerData
    assetsData.value = cache.assetsData
    recentData.value = cache.recentData
    topItemsData.value = cache.topItemsData
    return
  }

  // 无缓存，并发请求 player/assets/recent
  loading.value = true
  try {
    const [player, assets, recent] = await Promise.all([
      getPlayer(),
      getAssets(),
      getRecent()
    ])
    playerData.value = player
    assetsData.value = assets
    recentData.value = recent
  } catch (error) {
    console.error('获取基础数据失败:', error)
  } finally {
    loading.value = false
  }

  // 并发获取 topItems
  const list = recentData.value?.data?.userCollectionTop?.list
  if (list?.length) {
    itemsLoading.value = true
    try {
      const items = await Promise.all(
        list.map(async (item: any) => {
          try {
            const res = await getItems({ item_id: item.objectID })
            if (res.data?.[0]) return { ...res.data[0], price: item.price, count: item.count, objectID: item.objectID }
          } catch {}
          return null
        })
      )
      topItemsData.value = items.filter(Boolean)
    } finally {
      itemsLoading.value = false
    }
  }

  // 写入缓存
  saveCache({
    playerData: playerData.value,
    assetsData: assetsData.value,
    recentData: recentData.value,
    topItemsData: topItemsData.value
  })
}

onMounted(() => {
  if (authStore.isLoggedIn) loadAllData()
})
</script>

<template>
  <div class="profile-container">
    <div class="profile-header">
      <h1 class="profile-title">我的</h1>
    </div>

    <!-- 未登录提示 -->
    <div v-if="!authStore.isLoggedIn" class="placeholder">
      <p>请先登录以查看个人信息</p>
    </div>

    <!-- 加载状态 -->
    <div v-else-if="loading" class="loading-container">
      <el-icon class="is-loading" :size="32">
        <span>⏳</span>
      </el-icon>
      <p>加载中...</p>
    </div>

    <!-- 个人信息 -->
    <div v-else class="profile-content">
      <!-- 角色信息 -->
      <section class="info-card">
        <div class="card-header">
          <h2 class="card-title">角色信息</h2>
        </div>
        <div class="card-content">
          <div v-if="playerData && playerData.data" class="asset-grid">
            <div class="asset-item">
              <div class="asset-icon">👤</div>
              <div class="asset-info">
                <div class="asset-label">游戏名</div>
                <div class="asset-value">{{ playerData.data.player.charac_name || '未知' }}</div>
              </div>
            </div>
            <div class="asset-item">
              <div class="asset-icon">👍</div>
              <div class="asset-info">
                <div class="asset-label">获得的点赞</div>
                <div class="asset-value">{{ playerData.data.tickets || '0' }}</div>
              </div>
            </div>
            <div class="asset-item">
              <div class="asset-icon">💰</div>
              <div class="asset-info">
                <div class="asset-label">哈夫币数量</div>
                <div class="asset-value">{{ playerData.data.money || '0' }}</div>
              </div>
            </div>
            <div class="asset-item">
              <div class="asset-icon">🎯</div>
              <div class="asset-info">
                <div class="asset-label">本赛季撤离率</div>
                <div class="asset-value">{{ playerData.data.game.tdmsuccessratio || '0' }}</div>
              </div>
            </div>
          </div>
          <div v-else class="placeholder">
            <p>暂无角色数据</p>
          </div>
        </div>
      </section>

      <!-- 昨日收益 -->
      <section class="info-card">
        <div class="card-header">
          <h2 class="card-title">昨日收益</h2>
          <div
            v-if="recentData && recentData.data"
            class="earnings-badge"
            :class="{ 'earnings-badge-negative': isNegativeMoney(recentData.data.recentGain) }"
          >
            <span class="earnings-value">{{ formatMoney(recentData.data.recentGain || 0) }}</span>
          </div>
        </div>
        <div class="card-content">
          <h4>昨日出货</h4>
          <div v-if="itemsLoading" class="loading-container">
            <el-icon class="is-loading" :size="24">
              <span>⏳</span>
            </el-icon>
            <p>加载中...</p>
          </div>
          <div v-else-if="topItemsData && topItemsData.length > 0" class="top-items-grid">
            <div
              v-for="item in topItemsData"
              :key="item.objectID"
              class="top-item-card"
            >
              <div class="top-item-image">
                <img :src="item.pic || item.icon || ''" :alt="item.objectName || item.name" />
              </div>
              <div class="top-item-info">
                <div class="top-item-name">{{ item.objectName || item.name }}</div>
                <div class="top-item-value">{{ parseFloat(item.price).toLocaleString() }}</div>
              </div>
            </div>
          </div>
          <div v-else class="placeholder">
            <p>暂无物品数据</p>
          </div>
        </div>
      </section>

    </div>
  </div>
</template>

<style scoped>
.profile-container {
  min-height: 100vh;
  padding: 24px;
  background-color: var(--bg-color);
}

.profile-header {
  margin-bottom: 24px;
}

.profile-title {
  font-size: 28px;
  font-weight: 600;
  color: var(--text-color);
  margin: 0;
}

.profile-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1200px;
}

.info-card {
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 24px;
  transition: all 0.3s;
}

.info-card:hover {
  box-shadow: var(--shadow-hover);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: start;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
}

.earnings-badge {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 8px 16px;
  background-color: var(--primary-light);
  border-radius: 8px;
  margin-left: 30px;
}

.earnings-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--primary-color);
  font-family: 'Courier New', monospace;
}

.earnings-label {
  font-size: 14px;
  color: var(--text-secondary);
  font-weight: 500;
}

.earnings-badge-negative {
  background-color: rgba(255, 107, 107, 0.15);
}

.earnings-badge-negative .earnings-value {
  color: #ff6b6b;
}

.subtitle{
  margin-bottom: 20px;
}

.card-content {
  min-height: 100px;
}

.asset-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.asset-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  transition: all 0.2s;
}

.asset-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-hover);
}

.asset-icon {
  font-size: 32px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--primary-light);
  border-radius: 12px;
}

.asset-info {
  flex: 1;
}

.asset-label {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.asset-value {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-color);
  font-family: 'Courier New', monospace;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 16px;
}

.stat-item {
  text-align: center;
  padding: 20px;
  background-color: var(--hover-bg);
  border-radius: 8px;
}

.stat-label {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: var(--primary-color);
  font-family: 'Courier New', monospace;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.recent-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  transition: all 0.2s;
}

.recent-item:hover {
  transform: translateX(4px);
  box-shadow: var(--shadow-hover);
}

.recent-info {
  flex: 1;
}

.recent-name {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-color);
  margin-bottom: 4px;
}

.recent-time {
  font-size: 13px;
  color: var(--text-secondary);
}

.recent-value {
  font-size: 18px;
  font-weight: 600;
  color: #4caf50;
  font-family: 'Courier New', monospace;
}

/* 最贵物品样式 */
.top-items-grid {
  margin-top: 20px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.top-item-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  background-color: var(--hover-bg);
  border-radius: 12px;
  border: 1px solid var(--border-color);
  transition: all 0.3s;
  cursor: pointer;
}

.top-item-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-hover);
  border-color: var(--primary-color);
}

.top-item-image {
  width: 100%;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--card-bg);
  border-radius: 8px;
  margin-bottom: 12px;
  overflow: hidden;
}

.top-item-image img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.top-item-info {
  width: 100%;
  text-align: center;
}

.top-item-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.top-item-value {
  font-size: 18px;
  font-weight: 700;
  color: var(--primary-color);
  font-family: 'Courier New', monospace;
}

.placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: var(--text-secondary);
}

.placeholder p {
  margin: 8px 0;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 400px;
  gap: 16px;
  color: var(--text-secondary);
}

@media (max-width: 768px) {
  .profile-container {
    padding: 16px;
  }

  .asset-grid,
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .top-items-grid {
    grid-template-columns: 1fr;
  }
}
</style>
