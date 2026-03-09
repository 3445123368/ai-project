<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getItems, getItemPrice } from '../api'

const itemsData = ref<any>(null)
const itemsLoading = ref(false)
const searchKeyword = ref('')
const selectedType = ref('')
const selectedSubType = ref('')
const selectedThirdType = ref('')
const errorMessage = ref('')
const availableSubTypes = ref<Array<{ label: string; value: string }>>([])
const availableThirdTypes = ref<Array<{ label: string; value: string }>>([])
const allTypeItems = ref<any>(null) // 缓存当前类型的所有物品

// 详情弹窗相关
const showDetailDialog = ref(false)
const selectedItem = ref<any>(null)
const itemPriceData = ref<any>(null)
const priceLoading = ref(false)

// 分类配置
const typeOptions = [
  { label: '枪械', value: 'gun' },
  { label: '装备', value: 'protect' },
  { label: '道具', value: 'props' },
  { label: '弹药', value: 'ammo' }
]

// 根据选中的类型获取子分类选项
const subTypeOptions = computed(() => {
  return availableSubTypes.value
})

// 根据选中的子分类获取三级分类选项
const thirdTypeOptions = computed(() => {
  return availableThirdTypes.value
})

// 监听类型变化，清空子分类选择并加载该类型的所有物品以获取子分类
watch(selectedType, async (newType) => {
  selectedSubType.value = ''
  selectedThirdType.value = ''
  availableSubTypes.value = []
  availableThirdTypes.value = []
  allTypeItems.value = null
  itemsData.value = null

  if (!newType) return

  try {
    itemsLoading.value = true
    const res = await getItems({ type: newType })
    allTypeItems.value = res

    if (res.data && res.data.length > 0) {
      const subTypesSet = new Set<string>()
      res.data.forEach((item: any) => {
        if (item.secondClassCN) subTypesSet.add(item.secondClassCN)
      })
      availableSubTypes.value = Array.from(subTypesSet).map(subType => ({
        label: subType,
        value: subType
      }))
      itemsData.value = res
    }
  } catch (error) {
    console.error('获取子分类失败:', error)
  } finally {
    itemsLoading.value = false
  }
})

// 监听子分类变化，提取三级分类并过滤显示
watch(selectedSubType, (newSubType) => {
  selectedThirdType.value = ''
  availableThirdTypes.value = []

  if (allTypeItems.value && allTypeItems.value.data) {
    if (newSubType) {
      // 过滤出该子分类的物品
      const filteredItems = allTypeItems.value.data.filter((item: any) => item.secondClassCN === newSubType)

      // 提取唯一的三级分类选项
      const thirdTypesSet = new Set<string>()
      filteredItems.forEach((item: any) => {
        // 特殊处理：如果是"收集品"，从 propsDetail.type 获取三级分类
        if (newSubType === '收集品' && item.propsDetail && item.propsDetail.type) {
          thirdTypesSet.add(item.propsDetail.type)
        } else if (item.thirdClassCN) {
          // 其他情况使用 thirdClassCN
          thirdTypesSet.add(item.thirdClassCN)
        }
      })
      availableThirdTypes.value = Array.from(thirdTypesSet).map(thirdType => ({
        label: thirdType,
        value: thirdType
      }))

      // 显示该子分类的所有物品
      itemsData.value = {
        ...allTypeItems.value,
        data: filteredItems
      }
    } else {
      // 显示该类型的所有物品
      itemsData.value = allTypeItems.value
    }
  }
})

// 监听三级分类变化，过滤显示
watch(selectedThirdType, (newThirdType) => {
  if (allTypeItems.value && allTypeItems.value.data && selectedSubType.value) {
    const filteredBySecond = allTypeItems.value.data.filter((item: any) => item.secondClassCN === selectedSubType.value)

    if (newThirdType) {
      // 过滤显示选中三级分类的物品
      let filteredData
      if (selectedSubType.value === '收集品') {
        // 特殊处理：收集品使用 propsDetail.type 过滤
        filteredData = filteredBySecond.filter((item: any) => item.propsDetail && item.propsDetail.type === newThirdType)
      } else {
        // 其他情况使用 thirdClassCN 过滤
        filteredData = filteredBySecond.filter((item: any) => item.thirdClassCN === newThirdType)
      }

      itemsData.value = {
        ...allTypeItems.value,
        data: filteredData
      }
    } else {
      // 显示该子分类的所有物品
      itemsData.value = {
        ...allTypeItems.value,
        data: filteredBySecond
      }
    }
  }
})

