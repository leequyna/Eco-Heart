// Gemini Chatbot Integration
// Sử dụng Gemini 2.5 Flash Lite (Free tier: 15 req/min, 1000 req/day)

class GeminiChatbot {
    constructor(apiKey, model = null) {
        this.apiKey = apiKey;
        this.model = model || (typeof GEMINI_CONFIG !== 'undefined' ? GEMINI_CONFIG.MODEL : 'gemini-pro');
        this.apiUrl = `https://generativelanguage.googleapis.com/v1/models/${this.model}:generateContent?key=${apiKey}`;
        this.apiUrlFallback = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${apiKey}`;
        this.chatHistory = [];
        this.isOpen = false;
        this.isMinimized = false;
        this.useFallback = false;
        
        this.init();
    }

    init() {
        this.createChatWidget();
        this.attachEventListeners();
    }

    createChatWidget() {
        const chatButton = document.createElement('div');
        chatButton.id = 'chatbot-toggle';
        chatButton.innerHTML = '💬';
        chatButton.className = 'chatbot-toggle-btn';
        document.body.appendChild(chatButton);
        const chatWindow = document.createElement('div');
        chatWindow.id = 'chatbot-window';
        chatWindow.className = 'chatbot-window';
        chatWindow.innerHTML = `
            <div class="chatbot-header">
                <div class="chatbot-title">
                    <span class="chatbot-icon">🤖</span>
                    <span>Eco-Heart Assistant</span>
                </div>
                <div class="chatbot-controls">
                    <button class="chatbot-btn-minimize" id="chatbot-minimize" title="Thu nhỏ">−</button>
                    <button class="chatbot-btn-close" id="chatbot-close" title="Đóng">×</button>
                </div>
            </div>
            <div class="chatbot-resize-handle" id="chatbot-resize"></div>
            <div class="chatbot-body" id="chatbot-messages">
                <div class="chatbot-welcome">
                    <p>Xin chào! Tôi là trợ lý AI của Eco-Heart. Tôi có thể giúp bạn:</p>
                    <ul>
                        <li>💚 Tìm hiểu về bảo vệ môi trường</li>
                        <li>📰 Trả lời câu hỏi về blog</li>
                        <li>📁 Giới thiệu các dự án</li>
                        <li>🌍 Tư vấn về biến đổi khí hậu</li>
                    </ul>
                    <p>Hãy hỏi tôi bất cứ điều gì!</p>
                </div>
            </div>
            <div class="chatbot-footer">
                <div class="chatbot-input-container">
                    <input type="text" id="chatbot-input" placeholder="Nhập câu hỏi của bạn..." />
                    <button id="chatbot-send" class="chatbot-send-btn">Gửi</button>
                </div>
                <div class="chatbot-status" id="chatbot-status"></div>
            </div>
        `;
        document.body.appendChild(chatWindow);
    }

    attachEventListeners() {
        const toggleBtn = document.getElementById('chatbot-toggle');
        const closeBtn = document.getElementById('chatbot-close');
        const minimizeBtn = document.getElementById('chatbot-minimize');
        const sendBtn = document.getElementById('chatbot-send');
        const input = document.getElementById('chatbot-input');
        const resizeHandle = document.getElementById('chatbot-resize');
        toggleBtn.addEventListener('click', () => {
            this.toggleChat();
        });
        closeBtn.addEventListener('click', () => {
            this.closeChat();
        });

        minimizeBtn.addEventListener('click', () => {
            this.minimizeChat();
        });

        sendBtn.addEventListener('click', () => {
            this.sendMessage();
        });
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        this.setupResize(resizeHandle);
    }

    toggleChat() {
        const chatWindow = document.getElementById('chatbot-window');
        if (this.isOpen) {
            this.closeChat();
        } else {
            this.openChat();
        }
    }

    openChat() {
        const chatWindow = document.getElementById('chatbot-window');
        chatWindow.classList.add('chatbot-open');
        this.isOpen = true;
        this.isMinimized = false;
        document.getElementById('chatbot-input').focus();
    }

    closeChat() {
        const chatWindow = document.getElementById('chatbot-window');
        chatWindow.classList.remove('chatbot-open');
        this.isOpen = false;
    }

    minimizeChat() {
        const chatWindow = document.getElementById('chatbot-window');
        if (this.isMinimized) {
            chatWindow.classList.remove('chatbot-minimized');
            this.isMinimized = false;
        } else {
            chatWindow.classList.add('chatbot-minimized');
            this.isMinimized = true;
        }
    }

    setupResize(resizeHandle) {
        let isResizing = false;
        let startX, startY, startWidth, startHeight;

        resizeHandle.addEventListener('mousedown', (e) => {
            isResizing = true;
            const chatWindow = document.getElementById('chatbot-window');
            startX = e.clientX;
            startY = e.clientY;
            startWidth = parseInt(window.getComputedStyle(chatWindow).width, 10);
            startHeight = parseInt(window.getComputedStyle(chatWindow).height, 10);
            
            document.addEventListener('mousemove', handleResize);
            document.addEventListener('mouseup', stopResize);
            e.preventDefault();
        });

        const handleResize = (e) => {
            if (!isResizing) return;
            
            const chatWindow = document.getElementById('chatbot-window');
            const width = startWidth + (e.clientX - startX);
            const height = startHeight + (e.clientY - startY);
            const minWidth = 300;
            const minHeight = 400;
            const maxWidth = window.innerWidth * 0.9;
            const maxHeight = window.innerHeight * 0.9;
            
            chatWindow.style.width = Math.min(Math.max(width, minWidth), maxWidth) + 'px';
            chatWindow.style.height = Math.min(Math.max(height, minHeight), maxHeight) + 'px';
        };

        const stopResize = () => {
            isResizing = false;
            document.removeEventListener('mousemove', handleResize);
            document.removeEventListener('mouseup', stopResize);
        };
    }

    async sendMessage(messageText = null) {
        const input = document.getElementById('chatbot-input');
        const message = messageText || input.value.trim();
        
        if (!message) return;
        if (!messageText) {
            this.addMessage(message, 'user');
            input.value = '';
        }
         this.setStatus('Đang suy nghĩ...');
        this.setLoading(true);

        try {
            const apiUrlToUse = this.useFallback ? this.apiUrlFallback : this.apiUrl;
            const response = await fetch(apiUrlToUse, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: this.buildPrompt(message)
                        }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 1024,
                    }
                })
            });

            console.log('API Response Status:', response.status);
            console.log('API URL:', apiUrlToUse.replace(this.apiKey, 'API_KEY_HIDDEN'));
            if (response.status === 404 && !this.useFallback) {
                console.log('Trying fallback API URL...');
                this.useFallback = true;
                return this.sendMessage(message); 
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error('API Error Details:', errorData);
                
                if (response.status === 400 && errorData.error?.message?.includes('model')) {
                    throw new Error(`Model '${this.model}' không hợp lệ. Vui lòng kiểm tra lại model name trong gemini-config.js`);
                }
                
                throw new Error(`API Error ${response.status}: ${errorData.error?.message || response.statusText}`);
            }

            const data = await response.json();
            console.log('API Response Data:', data);
            
            if (data.candidates && data.candidates[0] && data.candidates[0].content) {
                const botMessage = data.candidates[0].content.parts[0].text;
                this.addMessage(botMessage, 'bot');
                this.setStatus('');
            } else if (data.error) {
                throw new Error(data.error.message || 'Lỗi từ API');
            } else {
                console.error('Unexpected response format:', data);
                throw new Error('Không nhận được phản hồi từ API. Kiểm tra console để xem chi tiết.');
            }
        } catch (error) {
            console.error('Error Details:', error);
            let errorMessage = 'Xin lỗi, đã có lỗi xảy ra. ';
            
            if (error.message.includes('API Error 400')) {
                errorMessage += 'Lỗi: API key không hợp lệ hoặc request format sai. Vui lòng kiểm tra API key và model name.';
            } else if (error.message.includes('API Error 403')) {
                errorMessage += 'Lỗi: API key không có quyền truy cập hoặc đã hết hạn. Vui lòng kiểm tra lại API key.';
            } else if (error.message.includes('API Error 429')) {
                errorMessage += 'Lỗi: Đã vượt quá hạn mức sử dụng. Vui lòng thử lại sau.';
            } else if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                errorMessage += 'Lỗi kết nối mạng. Vui lòng kiểm tra kết nối internet.';
            } else {
                errorMessage += error.message || 'Vui lòng thử lại sau.';
            }
            
            this.addMessage(errorMessage, 'bot');
            this.setStatus('Lỗi kết nối');
        } finally {
            this.setLoading(false);
        }
    }

    buildPrompt(userMessage) {
        return `Bạn là trợ lý AI thân thiện của Eco-Heart, một trang web cung cấp kiến thức về bảo vệ môi trường và sưu tầm các dự án. 
Nhiệm vụ của bạn là:
- Trả lời các câu hỏi về môi trường, biến đổi khí hậu, và bảo vệ thiên nhiên
- Giới thiệu về các dự án và blog trên trang web Eco-Heart 
- Đưa ra lời khuyên thực tế về cách sống xanh và bền vững
- Trả lời bằng tiếng Việt một cách tự nhiên và thân thiện
- Hãy luôn làm và hướng tới phương châm "Nâng cao nhận thức, thực hiện hành động"

Câu hỏi của người dùng: ${userMessage}

Hãy trả lời một cách ngắn gọn, hữu ích và thân thiện.`;
    }

    addMessage(text, sender) {
        const messagesContainer = document.getElementById('chatbot-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `chatbot-message chatbot-message-${sender}`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'chatbot-message-content';
        messageContent.textContent = text;
        
        messageDiv.appendChild(messageContent);
        messagesContainer.appendChild(messageDiv);
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    setStatus(status) {
        const statusEl = document.getElementById('chatbot-status');
        statusEl.textContent = status;
    }

    setLoading(loading) {
        const sendBtn = document.getElementById('chatbot-send');
        const input = document.getElementById('chatbot-input');
        
        if (loading) {
            sendBtn.disabled = true;
            sendBtn.textContent = '...';
            input.disabled = true;
        } else {
            sendBtn.disabled = false;
            sendBtn.textContent = 'Gửi';
            input.disabled = false;
            input.focus();
        }
    }
}

// Khởi tạo chatbot khi trang tải xong
document.addEventListener('DOMContentLoaded', () => {
    let apiKey = '';
    
    if (typeof GEMINI_CONFIG !== 'undefined' && GEMINI_CONFIG.API_KEY && GEMINI_CONFIG.API_KEY !== 'YOUR_API_KEY_HERE') {
        apiKey = GEMINI_CONFIG.API_KEY;
    } else {

        if (typeof GEMINI_CONFIG !== 'undefined' && GEMINI_CONFIG.SHOW_PROMPT_IF_MISSING) {
            apiKey = prompt('Vui lòng nhập Gemini API Key của bạn:\n(Lấy tại: https://aistudio.google.com/app/prompts/new_chat)') || '';
        }
    }
    
    if (apiKey && apiKey.trim() !== '') {
        const model = (typeof GEMINI_CONFIG !== 'undefined' && GEMINI_CONFIG.MODEL) ? GEMINI_CONFIG.MODEL : null;
        window.geminiChatbot = new GeminiChatbot(apiKey.trim(), model);
    } else {
        console.warn('Chatbot không được khởi tạo vì thiếu API key. Vui lòng cấu hình trong gemini-config.js');
        // Hiển thị thông báo trên UI
        const chatButton = document.createElement('div');
        chatButton.id = 'chatbot-toggle';
        chatButton.innerHTML = '💬';
        chatButton.className = 'chatbot-toggle-btn';
        chatButton.title = 'Cần cấu hình API key để sử dụng chatbot';
        chatButton.style.opacity = '0.5';
        chatButton.style.cursor = 'not-allowed';
        document.body.appendChild(chatButton);
    }
});

