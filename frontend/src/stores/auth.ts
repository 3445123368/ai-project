import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getQQLoginQR, checkQQLoginStatus, getAccessToken } from '../api/auth'

export const useAuthStore = defineStore('auth', () => {
  const isLoggedIn = ref(false)
  const openid = ref('')
  const accessToken = ref('')
  const acctype = ref('qc') // qc=QQ区, wx=微信区
  const userInfo = ref<any>(null)

  // 初始化：从localStorage读取登录信息
  const init = () => {
    const savedOpenid = localStorage.getItem('openid')
    const savedAccessToken = localStorage.getItem('access_token')
    const savedAcctype = localStorage.getItem('acctype')

    if (savedOpenid && savedAccessToken) {
      openid.value = savedOpenid
      accessToken.value = savedAccessToken
      acctype.value = savedAcctype || 'qc'
      isLoggedIn.value = true
    }
  }

  // 保存登录信息
  const saveAuth = (data: { openid: string; access_token: string; acctype?: string }) => {
    openid.value = data.openid
    accessToken.value = data.access_token
    acctype.value = data.acctype || 'qc'
    isLoggedIn.value = true

    localStorage.setItem('openid', data.openid)
    localStorage.setItem('access_token', data.access_token)
    localStorage.setItem('acctype', data.acctype || 'qc')
  }

  // 清除登录信息
  const logout = () => {
    openid.value = ''
    accessToken.value = ''
    isLoggedIn.value = false
    userInfo.value = null

    localStorage.removeItem('openid')
    localStorage.removeItem('access_token')
    localStorage.removeItem('acctype')
  }

  // QQ登录流程
  const qqLogin = async () => {
    try {
      // 1. 获取二维码
      const qrData = await getQQLoginQR()
      if (qrData.code !== 0) {
        throw new Error(qrData.msg || '获取二维码失败')
      }

      return {
        success: true,
        data: qrData.data
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || '登录失败'
      }
    }
  }

  // 检查登录状态
  const checkLoginStatus = async (params: {
    qrToken: string
    qrSig: string
    loginSig: string
    cookie: any
  }) => {
    try {
      const result = await checkQQLoginStatus(
        {
          qrToken: params.qrToken,
          qrSig: params.qrSig,
          loginSig: params.loginSig
        },
        params.cookie
      )
      console.log('登录状态检查结果:', result)

      // 检查响应码（支持数字和字符串）
      if (result.code !== 0 && result.code !== '0') {
        return {
          success: false,
          message: result.msg
        }
      }

      // 登录成功，检查是否有cookie数据
      if (!result.data || !result.data.cookie || Object.keys(result.data.cookie).length === 0) {
        console.log('cookie数据为空，继续等待扫码')
        return {
          success: false,
          message: result.msg || '二维码未扫描'
        }
      }

      const cookieStr = JSON.stringify(result.data.cookie)
      console.log('准备获取AccessToken，cookie:', cookieStr)

      const tokenResult = await getAccessToken({ cookie: cookieStr })
      console.log('AccessToken结果:', tokenResult)

      if (tokenResult.code === '0' || tokenResult.code === 0) {
        // 保存认证信息
        saveAuth({
          openid: tokenResult.data.openid,
          access_token: tokenResult.data.access_token,
          acctype: 'qc'
        })

        return {
          success: true,
          message: '登录成功'
        }
      } else {
        return {
          success: false,
          message: tokenResult.msg || '获取AccessToken失败'
        }
      }
    } catch (error: any) {
      console.error('登录状态检查错误:', error)
      return {
        success: false,
        message: error.message || '检查登录状态失败'
      }
    }
  }

  return {
    isLoggedIn,
    openid,
    accessToken,
    acctype,
    userInfo,
    init,
    saveAuth,
    logout,
    qqLogin,
    checkLoginStatus
  }
})