// 获取物品数据
const fetchItems = async (type?: string) => {
  try {
    itemsLoading.value = true
    errorMessage.value = ''
    const params: any = {}
    if (type){
      params.type = type
      const res = await getItems(params)
      allTypeItems.value = res
      itemsData.value = res
    } 
  } catch (error: any) {
    console.error('获取物品数据失败:', error)
    errorMessage.value = error.response?.data?.message || '获取物品数据失败，请稍后重试'
    ElMessage.error(errorMessage.value)
  } finally {
    itemsLoading.value = false
  }
}

// 通过 objectName 过滤，不区分大小写
const filterByKeyword = (keyword: string) => {
  itemsData.value = {
    ...allTypeItems.value,
    data: allTypeItems.value.data.filter((item: any) =>
      (item.objectName || item.name || '').toLowerCase().includes(keyword)
    )
  }
}

// 搜索物品
const searchItems = async () => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  if (!keyword && !selectedType.value) return
  if (!allTypeItems.value?.data) {
    await fetchItems(selectedType.value || undefined)
  }
  if (keyword) {
    filterByKeyword(keyword)
  } else {
    itemsData.value = allTypeItems.value
  }
}

// 根据品质等级获取背景颜色
const getGradeColor = (grade: number) => {
  const gradeColors: Record<number, string> = {
    1: 'rgba(255, 255, 255, 0.1)', // 白色
    2: 'rgba(76, 175, 80, 0.15)',  // 绿色
    3: 'rgba(33, 150, 243, 0.15)', // 蓝色
    4: 'rgba(156, 39, 176, 0.15)', // 紫色
    5: 'rgba(255, 193, 7, 0.15)',  // 金色
    6: 'rgba(244, 67, 54, 0.15)'   // 红色
  }
  return gradeColors[grade] || 'rgba(255, 255, 255, 0.1)'
}

// 根据品质等级获取边框颜色
const getGradeBorderColor = (grade: number) => {
  const gradeBorderColors: Record<number, string> = {
    1: 'rgba(255, 255, 255, 0.3)', // 白色
    2: 'rgba(76, 175, 80, 0.5)',   // 绿色
    3: 'rgba(33, 150, 243, 0.5)',  // 蓝色
    4: 'rgba(156, 39, 176, 0.5)',  // 紫色
    5: 'rgba(255, 193, 7, 0.5)',   // 金色
    6: 'rgba(244, 67, 54, 0.5)'    // 红色
  }
  return gradeBorderColors[grade] || 'rgba(255, 255, 255, 0.3)'
}

// 打开物品详情
const openItemDetail = async (item: any) => {
  selectedItem.value = item
  showDetailDialog.value = true
  itemPriceData.value = null

  // 获取物品价格信息
  try {
    priceLoading.value = true
    const res = await getItemPrice({ ids: item.objectID.toString() })
    if (res.data && res.data[item.objectID]) {
      itemPriceData.value = res.data[item.objectID]
    }
  } catch (error) {
    console.error('获取物品价格失败:', error)
  } finally {
    priceLoading.value = false
  }
}

// 关闭详情弹窗
const closeDetailDialog = () => {
  showDetailDialog.value = false
  selectedItem.value = null
  itemPriceData.value = null
}

// 格式化大小
const formatSize = (item: any) => {
  if (item.length && item.width) {
    return `${item.length}×${item.width}`
  }
  return '未知'
}

// 渲染电池格子
const renderBatteryBlocks = (color: string, value: number) => {
  const blocks = []
  for (let i = 0; i < value; i++) {
    blocks.push({ color })
  }
  return blocks
}

// 获取电池格子颜色
const getBatteryColor = (color: string) => {
  const colorMap: Record<string, string> = {
    '绿色': '#4caf50',
    '蓝色': '#2196f3',
    '红色': '#f44336',
    '黄色': '#ffc107',
    '紫色': '#9c27b0'
  }
  console.log('获取电池颜色:', color, colorMap[color])
  return colorMap[color] || '#999'
}

// 解析防护部位
const parseProtectArea = (protectArea?: string) => {
  if (!protectArea) return []
  // 格式如 "红1" 或 "绿2"
  const match = protectArea.match(/^(红|绿|蓝|黄|紫)(\d+)$/)
  if (match) {
    const color = match[1] + '色'
    const count = parseInt(match[2])
    return renderBatteryBlocks(color, count)
  }
  return []
}

