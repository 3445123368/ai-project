<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { Moon, Sunny, Menu as IconMenu, User } from '@element-plus/icons-vue'
import { useThemeStore } from '../stores/theme'
import { useAuthStore } from '../stores/auth'
import { getPassword, getManufactureRecommend, getPlayer, getAssets, getRecent } from '../api'
import LoginModal from '../components/LoginModal.vue'
import ItemGuideView from './ItemGuideView.vue'
import ProfileView from './ProfileView.vue'
import GoldDiggerView from './GoldDiggerView.vue'


const themeStore = useThemeStore()
const authStore = useAuthStore()
const passwordData = ref<any>(null)
const manufactureData = ref<any>(null)
const playerData = ref<any>(null)
const assetsData = ref<any>(null)
const recentData = ref<any>(null)
const loading = ref(false)
const manufactureLoading = ref(false)
const menuCollapsed = ref(false)
const showLoginModal = ref(false)
const currentView = ref('home')
let countdownTimer: number | null = null

// 背景图片列表
const backgroundImages = [
  'https://s3.oss.hengj.cn/one/autoup/16bc0fec-d65e-4bae-9a08-dabe8af2dac9/20251129/HNwXF3/new2_CommonHall_Sp_SOL_03.webp',
  'https://s3.oss.hengj.cn/one/autoup/13715159-7596-48fc-bc9b-79989419d472/20251129/4AbPs1/new2_CommonHall_Sp_SOL_09.webp',
  'https://s3.oss.hengj.cn/one/autoup/4964b3c2-c2b3-4e4e-b430-8d99c09731f8/20251129/ITsK6u/new2_CommonHall_Sp_SOL_01.webp',
  'https://s3.oss.hengj.cn/one/autoup/e8614230-72c2-41b5-afc3-df317d545c48/20251129/SD8FJc/new2_CommonHall_Sp_SOL_12.webp',
  'https://s3.oss.hengj.cn/one/autoup/5caec1b2-4cbd-4302-926a-318502b97dcc/20251129/YelogF/new2_CommonHall_Sp_SOL_21.webp'
]

// 检查是否需要刷新密码数据
const shouldRefreshPassword = () => {
  const lastFetchDate = localStorage.getItem('password_fetch_date')
  const today = new Date().toDateString()
  return lastFetchDate !== today
}

// 从缓存加载密码数据
const loadPasswordFromCache = () => {
  const cachedData = localStorage.getItem('password_data')
  if (cachedData) {
    try {
      passwordData.value = JSON.parse(cachedData)
      return true
    } catch (error) {
      console.error('解析缓存数据失败:', error)
      return false
    }
  }
  return false
}

// 格式化时间（秒转换为 HH:MM:SS）
const formatTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

// 获取每日密码
const fetchPassword = async () => {
  try {
    loading.value = true
    const res = await getPassword()
    passwordData.value = res

    // 缓存数据和获取时间
    localStorage.setItem('password_data', JSON.stringify(res))
    localStorage.setItem('password_fetch_date', new Date().toDateString())
  } catch (error) {
    console.error('获取密码失败:', error)
  } finally {
    loading.value = false
  }
}

// 获取制造推荐数据
const fetchManufacture = async () => {
  try {
    manufactureLoading.value = true
    const res = await getManufactureRecommend()
    manufactureData.value = res
    console.log('制造数据:', res)

    // 启动倒计时
    startCountdown()
  } catch (error) {
    console.error('获取制造数据失败:', error)
  } finally {
    manufactureLoading.value = false
  }
}

// 启动倒计时
const startCountdown = () => {
  // 清除之前的定时器
  if (countdownTimer) {
    clearInterval(countdownTimer)
  }

  // 每秒更新一次
  countdownTimer = window.setInterval(() => {
    if (manufactureData.value?.data?.placeData) {
      manufactureData.value.data.placeData.forEach((device: any) => {
        if (device.leftTime > 0) {
          device.leftTime--
        }
      })
    }
  }, 1000)
}

// 停止倒计时
const stopCountdown = () => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
}

// 获取玩家数据
const fetchPlayerData = async () => {
  try {
    const res = await getPlayer()
    playerData.value = res
    console.log('玩家数据:', res)
  } catch (error) {
    console.error('获取玩家数据失败:', error)
  }
}

// 获取资产数据
const fetchAssetsData = async () => {
  try {
    const res = await getAssets()
    assetsData.value = res
    console.log('资产数据:', res)
  } catch (error) {
    console.error('获取资产数据失败:', error)
  }
}

