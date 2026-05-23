# 極簡 Piper TTS API

專為自訂台語音素設計的輕量化 Docker API。
直接對接官方 C++ 引擎，繞過第三方 G2P 污染。

## 目錄結構

確保檔案放在正確位置：

```text
PIPER-API/
├── models/
│   ├── Epoch=3499-step=2535980.onnx
│   └── Epoch=3499-step=2535980.onnx.json
├── piper/           # 解壓縮後的官方 C++ 二進位檔
│   ├── piper        # 執行檔
│   └── ...          # 其他 .so 動態庫
├── Dockerfile
└── server.js
```

## 建置與啟動

```bash
# 建置 Docker 映像檔
docker build -t piper-api .

# 背景啟動容器並綁定 5000 Port
docker run -d -p 5000:8000 --name piper-server piper-api
```

## API 使用方式

相容 OpenAI `/v1/audio/speech` JSON 格式。

**Endpoint:** `POST http://localhost:8000/v1/audio/speech`

**Request Body (JSON):**
```json
{
  "model": "Epoch=3499-step=2535980",
  "input": "此處填入前處理好的台語音素或ID"
}
```

**cURL 測試範例:**
```bash
curl -X POST http://localhost:8000/v1/audio/speech \
-H "Content-Type: application/json" \
-d '{"model": "Epoch=3499-step=2535980", "input": "你的台語音素"}' \
--output test.wav
```
執行後會下載 `test.wav`，打開播放確認。