// 组件挂载时不自动请求
onMounted(() => {})
</script>

<template>
  <div class="items-view">
    <!-- 物品图鉴 -->
    <section class="module-card">
      <div class="module-header">
        <h2 class="module-title">物品图鉴</h2><!-- 搜索和筛选 -->
        <div class="items-filter">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索物品名称..."
            clearable
            @keyup.enter="searchItems"
            class="search-input"
          >
            <template #prefix>
              <span>🔍</span>
            </template>
          </el-input>

          <el-select v-model="selectedType" placeholder="选择类型" clearable @change="fetchItems" class="filter-select">
            <el-option label="全部类型" value="" />
            <el-option
              v-for="type in typeOptions"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>

          <el-select
            v-model="selectedSubType"
            placeholder="选择子类型"
            clearable
            class="filter-select"
            :disabled="!selectedType"
          >
            <el-option label="全部子类型" value="" />
            <el-option
              v-for="subType in subTypeOptions"
              :key="subType.value"
              :label="subType.label"
              :value="subType.value"
            />
          </el-select>

          <el-select
            v-model="selectedThirdType"
            placeholder="选择三级分类"
            clearable
            class="filter-select"
            :disabled="!selectedSubType || availableThirdTypes.length === 0"
          >
            <el-option label="全部三级分类" value="" />
            <el-option
              v-for="thirdType in thirdTypeOptions"
              :key="thirdType.value"
              :label="thirdType.label"
              :value="thirdType.value"
            />
          </el-select>

          <el-button type="primary" @click="searchItems" class="search-button">
            搜索
          </el-button>
        </div>
      </div>
      <div class="module-content" style="display: block;">
        

        <!-- 加载状态 -->
        <div v-if="itemsLoading" class="loading-container">
          <el-icon class="is-loading" :size="32">
            <span>⏳</span>
          </el-icon>
          <p>加载中...</p>
        </div>

        <!-- 物品网格 -->
        <div v-else-if="itemsData && itemsData.data && itemsData.data.length > 0" class="items-grid">
          <div
            v-for="item in itemsData.data"
            :key="item.objectID"
            class="item-card"
            :style="{
              backgroundColor: getGradeColor(item.grade),
              borderColor: getGradeBorderColor(item.grade)
            }"
            @click="openItemDetail(item)"
          >
            <div class="item-image">
              <img :src="item.pic || item.icon || ''" :alt="item.objectName || item.name" />
            </div>
            <div class="item-details">
              <div class="item-name">{{ item.objectName || item.name }}</div>
              <div class="item-price">
                <span class="price-value">{{ item.price || item.avgPrice || '暂无' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 无数据 -->
        <div v-else class="placeholder">
          <p>搜索或者选择分类，查看物品数据</p>
        </div>
      </div>
    </section>

    <!-- 物品详情弹窗 -->
    <el-dialog
      v-model="showDetailDialog"
      :title="selectedItem?.objectName || selectedItem?.name"
      width="800px"
      @close="closeDetailDialog"
    >
      <div v-if="selectedItem" class="detail-container">
        <!-- 左侧：基本信息 -->
        <div class="detail-left">
          <div class="detail-image">
            <img :src="selectedItem.pic || selectedItem.icon || ''" :alt="selectedItem.objectName || selectedItem.name" />
          </div>
          <div class="detail-info">
            <div class="info-item">
              <span class="info-label">名称：</span>
              <span class="info-value">{{ selectedItem.objectName || selectedItem.name }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">战备价：</span>
              <span class="info-value">{{ selectedItem.avgPrice || '暂无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">最新成交价：</span>
              <span v-if="priceLoading" class="info-value">加载中...</span>
              <span v-else-if="itemPriceData" class="info-value">{{ itemPriceData.avgPrice || '暂无' }}</span>
              <span v-else class="info-value">暂无</span>
            </div>
            <div class="info-item">
              <span class="info-label">重量：</span>
              <span class="info-value">{{ selectedItem.weight || '未知' }} kg</span>
            </div>
            <div class="info-item">
              <span class="info-label">大小：</span>
              <span class="info-value">{{ formatSize(selectedItem) }}</span>
            </div>
          </div>
        </div>

        <!-- 右侧：详细属性 -->
        <div class="detail-right">
          <h3 class="detail-section-title">详细属性</h3>
          <div class="detail-attributes">
            <!-- 枪械属性 -->
            <div v-if="selectedItem.gunDetail" class="gun-attributes">
              <div class="attribute-row">
                <span class="attr-label">基础伤害</span>
                <div class="attr-bar">
                  <div class="attr-bar-fill" :style="{ width: `${(selectedItem.gunDetail.meatHarm / 100) * 100}%` }"></div>
                  <span class="attr-value">{{ selectedItem.gunDetail.meatHarm }}</span>
                </div>
              </div>
              <div class="attribute-row">
                <span class="attr-label">优势射程</span>
                <div class="attr-bar">
                  <div class="attr-bar-fill" :style="{ width: `${(selectedItem.gunDetail.shootDistance / 150) * 100}%` }"></div>
                  <span class="attr-value">{{ selectedItem.gunDetail.shootDistance }}</span>
                </div>
              </div>
              <div class="attribute-row">
                <span class="attr-label">后坐力控制</span>
                <div class="attr-bar">
                  <div class="attr-bar-fill" :style="{ width: `${(selectedItem.gunDetail.recoil/ 100) * 100}%` }"></div>
                  <span class="attr-value">{{ selectedItem.gunDetail.recoil }}</span>
                </div>
              </div>
              <div class="attribute-row">
                <span class="attr-label">操控速度</span>
                <div class="attr-bar">
                  <div class="attr-bar-fill" :style="{ width: `${(selectedItem.gunDetail.control/ 100) * 100}%` }"></div>
                  <span class="attr-value">{{ selectedItem.gunDetail.control }}</span>
                </div>
              </div>
              <div class="attribute-row">
                <span class="attr-label">据枪稳定性</span>
                <div class="attr-bar">
                  <div class="attr-bar-fill" :style="{ width: `${(selectedItem.gunDetail.stable / 100) * 100}%` }"></div>
                  <span class="attr-value">{{ selectedItem.gunDetail.stable }}</span>
                </div>
              </div>
              <div class="attribute-row">
                <span class="attr-label">腰射</span>
                <div class="attr-bar">
                  <div class="attr-bar-fill" :style="{ width: `${(selectedItem.gunDetail.hipShot / 100) * 100}%` }"></div>
                  <span class="attr-value">{{ selectedItem.gunDetail.hipShot }}</span>
                </div>
              </div>

              <!-- 额外属性信息 -->
              <div class="gun-extra-info">
                <div class="extra-info-grid">
                  <div class="extra-info-item">
                    <span class="extra-label">护甲伤害：</span>
                    <span class="extra-value">{{ selectedItem.gunDetail.armorHarm || '未知' }}</span>
                  </div>
                  <div class="extra-info-item">
                    <span class="extra-label">射速：</span>
                    <span class="extra-value">{{ selectedItem.gunDetail.fireSpeed || '未知' }}</span>
                  </div>
                  <div class="extra-info-item">
                    <span class="extra-label">容量：</span>
                    <span class="extra-value">{{ selectedItem.gunDetail.capacity || '未知' }}</span>
                  </div>
                  <div class="extra-info-item">
                    <span class="extra-label">开火模式：</span>
                    <span class="extra-value">{{ selectedItem.gunDetail.fireMode || '未知' }}</span>
                  </div>
                  <div class="extra-info-item">
                    <span class="extra-label">枪口初速：</span>
                    <span class="extra-value">{{ selectedItem.gunDetail.muzzleVelocity || '未知' }}</span>
                  </div>
                  <div class="extra-info-item">
                    <span class="extra-label">枪声传播距离：</span>
                    <span class="extra-value">{{ selectedItem.gunDetail.soundDistance || '未知' }}</span>
                  </div>
                </div>
              </div>

              <!-- 枪械介绍 -->
              <div v-if="selectedItem.desc" class="gun-description">
                <p class="desc-content">{{ selectedItem.desc }}</p>
              </div>
            </div>

            <!-- 弹药属性 -->
            <div v-else-if="selectedItem.ammoDetail" class="ammo-attributes">
              <div class="ammo-info-grid">
                <div class="ammo-info-item">
                  <span class="ammo-label">穿透等级：</span>
                  <span class="ammo-value">{{ selectedItem.ammoDetail.penetrationLevel || '未知' }}</span>
                </div>
                <div class="ammo-info-item">
                  <span class="ammo-label">基础伤害比例：</span>
                  <span class="ammo-value">{{ selectedItem.ammoDetail.harmRatio || '未知' }}%</span>
                </div>
                <div class="ammo-info-item">
                  <span class="ammo-label">护甲伤害衰减水平：</span>
                  <span class="ammo-value">{{ selectedItem.ammoDetail.armorHarmLevel || '未知' }}</span>
                </div>
              </div>

              <!-- 描述 -->
              <div v-if="selectedItem.desc" class="ammo-description">
                <p class="desc-content">{{ selectedItem.desc }}</p>
              </div>
            </div>

            <!-- 头盔属性 -->
            <div v-else-if="selectedItem.secondClassCN == '头盔'" class="armor-attributes">
              <div class="armor-info-grid">
                <div class="armor-info-item">
                  <span class="armor-label">耐久：</span>
                  <span class="armor-value">{{ selectedItem.protectDetail.durability || '未知' }}</span>
                </div>
                <div class="armor-info-item">
                  <span class="armor-label">防护等级：</span>
                  <span class="armor-value">{{ selectedItem.protectDetail.protectLevel || '未知' }}</span>
                </div>
              </div>

              <!-- 防具效果 -->
              <div class="armor-section">
                <h4 class="armor-section-title">防具效果</h4>
                <div class="armor-effect-item">
                  <span class="effect-label">瞄准速度：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail.aimSpeed?.batteryColor, selectedItem.protectDetail.aimSpeed?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor:  block.color}"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail.aimSpeed?.percent }}%</span>
                  </div>
                </div>
                <div class="armor-effect-item">
                  <span class="effect-label">移动速度：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail.moveSpeed?.batteryColor, selectedItem.protectDetail.moveSpeed?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor: block.color}"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail.moveSpeed?.percent || 0}}%</span>
                  </div>
                </div>
              </div>

              <!-- 耳机效果 -->
              <div class="armor-section">
                <h4 class="armor-section-title">耳机效果</h4>
                <div class="armor-effect-item">
                  <span class="effect-label">音效增强：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail.soundEffect?.batteryColor, selectedItem.protectDetail.soundEffect?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor: block.color }"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail.soundEffect?.percent }}%</span>
                  </div>
                </div>
              </div>

              <!-- 面罩效果 -->
              <div class="armor-section">
                <div class="mask-info">
                    <h4 class="armor-section-title">面罩效果：</h4>
                    <span class="armor-value">{{ selectedItem.protectDetail.repairEfficiency || '未知' }}</span>
                </div>
                <div class="mask-info">
                    <h4 class="armor-section-title">面罩效果：</h4>
                    <span class="armor-value">{{ selectedItem.desc || '未知' }}</span>
                </div>
                
              </div>

              <!-- 其他属性 -->
              <div class="armor-info-grid">
                <div class="armor-info-item">
                  <span class="armor-label">局内维修效率：</span>
                  <span class="armor-value">{{ selectedItem.protectDetail.durableLoss || '未知' }}</span>
                </div>
                <div class="armor-info-item">
                  <span class="armor-label">耐久损耗：</span>
                  <span class="armor-value">{{ selectedItem.protectDetail.durableLoss || '未知' }}</span>
                </div>
              </div>

              <!-- 异常保护 -->
              <div v-if="selectedItem.protectDetail.desc" class="armor-description">
                <h4 class="armor-section-title">异常保护</h4>
                <p class="desc-content">{{ selectedItem.protectDetail.desc }}</p>
              </div>
            </div>

            <!-- 护甲属性 -->
            <div v-else-if="selectedItem.secondClassCN == '护甲'" class="armor-attributes">
              <div class="armor-info-grid">
                <div class="armor-info-item">
                  <span class="armor-label">耐久：</span>
                  <span class="armor-value">{{ selectedItem.protectDetail.durability || '未知' }}</span>
                </div>
                <div class="armor-info-item">
                  <span class="armor-label">防护等级：</span>
                  <span class="armor-value">{{ selectedItem.protectDetail.protectLevel || '未知' }}</span>
                </div>
              </div>

              <!-- 防具效果 -->
              <div class="armor-section">
                <h4 class="armor-section-title">防具效果</h4>
                <div class="armor-effect-item">
                  <span class="effect-label">瞄准速度：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail.aimSpeed?.batteryColor, selectedItem.protectDetail.aimSpeed?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor: block.color }"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail.aimSpeed?.percent }}%</span>
                  </div>
                </div>
                <div class="armor-effect-item">
                  <span class="effect-label">移动速度：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail.moveSpeed?.batteryColor, selectedItem.protectDetail.moveSpeed?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor: block.color }"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail.moveSpeed?.percent }}%</span>
                  </div>
                </div>
              </div>

              <!-- 防护部位 -->
              <div class="armor-section">
                <div class="mask-info">
                    <h4 class="armor-section-title">防护部位：</h4>
                    <span class="armor-value">{{ selectedItem.protectDetail.protectArea || '未知' }}</span>
                </div>
              </div>

              <!-- 其他属性 -->
              <div class="armor-info-grid">
                <div class="armor-info-item">
                  <span class="armor-label">局内维修效率：</span>
                  <span class="armor-value">{{ selectedItem.protectDetail.repairEfficiency || '未知' }}</span>
                </div>
                <div class="armor-info-item">
                  <span class="armor-label">耐久损耗：</span>
                  <span class="armor-value">{{ selectedItem.protectDetail.durableLoss || '未知' }}</span>
                </div>
              </div>

              <!-- 描述 -->
              <div v-if="selectedItem.desc" class="armor-description">
                <p class="desc-content">{{ selectedItem.desc }}</p>
              </div>
            </div>

            <!-- 背包属性 -->
            <div v-else-if="selectedItem.secondClassCN == '背包'" class="bag-attributes">
              <!-- 携带空间 -->
              <div class="bag-section">
                <h4 class="bag-section-title">携带空间</h4>
                <div class="bag-space-info">
                  <span class="bag-space-value">{{ selectedItem.protectDetail?.capacity || '未知' }}</span>
                </div>
              </div>

              <!-- 效果 -->
              <div class="bag-section">
                <h4 class="bag-section-title">效果</h4>
                <div class="bag-effect-item">
                  <span class="effect-label">瞄准速度：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail?.aimSpeed?.batteryColor, selectedItem.protectDetail?.aimSpeed?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor: block.color }"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail?.aimSpeed?.percent || 0}}%</span>
                  </div>
                </div>
                <div class="bag-effect-item">
                  <span class="effect-label">移动速度：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail?.moveSpeed?.batteryColor, selectedItem.protectDetail?.moveSpeed?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor: block.color }"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail?.moveSpeed?.percent || 0 }}%</span>
                  </div>
                </div>
              </div>

              <!-- 描述 -->
              <div v-if="selectedItem.desc" class="bag-description">
                <h4 class="bag-section-title">描述</h4>
                <p class="desc-content">{{ selectedItem.desc }}</p>
              </div>
            </div>

            <!-- 胸挂属性 -->
            <div v-else-if="selectedItem.secondClassCN == '胸挂'" class="bag-attributes">
              <!-- 携带空间 -->
              <div class="bag-section">
                <h4 class="bag-section-title">携带空间</h4>
                <div class="bag-space-info">
                  <span class="bag-space-value">{{ selectedItem.protectDetail?.capacity || '未知' }}</span>
                </div>
              </div>

              <!-- 效果 -->
              <div class="bag-section">
                <h4 class="bag-section-title">效果</h4>
                <div class="bag-effect-item">
                  <span class="effect-label">瞄准速度：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail?.aimSpeed?.batteryColor, selectedItem.protectDetail?.aimSpeed?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor: block.color }"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail?.aimSpeed?.percent || 0}}%</span>
                  </div>
                </div>
                <div class="bag-effect-item">
                  <span class="effect-label">移动速度：</span>
                  <div class="battery-blocks">
                    <div
                      v-for="(block, index) in renderBatteryBlocks(selectedItem.protectDetail?.moveSpeed?.batteryColor, selectedItem.protectDetail?.moveSpeed?.batteryValue)"
                      :key="index"
                      class="battery-block"
                      :style="{ backgroundColor: block.color }"
                    ></div>
                    <span style="margin-left: 30px;">{{ selectedItem.protectDetail?.moveSpeed?.percent || 0 }}%</span>
                  </div>
                </div>
              </div>

              <!-- 描述 -->
              <div v-if="selectedItem.desc" class="bag-description">
                <h4 class="bag-section-title">描述</h4>
                <p class="desc-content">{{ selectedItem.desc }}</p>
              </div>
            </div>

            <!-- 道具属性 -->
            <div v-else-if="selectedItem.propsDetail" class="props-attributes">
              <!-- 收集品 -->
              <div v-if="selectedItem.thirdClassCN === '收集品'" class="props-section">
                <div v-if="selectedItem.desc" class="props-description">
                  <p class="desc-content">{{ selectedItem.desc }}</p>
                </div>
              </div>

              <!-- 维修道具 -->
              <div v-else-if="selectedItem.thirdClassCN === '维修套件'" class="props-section">
                <div class="props-info-grid">
                  <div class="props-info-item">
                    <span class="props-label">维修点数：</span>
                    <span class="props-value">{{ selectedItem.propsDetail.repairPoints || '未知' }}</span>
                  </div>
                  <div class="props-info-item">
                    <span class="props-label">启用时间：</span>
                    <span class="props-value">{{ selectedItem.propsDetail.activeTime || '未知' }}</span>
                  </div>
                  <div class="props-info-item">
                    <span class="props-label">维修部位：</span>
                    <span class="props-value">{{ selectedItem.propsDetail.repairArea || '未知' }}</span>
                  </div>
                  <div class="props-info-item">
                    <span class="props-label">维修效率：</span>
                    <span class="props-value">{{ selectedItem.propsDetail.repairEfficiency || '未知' }}</span>
                  </div>
                </div>
                <div v-if="selectedItem.desc" class="props-description">
                  <p class="desc-content">{{ selectedItem.desc }}</p>
                </div>
              </div>

              <!-- 药品 -->
              <div v-else-if="selectedItem.thirdClassCN === '药品'" class="props-section">
                <div v-if="selectedItem.desc" class="props-description">
                  <p class="desc-content">{{ selectedItem.desc }}</p>
                </div>
              </div>

              <!-- 针剂 -->
              <div v-else-if="selectedItem.thirdClassCN === '针剂'" class="props-section">
                <div v-if="selectedItem.desc" class="props-description">
                  <p class="desc-content">{{ selectedItem.desc }}</p>
                </div>
              </div>

              <!-- 钥匙 -->
              <div v-else-if="selectedItem.secondClassCN === '钥匙'" class="props-section">
                <div class="props-info-grid">
                  <div class="props-info-item">
                    <span class="props-label">耐久：</span>
                    <span class="props-value">{{ selectedItem.propsDetail.durability || '未知' }}</span>
                  </div>
                  <div class="props-info-item">
                    <span class="props-label">使用地点：</span>
                    <span class="props-value">{{ selectedItem.propsDetail.usePlace || '未知' }}</span>
                  </div>
                </div>
                <div v-if="selectedItem.desc" class="props-description">
                  <p class="desc-content">{{ selectedItem.desc }}</p>
                </div>
              </div>

              <!-- 其他道具 -->
              <div v-else class="props-section">
                <div v-if="selectedItem.desc" class="props-description">
                  <p class="desc-content">{{ selectedItem.desc }}</p>
                </div>
              </div>
            </div>

            <!-- 非枪械物品 -->
            <p v-else class="placeholder-text">该物品暂无详细属性</p>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>


