import axios from 'axios'

// API响应类型
interface ApiResponse<T = any> {
  code: number | string
  msg: string
  data: T
}

// 创建一个不带认证拦截器的axios实例,用于登录接口
const authRequest = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 响应拦截器
authRequest.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('登录请求错误:', error)
    return Promise.reject(error)
  }
)

// 获取QQ登录二维码
export const getQQLoginQR = (): Promise<ApiResponse> => {
  return authRequest.get('/qq/sig')
}

// 检查QQ登录状态
export const checkQQLoginStatus = (
  params: {
    qrToken: string
    qrSig: string
    loginSig: string
  },
  cookie: any
): Promise<ApiResponse> => {
  // 将 cookie 作为 query 参数传递
  return authRequest.post('/qq/status', null, {
    params: {
      ...params,
      cookie: JSON.stringify(cookie)
    }
  })
}

// 获取AccessToken
export const getAccessToken = (params: { cookie?: string; qq?: string }): Promise<ApiResponse> => {
  return authRequest.get('/qq/access', { params })
}

// 更新AccessToken
export const updateAccessToken = (params: {
  cookie?: string
  openid: string
  access_token: string
}): Promise<ApiResponse> => {
  return authRequest.get('/qq/update', { params })
}