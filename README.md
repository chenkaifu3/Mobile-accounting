# 智能记账本 v1.0

> 基于Web的移动端记账工具，通过OCR识别消费记录，支持支付宝、微信、银行卡等多平台截图自动识别。

**版本**: 1.0.0
**发布日期**: 2026-01-07

## 功能特性

- 📸 **智能识别**: 支持拍照或上传截图，自动识别消费金额、商户、日期等信息
- 🔍 **多平台支持**: 识别支付宝、微信支付、银行卡等多种支付平台
- 🏷️ **智能分类**: 基于关键词自动分类（餐饮、交通、购物、娱乐等）
- 💾 **本地存储**: 所有数据存储在设备本地IndexedDB，隐私安全
- 📱 **PWA支持**: 可添加到主屏幕，离线使用
- 🍎 **iOS快捷指令**: 一键截图识别记账
- ✏️ **手动编辑**: 支持手动修改识别结果
- 📊 **数据统计**: 按类别、时间统计支出

## 技术栈

- **前端框架**: React 19 + TypeScript
- **UI库**: Ant Design Mobile
- **路由**: React Router v6
- **本地存储**: IndexedDB (Dexie.js)
- **OCR引擎**: Tesseract.js
- **构建工具**: Vite
- **PWA**: Web Manifest + Service Worker

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 `http://localhost:5173`

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 项目结构

```
mobile-accounting/
├── src/
│   ├── components/          # 组件
│   │   ├── ImageUploader/   # 图片上传组件
│   │   ├── TransactionCard/ # 交易卡片
│   │   └── TransactionEditor/# 交易编辑器
│   ├── services/            # 服务层
│   │   ├── db.service.ts    # 数据库服务
│   │   ├── ocr.service.ts   # OCR识别服务
│   │   ├── parser.service.ts# 文本解析服务
│   │   └── classifier.service.ts # 智能分类服务
│   ├── pages/               # 页面
│   │   ├── Home/            # 首页（记录列表）
│   │   ├── Capture/         # 拍照/上传页面
│   │   └── Detail/          # 详情编辑页面
│   ├── types/               # TypeScript类型定义
│   └── App.tsx              # 应用入口
├── public/
│   └── manifest.json        # PWA配置
└── iOS-SHORTCUT-GUIDE.md   # iOS快捷指令配置指南
```

## 使用指南

### 1. 基本使用

1. 打开应用
2. 点击右下角"+"按钮
3. 拍照或选择支付记录截图
4. 等待自动识别
5. 确认并编辑信息
6. 保存

### 2. iOS快捷指令配置

详见 [iOS快捷指令配置指南](./iOS-SHORTCUT-GUIDE.md)

**快速步骤**:
1. 将应用添加到主屏幕
2. 创建快捷指令：截图 → 共享到应用
3. 使用：在支付成功页面运行快捷指令

### 3. 支持的支付平台

- ✅ 支付宝
- ✅ 微信支付
- ✅ 银行卡/银联
- ✅ 其他（需手动编辑）

### 4. 消费类别

- 🍔 餐饮
- 🚗 交通
- 🛒 购物
- 🎮 娱乐
- 🏠 生活
- 💊 医疗
- 📚 教育
- 📝 其他

## 识别准确率优化

Tesseract.js对中文识别准确率约60-70%，可通过以下方式优化:

1. **截图质量**: 使用高清截图，确保文字清晰
2. **完整截图**: 尽量包含完整的支付记录信息
3. **手动修正**: 识别后可手动编辑
4. **升级OCR**: 可替换为云端OCR API（百度、腾讯、阿里云）

### 升级到云端OCR

修改 `src/services/ocr.service.ts`:

```typescript
// 使用百度OCR API示例
async recognizeImage(imageFile: File): Promise<OCRResult> {
  const formData = new FormData();
  formData.append('image', imageFile);

  const response = await fetch('https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic', {
    method: 'POST',
    body: formData,
    headers: {
      'Authorization': `Bearer ${ACCESS_TOKEN}`
    }
  });

  const data = await response.json();
  return {
    text: data.words_result.map(w => w.words).join('\n'),
    confidence: 90
  };
}
```

## 数据导出/导入

### 导出数据

```javascript
import { dbService } from './services/db.service';

const jsonData = await dbService.exportToJSON();
// 下载或备份jsonData
```

### 导入数据

```javascript
const count = await dbService.importFromJSON(jsonData);
console.log(`导入了 ${count} 条记录`);
```

## 隐私与安全

- ✅ 所有数据存储在本地IndexedDB
- ✅ 不上传任何数据到服务器
- ✅ 可随时删除所有数据
- ✅ OCR识别在本地完成（如使用Tesseract.js）

## 浏览器兼容性

- ✅ Chrome/Edge 90+
- ✅ Safari 14+ (iOS/iPadOS)
- ✅ Firefox 88+
- ⚠️  建议使用Safari（iOS）以获得最佳PWA体验

## 已知限制

1. Tesseract.js中文识别率有限，建议升级到云端OCR
2. 首次加载OCR模型较慢（约5-10MB）
3. IndexedDB存储限制（通常50MB+）
4. iOS需要添加到主屏幕才能完全支持PWA功能

## 未来计划

- [ ] 支持发票识别
- [ ] 预算管理与提醒
- [ ] 数据可视化图表（月度/年度报告）
- [ ] 多账户管理
- [ ] 云端同步（可选）
- [ ] 导出为Excel/PDF

## 贡献

欢迎提交Issue和Pull Request！

## 许可证

MIT License

---

Made with ❤️