.module-card {
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 24px;
  transition: all 0.3s;
}

.module-card:hover {
  box-shadow: var(--shadow-hover);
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
  font-weight: 600;
  margin: 0;
  color: var(--text-color);
}

.module-content {
  min-height: 130px;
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
  height: 200px;
  gap: 16px;
  color: var(--text-secondary);
}

/* 物品图鉴样式 */
.items-filter {
  display: flex;
  gap: 12px;
  margin: 12px;
  width: 80%;
  align-items: center;
}

.search-input {
  flex: 1;
  min-width: 150px;
}

.filter-select {
  flex: 1;
  min-width: 150px;
}

.search-button {
  flex-shrink: 0;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
  width: 100%;
  max-height: 600px;
  overflow-y: auto;
}

.item-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px;
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  transition: all 0.3s;
  cursor: pointer;
}

.item-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-hover);
  border-color: var(--primary-color);
}

.item-image {
  width: 100%;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--hover-bg);
  border-radius: 6px;
  margin-bottom: 8px;
  overflow: hidden;
}

.item-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.item-details {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: center;
}

.item-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-color);
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  white-space: normal;
  word-break: break-word;
  min-height: 36px;
}

.item-price {
  margin-top: 2px;
  padding-top: 4px;
  border-top: 1px solid var(--border-color);
}