// 获取最近收益数据
const fetchRecentData = async () => {
  try {
    const res = await getRecent()
    recentData.value = res
    console.log('最近收益数据:', res)
  } catch (error) {
    console.error('获取最近收益数据失败:', error)
  }
}

// 切换视图
const switchView = (view: string) => {
  currentView.value = view
  if (view === 'profile' && authStore.isLoggedIn) {
    // 切换到"我的"页面时，获取个人数据
    fetchPlayerData()
    fetchAssetsData()
    fetchRecentData()
  }
}

// 处理登录
const handleLogin = () => {
  showLoginModal.value = true
}

// 处理登出
const handleLogout = () => {
  authStore.logout()
}

// 登录成功后的处理
const onLoginSuccess = () => {
  // 刷新数据
  fetchPassword()
  fetchManufacture()
}

onMounted(() => {
  authStore.init()
  // 如果已登录，检查缓存或获取数据
  if (authStore.isLoggedIn) {
    // 先尝试从缓存加载密码
    const hasCache = loadPasswordFromCache()

    // 如果没有缓存或需要刷新，则请求新数据
    if (!hasCache || shouldRefreshPassword()) {
      fetchPassword()
    }

    // 获取制造数据
    fetchManufacture()
  }
})

onBeforeUnmount(() => {
  // 组件卸载时清除定时器
  stopCountdown()
})
</script>

