import axios from 'axios'

const request = axios.create({
  baseURL: '/api',
  timeout: 10000
})

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    // 添加游戏数据接口所需的认证参数
    const openid = localStorage.getItem('openid')
    const accessToken = localStorage.getItem('access_token')
    const acctype = localStorage.getItem('acctype') || 'qc' // 默认QQ区

    // 如果有openid和access_token，添加到query参数
    if (openid && accessToken) {
      config.params = {
        ...config.params,
        openid,
        access_token: accessToken
      }
      // 添加acctype到header
      config.headers['acctype'] = acctype
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

export default request