.price-value {
  font-weight: 600;
  color: var(--primary-color);
  font-family: 'Courier New', monospace;
  font-size: 18px;
}

/* 物品详情弹窗样式 */
.detail-container {
  display: flex;
  gap: 24px;
  min-height: 400px;
}

.detail-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-image {
  width: 100%;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--hover-bg);
  border-radius: 8px;
  overflow: hidden;
}

.detail-image img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.detail-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-item {
  display: flex;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid var(--border-color);
}

.info-label {
  font-size: 14px;
  color: var(--text-secondary);
  min-width: 100px;
  font-weight: 500;
}

.info-value {
  font-size: 14px;
  color: var(--text-color);
  font-weight: 600;
}

.detail-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
  margin: 0;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--primary-color);
}

.detail-attributes {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.placeholder-text {
  color: var(--text-secondary);
  font-size: 14px;
  text-align: center;
  margin: auto;
}

/* 枪械属性样式 */
.gun-attributes {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.attribute-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.attr-label {
  font-size: 14px;
  color: var(--text-color);
  font-weight: 500;
  min-width: 90px;
  text-align: left;
}

.attr-bar {
  flex: 1;
  height: 24px;
  background-color: var(--hover-bg);
  border-radius: 12px;
  position: relative;
  overflow: hidden;
  border: 1px solid var(--border-color);
}

.attr-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary-color), rgba(64, 158, 255, 0.6));
  border-radius: 12px;
  transition: width 0.3s ease;
}

