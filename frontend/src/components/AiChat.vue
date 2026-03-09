<template>
  <div class="ai-chat-wrapper">
    <!-- 悬浮按钮 -->
    <div class="ai-fab" @click="toggleChat" :class="{ active: isOpen }">
      <span v-if="!isOpen">🤖</span>
      <span v-else>✕</span>
    </div>

    <!-- 聊天窗口 -->
    <transition name="chat-slide">
      <div v-if="isOpen" class="ai-chat-panel">
        <div class="chat-header">
          <span>AI 助手</span>
          <span class="chat-subtitle">三角洲行动 · 联网搜索</span>
        </div>

        <div class="chat-messages" ref="messagesRef">
          <div v-if="messages.length === 0" class="chat-empty">
            <p>你好！我是三角洲行动 AI 助手</p>
            <p>可以问我武器装备、战术技巧、最新版本信息等</p>
          </div>
          <div
            v-for="(msg, index) in messages"
            :key="index"
            class="chat-message"
            :class="msg.role"
          >
            <div class="message-bubble">
              <span class="message-text" v-html="formatMessage(msg.content)"></span>
            </div>
          </div>
          <div v-if="loading" class="chat-message assistant">
            <div class="message-bubble loading">
              <span class="dot"></span>
              <span class="dot"></span>
              <span class="dot"></span>
            </div>
          </div>
        </div>

        <div class="chat-input-area">
          <el-input
            v-model="inputText"
            type="textarea"
            :rows="2"
            placeholder="输入问题，支持联网搜索最新信息..."
            resize="none"
            @keydown.enter.exact.prevent="sendMessage"
          />
          <el-button
            type="primary"
            :loading="loading"
            :disabled="!inputText.trim()"
            @click="sendMessage"
          >发送</el-button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'
import axios from 'axios'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const isOpen = ref(false)
const inputText = ref('')
const loading = ref(false)
const messages = ref<Message[]>([])
const messagesRef = ref<HTMLElement>()

function toggleChat() {
  isOpen.value = !isOpen.value
}

function formatMessage(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
}

async function scrollToBottom() {
  await nextTick()
  if (messagesRef.value) {
    messagesRef.value.scrollTop = messagesRef.value.scrollHeight
  }
}

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || loading.value) return

  messages.value.push({ role: 'user', content: text })
  inputText.value = ''
  loading.value = true
  await scrollToBottom()

  try {
    const history = messages.value.slice(0, -1).map(m => ({ role: m.role, content: m.content }))
    const res = await axios.post('/ai/chat', { message: text, history })
    if (res.data.code === 0) {
      messages.value.push({ role: 'assistant', content: res.data.data.content })
    } else {
      messages.value.push({ role: 'assistant', content: '请求失败：' + res.data.msg })
    }
  } catch {
    messages.value.push({ role: 'assistant', content: '网络错误，请稍后重试' })
  } finally {
    loading.value = false
    await scrollToBottom()
  }
}
</script>

<style scoped>
.ai-chat-wrapper {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 9999;
}

.ai-fab {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: #0a0e1a;
  border: 2px solid #00ff88;
  color: #00ff88;
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 0 16px rgba(0, 255, 136, 0.4), 0 4px 12px rgba(0, 0, 0, 0.5);
  transition: transform 0.2s, box-shadow 0.2s;
  user-select: none;
}
.ai-fab:hover {
  transform: scale(1.08);
  box-shadow: 0 0 24px rgba(0, 255, 136, 0.6), 0 4px 16px rgba(0, 0, 0, 0.5);
}
.ai-fab.active {
  background: #111827;
  border-color: #ff6b35;
  color: #ff6b35;
  box-shadow: 0 0 16px rgba(255, 107, 53, 0.4);
}

.ai-chat-panel {
  position: absolute;
  bottom: 64px;
  right: 0;
  width: 360px;
  height: 500px;
  background: #0a0e1a;
  border: 1px solid #1e2d3d;
  border-top: 2px solid #00ff88;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 0 30px rgba(0, 255, 136, 0.08);
}

.chat-header {
  padding: 12px 16px;
  background: #0d1220;
  border-bottom: 1px solid #1e2d3d;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: #00ff88;
  font-family: 'Courier New', monospace;
  letter-spacing: 1px;
  text-shadow: 0 0 8px rgba(0, 255, 136, 0.5);
}
.chat-subtitle {
  font-size: 11px;
  color: #64748b;
  font-weight: 400;
  letter-spacing: 0;
  font-family: sans-serif;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #0a0e1a;
}
.chat-messages::-webkit-scrollbar { width: 3px; }
.chat-messages::-webkit-scrollbar-thumb { background: #1e2d3d; border-radius: 2px; }

.chat-empty {
  text-align: center;
  color: #64748b;
  font-size: 13px;
  margin-top: 40px;
  line-height: 2;
  font-family: 'Courier New', monospace;
}

.chat-message { display: flex; }
.chat-message.user { justify-content: flex-end; }
.chat-message.assistant { justify-content: flex-start; }

.message-bubble {
  max-width: 80%;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.6;
  word-break: break-word;
}
.user .message-bubble {
  background: rgba(0, 255, 136, 0.15);
  color: #e2e8f0;
  border: 1px solid rgba(0, 255, 136, 0.3);
  border-bottom-right-radius: 3px;
}
.assistant .message-bubble {
  background: #111827;
  color: #94a3b8;
  border: 1px solid #1e2d3d;
  border-bottom-left-radius: 3px;
}

.message-bubble.loading {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 12px 16px;
}
.dot {
  width: 6px;
  height: 6px;
  background: #00ff88;
  border-radius: 50%;
  animation: bounce 1.2s infinite;
  box-shadow: 0 0 6px rgba(0, 255, 136, 0.6);
}
.dot:nth-child(2) { animation-delay: 0.2s; }
.dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-6px); }
}

.chat-input-area {
  padding: 10px;
  border-top: 1px solid #1e2d3d;
  display: flex;
  gap: 8px;
  align-items: flex-end;
  background: #0d1220;
}
.chat-input-area :deep(.el-textarea__inner) {
  background: #0a0e1a;
  border-color: #1e2d3d;
  color: #e2e8f0;
  font-size: 13px;
}
.chat-input-area :deep(.el-textarea__inner):focus {
  border-color: #00ff88;
  box-shadow: 0 0 0 1px rgba(0, 255, 136, 0.2);
}
.chat-input-area :deep(.el-button--primary) {
  background: transparent;
  border-color: #00ff88;
  color: #00ff88;
}
.chat-input-area :deep(.el-button--primary:hover) {
  background: rgba(0, 255, 136, 0.1);
  box-shadow: 0 0 10px rgba(0, 255, 136, 0.3);
}

.chat-slide-enter-active,
.chat-slide-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}
.chat-slide-enter-from,
.chat-slide-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.97);
}
</style>
