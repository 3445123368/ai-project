<script setup lang="ts">
import { ref } from 'vue'
import { drawGold } from '../api'

const times = ref(1)
const loading = ref(false)
const allResults = ref<any[]>([])
const visibleResults = ref<any[]>([])
const revealing = ref(false)

// 品阶对应的延迟（毫秒），品阶越高出现越慢，增加期待感
const gradeDelay: Record<number, number> = {
  1: 300,
  2: 400,
  3: 600,
  4: 800,
  5: 1200,
  6: 1800,
}

const gradeColors: Record<number, string> = {
  1: '#9e9e9e',
  2: '#4caf50',
  3: '#2196f3',
  4: '#9c27b0',
  5: '#ff9800',
  6: '#f44336',
}

const gradeNames: Record<number, string> = {
  1: '普通',
  2: '优秀',
  3: '精良',
  4: '卓越',
  5: '史诗',
  6: '传说',
}

const getGradeColor = (grade: number) => gradeColors[grade] || '#9e9e9e'
const getGradeName = (grade: number) => gradeNames[grade] || '未知'

const revealCards = (items: any[]) => {
  revealing.value = true
  // 所有卡片初始为"待搜索"，第一张标记为"搜索中"
  visibleResults.value = items.map((item, i) => ({
    ...item,
    _revealed: false,
    _searching: i === 0  // 第一张立即开始搜索
  }))

  let delay = 0
  items.forEach((item, i) => {
    delay += gradeDelay[item.grade] || 400
    setTimeout(() => {
      // 揭示当前卡片
      visibleResults.value[i]._revealed = true
      visibleResults.value[i]._searching = false
      // 标记下一张为"搜索中"
      if (i + 1 < items.length) {
        visibleResults.value[i + 1]._searching = true
      } else {
        revealing.value = false
      }
    }, delay)
  })
}

const draw = async () => {
  if (loading.value || revealing.value) return
  try {
    loading.value = true
    allResults.value = []
    visibleResults.value = []
    const res = await drawGold({ times: times.value, candidateCount: 3 })
    allResults.value = res?.data || []
  } catch (e) {
    console.error('抽奖失败', e)
  } finally {
    loading.value = false
    if (allResults.value.length > 0) {
      revealCards(allResults.value)
    }
  }
}
</script>

<template>
  <div class="gold-digger">
    <div class="gd-header">
      <h2 class="gd-title">摸金模拟器</h2>
      <p class="gd-desc">模拟从收集品中随机获取物品，品阶越高越难摸到</p>
    </div>

    <div class="gd-controls">
      <div class="times-control">
        <span class="control-label">抽取次数</span>
        <el-input-number v-model="times" :min="1" :max="10" :step="1" />
      </div>
      <el-button
        type="primary"
        size="large"
        :loading="loading"
        :disabled="revealing"
        @click="draw"
        class="draw-btn"
      >
        {{ loading ? '摸金中...' : revealing ? '揭示中...' : '开始摸金' }}
      </el-button>
    </div>

    <!-- 空状态 -->
    <div v-if="!loading && !revealing && allResults.length === 0" class="gd-empty">
      <div class="empty-icon">🪙</div>
      <p>点击"开始摸金"，看看你的运气</p>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="gd-loading">
      <div class="search-animation">
        <div class="radar-ring"></div>
        <div class="radar-ring ring-2"></div>
        <div class="radar-ring ring-3"></div>
        <div class="radar-dot">⛏️</div>
      </div>
      <p class="search-text">搜索中<span class="dot-1">.</span><span class="dot-2">.</span><span class="dot-3">.</span></p>
    </div>

    <!-- 结果列表 -->
    <div v-if="!loading && (visibleResults.length > 0 || revealing)" class="gd-results">
      <div class="results-summary">
        <span v-if="revealing">揭示中... {{ visibleResults.length }} / {{ allResults.length }}</span>
        <span v-else>共摸到 <span class="highlight">{{ visibleResults.length }}</span> 件物品</span>
      </div>
      <div class="results-grid">
        <div
          v-for="(item, index) in visibleResults"
          :key="index"
          class="result-card card-enter"
          :class="{ 'card-pending': !item._revealed }"
          :style="item._revealed ? { '--grade-color': getGradeColor(item.grade) } : {}"
        >
          <!-- 未揭示：搜索动画占位 -->
          <template v-if="!item._revealed">
            <div class="card-pending-inner">
              <!-- 当前正在搜索：雷达动画 -->
              <template v-if="item._searching">
                <div class="pending-rings">
                  <div class="pending-ring"></div>
                  <div class="pending-ring ring-2"></div>
                </div>
                <span class="pending-label">搜索中</span>
              </template>
              <!-- 后续等待：静态待搜索 -->
              <template v-else>
                <div class="waiting-icon">?</div>
                <span class="waiting-label">待搜索</span>
              </template>
            </div>
          </template>
          <!-- 已揭示：正常内容 -->
          <template v-else>
            <div class="card-grade-bar"></div>
            <div class="card-image">
              <img :src="item.pic || ''" :alt="item.objectName" />
            </div>
            <div class="card-info">
              <div class="card-name">{{ item.objectName }}</div>
              <div class="card-grade" :style="{ color: getGradeColor(item.grade) }">
                {{ getGradeName(item.grade) }}
              </div>
              <div class="card-size">{{ item.length }}×{{ item.width }} 格</div>
              <div v-if="item.avgPrice" class="card-price">≈ {{ item.avgPrice }} 元</div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gold-digger {
  padding: 32px;
  max-width: 1200px;
  margin: 0 auto;
}