.attr-value {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  font-weight: 600;
  color: var(--text-color);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

/* 枪械额外信息样式 */
.gun-extra-info {
  padding-top: 5px;
  border-top: 1px solid var(--border-color);
}

.extra-info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.extra-info-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background-color: var(--hover-bg);
  border-radius: 6px;
  border: 1px solid var(--border-color);
}

.extra-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  min-width: 50px;
}

.extra-value {
  font-size: 13px;
  color: var(--text-color);
  font-weight: 600;
}

/* 枪械介绍样式 */
.gun-description {
  padding: 8px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.desc-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin: 0 0 12px 0;
}

.desc-content {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
}

/* 护甲/头盔属性样式 */
.armor-attributes {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.armor-info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.armor-info-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background-color: var(--hover-bg);
  border-radius: 6px;
  border: 1px solid var(--border-color);
}

.armor-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  min-width: 100px;
}

.armor-value {
  font-size: 13px;
  color: var(--text-color);
  font-weight: 600;
}

.armor-section {
  padding: 12px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.mask-info {
  display: flex;
}

.armor-section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin: 0 0 12px 0;
}

.armor-effect-item {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.armor-effect-item:last-child {
  margin-bottom: 0;
}

.effect-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  min-width: 80px;
}

.battery-blocks {
  display: flex;
  gap: 4px;
  align-items: center;
}