<template>
  <div class="app-container">
    <!-- 顶部导航栏 -->
    <header class="app-header">
      <div class="header-left">
        <el-button
          :icon="IconMenu"
          text
          @click="menuCollapsed = !menuCollapsed"
          class="menu-toggle"
        />
        <h1 class="app-title">三角洲工具箱</h1>
      </div>

      <div class="header-right">
        <!-- 登录/用户信息 -->
        <div v-if="!authStore.isLoggedIn">
          <el-button type="primary" @click="handleLogin">
            <el-icon><User /></el-icon>
            <span>登录</span>
          </el-button>
        </div>
        <div v-else class="user-info">
          <el-dropdown @command="handleLogout">
            <el-button circle>
              <el-icon><User /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>
                  已登录
                </el-dropdown-item>
                <el-dropdown-item command="logout">
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>

        <el-button
          :icon="themeStore.isDark ? Sunny : Moon"
          circle
          @click="themeStore.toggleTheme"
          class="theme-toggle"
        />
      </div>
    </header>

    <!-- 登录模态框 -->
    <LoginModal
      v-if="showLoginModal"
      @close="showLoginModal = false"
      @success="onLoginSuccess"
    />

    <div class="app-body">
      <!-- 左侧导航 -->
      <aside class="app-sidebar" :class="{ collapsed: menuCollapsed }">
        <nav class="nav-menu">
          <a @click="switchView('home')" class="nav-item" :class="{ active: currentView === 'home' }">
            <span class="nav-icon">🏠</span>
            <span class="nav-text">首页</span>
          </a>
          <a @click="switchView('items')" class="nav-item" :class="{ active: currentView === 'items' }">
            <span class="nav-icon">📦</span>
            <span class="nav-text">物品图鉴</span>
          </a>
          <a @click="switchView('profile')" class="nav-item" :class="{ active: currentView === 'profile' }">
            <span class="nav-icon">👤</span>
            <span class="nav-text">我的</span>
          </a>
          <a @click="switchView('gold')" class="nav-item" :class="{ active: currentView === 'gold' }">
            <span class="nav-icon">🪙</span>
            <span class="nav-text">摸金模拟器</span>
          </a>
        </nav>
      </aside>

      <!-- 主内容区 -->
      <main class="app-main">
        <!-- 首页内容 -->
        <div v-if="currentView === 'home'">
          

        <!-- 功能模块 -->
        <div class="modules-container">
          <!-- 每日密码 -->
          <section class="module-card">
            <div class="module-header">
              <h2 class="module-title">每日密码</h2>
              <el-tag size="small" type="success">实时更新</el-tag>
            </div>
            <div class="module-content">
              <!-- 加载状态 -->
              <div v-if="loading" class="loading-container">
                <el-icon class="is-loading" :size="32">
                  <span>⏳</span>
                </el-icon>
                <p>加载中...</p>
              </div>

              <!-- 未登录提示 -->
              <div v-else-if="!authStore.isLoggedIn" class="placeholder">
                <p>请先登录以查看每日密码</p>
                <el-button type="primary" @click="handleLogin" style="margin-top: 16px">
                  立即登录
                </el-button>
              </div>

              <!-- 密码数据 -->
              <div v-else-if="passwordData && passwordData.data" class="password-grid">
                <div
                  v-for="([mapName, password], index) in Object.entries(passwordData.data)"
                  :key="mapName"
                  class="password-item"
                  :style="{ backgroundImage: `url(${backgroundImages[index] || backgroundImages[0]})` }"
                >
                  <div class="password-map">{{ mapName }}</div>
                  <div class="password-code">{{ password }}</div>
                </div>
              </div>

              <!-- 无数据 -->
              <div v-else class="placeholder">
                <p>暂无密码数据</p>
                <el-button @click="fetchPassword" style="margin-top: 16px">
                  刷新数据
                </el-button>
              </div>
            </div>
          </section>

          <!-- 特勤处制造 -->
          <section class="module-card">
            <div class="module-header">
              <h2 class="module-title">特勤处制造</h2>
            </div>
            <div class="module-content">
              <!-- 加载状态 -->
              <div v-if="manufactureLoading" class="loading-container">
                <el-icon class="is-loading" :size="32">
                  <span>⏳</span>
                </el-icon>
                <p>加载中...</p>
              </div>

              <!-- 未登录提示 -->
              <div v-else-if="!authStore.isLoggedIn" class="placeholder">
                <p>请先登录以查看制造数据</p>
                <el-button type="primary" @click="handleLogin" style="margin-top: 16px">
                  立即登录
                </el-button>
              </div>

              <!-- 制作详情：显示制造数据 -->
              <div v-else-if="manufactureData && manufactureData.data" class="manufacture-grid">
                <!-- 如果有正在制作的物品，显示 placeData -->
                <template v-if="manufactureData.data.placeData && manufactureData.data.placeData.length > 0">
                  <div
                    v-for="(device, index) in manufactureData.data.placeData"
                    :key="device.Id"
                    class="manufacture-item"
                    :class="`manufacture-item-${(index % 4) + 1}`"
                  >
                    <!-- 闲置中：只显示文字 -->
                    <div v-if="device.Status === '闲置中'" class="manufacture-idle">
                      闲置中
                    </div>
                    <!-- 制作中：显示完整信息 -->
                    <template v-else>
                      <div class="manufacture-image">
                        <img
                          :src="manufactureData.data.relateMap[device.objectId]?.pic || ''"
                          :alt="manufactureData.data.relateMap[device.objectId]?.objectName || device.Name"
                        />
                      </div>
                      <div class="manufacture-info">
                        <div class="manufacture-place">{{ device.placeName || '特勤处' }}</div>
                        <div class="manufacture-name">{{ manufactureData.data.relateMap[device.objectId]?.objectName || device.Name }}</div>
                        <div class="manufacture-time">
                          剩余: {{ formatTime(device.leftTime) }}
                        </div>
                      </div>
                    </template>
                  </div>
                </template>
                <!-- 如果没有正在制作的物品，显示推荐物品 -->
                <template v-else>
                  <div
                    v-for="(objectId, index) in Object.keys(manufactureData.data.relateMap)"
                    :key="objectId"
                    class="manufacture-item"
                    :class="`manufacture-item-${(index % 4) + 1}`"
                  >
                    <div class="manufacture-image">
                      <img :src="manufactureData.data.relateMap[objectId].pic || ''" :alt="manufactureData.data.relateMap[objectId].objectName" />
                    </div>
                    <div class="manufacture-info">
                      <div class="manufacture-place">特勤处</div>
                      <div class="manufacture-name">{{ manufactureData.data.relateMap[objectId].objectName }}</div>
                      <div class="manufacture-time">
                        {{ manufactureData.data.relateMap[objectId].secondClassCN || manufactureData.data.relateMap[objectId].thirdClassCN || '未知分类' }}
                      </div>
                    </div>
                  </div>
                </template>
              </div>

              <!-- 无数据 -->
              <div v-else class="placeholder">
                <p>暂无制造数据</p>
                <el-button @click="fetchManufacture()" style="margin-top: 16px">
                  刷新数据
                </el-button>
              </div>
            </div>
          </section>
        </div>
        </div>

        <!-- 物品图鉴页面内容 -->
        <ItemGuideView v-else-if="currentView === 'items'" />

        <!-- 摸金模拟器页面内容 -->
        <GoldDiggerView v-else-if="currentView === 'gold'" />

        <!-- 我的页面内容 -->
        <ProfileView v-else-if="currentView === 'profile'" />
      </main>
    </div>
  </div>