.gd-header {
  margin-bottom: 32px;
}

.gd-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-color);
  margin: 0 0 8px;
}

.gd-desc {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
}

.gd-controls {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 32px;
  padding: 20px 24px;
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
}

.times-control {
  display: flex;
  align-items: center;
  gap: 12px;
}

.control-label {
  font-size: 14px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.draw-btn {
  min-width: 120px;
}

.gd-empty,
.gd-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 0;
  color: var(--text-secondary);
  gap: 24px;
}

.empty-icon {
  font-size: 48px;
}

/* 雷达搜索动画 */
.search-animation {
  position: relative;
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.radar-ring {
  position: absolute;
  border-radius: 50%;
  border: 2px solid var(--primary-color);
  opacity: 0;
  animation: radar-pulse 2s ease-out infinite;
}

.radar-ring { width: 80px; height: 80px; }
.radar-ring.ring-2 { width: 80px; height: 80px; animation-delay: 0.6s; }
.radar-ring.ring-3 { width: 80px; height: 80px; animation-delay: 1.2s; }

@keyframes radar-pulse {
  0% { transform: scale(0.3); opacity: 0.8; }
  100% { transform: scale(2); opacity: 0; }
}

.radar-dot {
  font-size: 28px;
  position: relative;
  z-index: 1;
  animation: radar-spin 3s linear infinite;
}

@keyframes radar-spin {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}

.search-text {
  font-size: 16px;
  color: var(--primary-color);
  font-family: 'Courier New', monospace;
  letter-spacing: 2px;
}

.dot-1, .dot-2, .dot-3 {
  animation: dot-blink 1.2s infinite;
}
.dot-2 { animation-delay: 0.2s; }
.dot-3 { animation-delay: 0.4s; }

@keyframes dot-blink {
  0%, 80%, 100% { opacity: 0; }
  40% { opacity: 1; }
}

.results-summary {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 16px;
}

.highlight {
  color: var(--primary-color);
  font-weight: 600;
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 16px;
}

.result-card {
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
  position: relative;
}

.result-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.card-grade-bar {
  height: 4px;
  background-color: var(--grade-color);
}

.card-image {
  width: 100%;
  aspect-ratio: 1;
  background-color: rgba(255, 255, 255, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.card-info {
  padding: 10px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.card-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-color);
  line-height: 1.4;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.card-grade {
  font-size: 12px;
  font-weight: 500;
}

.card-size {
  font-size: 12px;
  color: var(--text-tertiary);
}

.card-price {
  font-size: 12px;
  color: var(--primary-color);
  font-weight: 500;
}

/* 占位卡片 */
.card-pending {
  background-color: var(--card-bg);
  border: 1px dashed var(--border-color);
  min-height: 200px;
}

.card-pending-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  gap: 12px;
}

.pending-rings {
  position: relative;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pending-ring {
  position: absolute;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 2px solid var(--primary-color);
  opacity: 0;
  animation: radar-pulse 1.8s ease-out infinite;
}

.pending-ring.ring-2 {
  animation-delay: 0.9s;
}

.pending-label {
  font-size: 12px;
  color: var(--primary-color);
  font-family: 'Courier New', monospace;
  letter-spacing: 1px;
  animation: dot-blink 1.2s infinite;
}

.waiting-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--text-tertiary);
  font-weight: 700;
}

.waiting-label {
  font-size: 12px;
  color: var(--text-tertiary);
  font-family: 'Courier New', monospace;
  letter-spacing: 1px;
}
</style>