.battery-block {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.2);
}

.armor-description {
  padding: 12px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.mask-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 背包/胸挂属性样式 */
.bag-attributes {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.bag-section {
  padding: 12px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.bag-section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin: 0 0 12px 0;
}

.bag-space-info {
  text-align: center;
  padding: 12px;
}

.bag-space-value {
  font-size: 24px;
  font-weight: 600;
  color: var(--primary-color);
  font-family: 'Courier New', monospace;
}

.bag-effect-item {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.bag-effect-item:last-child {
  margin-bottom: 0;
}

.bag-description {
  padding: 12px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

/* 弹药属性样式 */
.ammo-attributes {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.ammo-info-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.ammo-info-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background-color: var(--hover-bg);
  border-radius: 6px;
  border: 1px solid var(--border-color);
}

.ammo-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  min-width: 140px;
}

.ammo-value {
  font-size: 14px;
  color: var(--text-color);
  font-weight: 600;
}

.ammo-description {
  padding: 12px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

/* 道具属性样式 */
.props-attributes {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.props-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.props-info-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.props-info-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background-color: var(--hover-bg);
  border-radius: 6px;
  border: 1px solid var(--border-color);
}

.props-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  min-width: 100px;
}

.props-value {
  font-size: 14px;
  color: var(--text-color);
  font-weight: 600;
}

.props-description {
  padding: 12px;
  background-color: var(--hover-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .items-view {
    padding: 16px;
  }

  .items-filter {
    flex-direction: column;
  }

  .search-input,
  .filter-select {
    width: 100%;
  }
}
</style>
