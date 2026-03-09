<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const emit = defineEmits(['close', 'success'])

const qrCodeImage = ref('')
const loading = ref(false)
const loginStatus = ref('等待扫码')
const qrToken = ref('')
const qrSig = ref('')
const loginSig = ref('')
const cookie = ref<any>(null)
let pollTimer: any = null

// 获取二维码
const getQRCode = async () => {
  loading.value = true
  try {
    const result = await authStore.qqLogin()
    if (result.success && result.data) {
      qrCodeImage.value = `data:image/png;base64,${result.data.image}`
      qrToken.value = result.data.token
      qrSig.value = result.data.qrSig
      loginSig.value = result.data.loginSig
      cookie.value = result.data.cookie

      // 开始轮询检查登录状态
      startPolling()
    } else {
      ElMessage.error(result.error || '获取二维码失败')
    }
  } catch (error: any) {
    ElMessage.error(error.message || '获取二维码失败')
  } finally {
    loading.value = false
  }
}

// 开始轮询检查登录状态
const startPolling = () => {
  pollTimer = setInterval(async () => {
    const result = await authStore.checkLoginStatus({
      qrToken: qrToken.value,
      qrSig: qrSig.value,
      loginSig: loginSig.value,
      cookie: cookie.value
    })

    if (result.success) {
      loginStatus.value = '登录成功'
      ElMessage.success('登录成功！')
      stopPolling()
      emit('success')
      emit('close')
    } else if (result.message && result.message !== '二维码未扫描') {
      loginStatus.value = result.message
    }
  }, 10000) // 每10秒检查一次
}

// 停止轮询
const stopPolling = () => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

// 刷新二维码
const refreshQRCode = () => {
  stopPolling()
  qrCodeImage.value = ''
  loginStatus.value = '等待扫码'
  getQRCode()
}

onMounted(() => {
  getQRCode()
})

onUnmounted(() => {
  stopPolling()
})
</script>

<template>
  <div class="login-modal">
    <div class="login-content">
      <div class="login-header">
        <h2>QQ登录</h2>
        <button class="close-btn" @click="emit('close')">×</button>
      </div>

      <div class="login-body">
        <div v-if="loading" class="loading-container">
          <el-icon class="is-loading">
            <span>⏳</span>
          </el-icon>
          <p>加载中...</p>
        </div>

        <div v-else class="qr-container">
          <div class="qr-code">
            <img v-if="qrCodeImage" :src="qrCodeImage" alt="QQ登录二维码" />
          </div>

          <div class="status-text">
            <p>{{ loginStatus }}</p>
          </div>

          <div class="tips">
            <p>请使用手机QQ扫描二维码登录</p>
            <p class="tip-secondary">二维码有效期30秒</p>
          </div>

          <el-button @click="refreshQRCode" type="primary" plain>
            刷新二维码
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.login-content {
  background-color: var(--card-bg);
  border-radius: 16px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.login-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--border-color);
}

.login-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-color);
}

.close-btn {
  background: none;
  border: none;
  font-size: 32px;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.2s;
}

.close-btn:hover {
  background-color: var(--hover-bg);
  color: var(--text-color);
}

.login-body {
  padding: 32px 24px;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 40px 0;
}

.loading-container .el-icon {
  font-size: 48px;
}

.qr-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.qr-code {
  width: 200px;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fff;
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.qr-code img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.status-text {
  text-align: center;
}

.status-text p {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: var(--primary-color);
}

.tips {
  text-align: center;
}

.tips p {
  margin: 4px 0;
  font-size: 14px;
  color: var(--text-secondary);
}

.tip-secondary {
  font-size: 12px;
  color: var(--text-tertiary);
}
</style>