</template>

<style scoped>
/* 全局容器 */
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-color);
  color: var(--text-color);
  transition: background-color 0.3s, color 0.3s;
}

/* 顶部导航栏 */
.app-header {
  height: 64px;
  padding: 0 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--header-bg);
  border-bottom: 1px solid var(--border-color);
  backdrop-filter: blur(12px);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 1px 0 var(--border-color), 0 4px 24px rgba(0, 0, 0, 0.3);
}

html.dark .app-header {
  border-bottom-color: var(--primary-color);
  box-shadow: 0 1px 0 var(--primary-color), 0 0 40px rgba(0, 255, 136, 0.05);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.menu-toggle {
  font-size: 20px;
}

.app-title {
  font-size: 20px;
  font-weight: 700;
  margin: 0;
  color: var(--primary-color);
  letter-spacing: 2px;
  text-transform: uppercase;
  font-family: 'Courier New', monospace;
}

html.dark .app-title {
  text-shadow: 0 0 12px var(--glow-color);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.theme-toggle {
  font-size: 18px;
}

/* 主体区域 */
.app-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 侧边栏 */
.app-sidebar {
  width: 240px;
  background-color: var(--sidebar-bg);
  border-right: 1px solid var(--border-color);
  padding: 24px 0;
  transition: width 0.3s, transform 0.3s;
  overflow: hidden;
}

html.dark .app-sidebar {
  border-right-color: var(--border-color);
  box-shadow: 2px 0 20px rgba(0, 0, 0, 0.4);
}

.app-sidebar.collapsed {
  width: 0;
  padding: 0;
}

.nav-menu {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 12px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  text-decoration: none;
  color: var(--text-secondary);
  transition: all 0.2s;
  cursor: pointer;
  border-left: 3px solid transparent;
}

.nav-item:hover {
  background-color: var(--hover-bg);
  color: var(--text-color);
  border-left-color: var(--primary-color);
}

.nav-item.active {
  background-color: var(--primary-light);
  color: var(--primary-color);
  font-weight: 500;
  border-left-color: var(--primary-color);
}

html.dark .nav-item.active {
  box-shadow: inset 0 0 20px rgba(0, 255, 136, 0.05);
}

html.dark .nav-item:hover {
  background-color: var(--hover-bg);
}

html.dark .nav-item.active .nav-text {
  text-shadow: 0 0 8px var(--glow-color);
}

.nav-icon {
  font-size: 20px;
  flex-shrink: 0;
}

.nav-text {
  font-size: 14px;
  white-space: nowrap;
}

/* 主内容区 */
.app-main {
  flex: 1;
  padding: 32px;
  overflow-y: auto;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
}

/* 统计卡片网格 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-hover);
}

.stat-icon {
  font-size: 32px;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--primary-light);
  border-radius: 12px;
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-color);
}

/* 功能模块容器 */
.modules-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.module-card {
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 24px;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}

.module-card:hover {
  box-shadow: var(--shadow-hover);
  border-color: var(--primary-color);
}

html.dark .module-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--primary-color), transparent);
  opacity: 0;
  transition: opacity 0.3s;
}

html.dark .module-card:hover::before {
  opacity: 1;
}

.module-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
}

.module-title {
  font-size: 18px;
  font-weight: 700;
  margin: 0;
  color: var(--text-color);
  letter-spacing: 1px;
  font-family: 'Courier New', monospace;
}

html.dark .module-title {
  color: var(--primary-color);
  text-shadow: 0 0 8px var(--glow-color);
}

.module-content {
  min-height: 130px;
  display: flex;
  align-items: center;
  justify-content: center;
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

.placeholder-hint {
  font-size: 14px;
  color: var(--text-tertiary);
}

/* 密码网格 */
.password-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
  width: 100%;
}

.password-item {
  padding: 16px;
  background-color: var(--hover-bg);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  transition: all 0.2s;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

.password-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1;
  transition: background 0.2s;
}

.password-item:hover::before {
  background: rgba(0, 0, 0, 0.3);
}

.password-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-hover);
  border-color: var(--primary-color);
}

.password-map {
  font-size: 14px;
  color: #ffffff;
  margin-bottom: 8px;
  position: relative;
  z-index: 2;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.8);
}

.password-code {
  font-size: 24px;
  font-weight: 600;
  color: #ffffff;
  font-family: 'Courier New', monospace;
  letter-spacing: 2px;
  position: relative;
  z-index: 2;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.8);
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  gap: 16px;
  color: var(--text-secondary);
}

