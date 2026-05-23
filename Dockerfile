FROM  node:20-bookworm-slim

WORKDIR /app

# 安裝 express
RUN npm init -y && npm install express

# 放入編譯好的 Piper 二進位檔、自訓 ONNX 模型與伺服器程式碼
COPY ./piper /app/piper
COPY ./models /app/models
COPY server.js /app/server.js

EXPOSE 8000

CMD ["node", "server.js"]