/* 制造网格 */
.manufacture-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
  width: 100%;
}

.manufacture-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-radius: 8px;
  transition: all 0.2s;
  cursor: pointer;
}

.manufacture-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-hover);
}

/* 4种不同的背景色 */
.manufacture-item-1 {
  background: linear-gradient(135deg, rgba(0, 255, 136, 0.1), rgba(0, 255, 136, 0.03));
  border: 1px solid rgba(0, 255, 136, 0.25);
}

.manufacture-item-2 {
  background: linear-gradient(135deg, rgba(255, 107, 53, 0.1), rgba(255, 107, 53, 0.03));
  border: 1px solid rgba(255, 107, 53, 0.25);
}

.manufacture-item-3 {
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.1), rgba(56, 189, 248, 0.03));
  border: 1px solid rgba(56, 189, 248, 0.25);
}

.manufacture-item-4 {
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.1), rgba(251, 191, 36, 0.03));
  border: 1px solid rgba(251, 191, 36, 0.25);
}

.manufacture-idle {
  width: 100%;
  text-align: center;
  font-size: 15px;
  color: var(--text-tertiary);
}

.manufacture-image {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  background-color: rgba(255, 255, 255, 0.9);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.manufacture-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.manufacture-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.manufacture-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-color);
  line-height: 1.4;
}

.manufacture-place {
  font-size: 12px;
  color: var(--text-tertiary);
  margin-top: 2px;
}

.manufacture-time,
.manufacture-profit {
  font-size: 14px;
  color: var(--text-secondary);
  font-family: 'Courier New', monospace;
  margin-top: 4px;
}

.manufacture-profit {
  color: var(--primary-color);
  font-weight: 600;
}

/* 我的页面样式 */
.profile-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.asset-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  width: 100%;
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

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
  width: 100%;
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

/* 响应式设计 */
@media (max-width: 768px) {
  .app-header {
    padding: 0 16px;
  }

  .app-main {
    padding: 16px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .app-sidebar {
    position: fixed;
    left: 0;
    top: 64px;
    bottom: 0;
    z-index: 99;
    transform: translateX(0);
  }

  .app-sidebar.collapsed {
    transform: translateX(-100%);
  }
}
</style>

<style>
/* CSS变量 - 浅色主题（科技感浅色） */
:root {
  --bg-color: #f0f4f8;
  --header-bg: rgba(240, 244, 248, 0.9);
  --sidebar-bg: #e8edf2;
  --card-bg: #ffffff;
  --text-color: #1a2332;
  --text-secondary: #4a5568;
  --text-tertiary: #718096;
  --border-color: #cbd5e0;
  --hover-bg: #edf2f7;
  --primary-color: #00c896;
  --primary-light: #e6fff8;
  --accent-color: #ff6b35;
  --shadow-hover: 0 4px 16px rgba(0, 200, 150, 0.15);
  --glow-color: rgba(0, 200, 150, 0.3);
}

/* CSS变量 - 暗色主题（军事科技风） */
html.dark {
  --bg-color: #0a0e1a;
  --header-bg: rgba(10, 14, 26, 0.95);
  --sidebar-bg: #0d1220;
  --card-bg: #111827;
  --text-color: #e2e8f0;
  --text-secondary: #94a3b8;
  --text-tertiary: #64748b;
  --border-color: #1e2d3d;
  --hover-bg: #162032;
  --primary-color: #00ff88;
  --primary-light: #0a2a1a;
  --accent-color: #ff6b35;
  --shadow-hover: 0 4px 20px rgba(0, 255, 136, 0.15);
  --glow-color: rgba(0, 255, 136, 0.25);
}

/* Element Plus 组件样式覆盖 */
html.dark .el-button {
  --el-button-bg-color: var(--card-bg);
  --el-button-border-color: var(--border-color);
  --el-button-text-color: var(--text-color);
}

html.dark .el-button:hover {
  --el-button-border-color: var(--primary-color);
  --el-button-text-color: var(--primary-color);
}

html.dark .el-tag {
  --el-tag-bg-color: var(--primary-light);
  --el-tag-border-color: var(--primary-color);
  --el-tag-text-color: var(--primary-color);
}

html.dark .el-dropdown-menu {
  background-color: var(--card-bg);
  border-color: var(--border-color);
}

html.dark .el-dropdown-menu__item {
  color: var(--text-color);
}

html.dark .el-dropdown-menu__item:hover {
  background-color: var(--hover-bg);
  color: var(--primary-color);
}
</style>
