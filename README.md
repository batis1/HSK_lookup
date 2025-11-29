# HSK Instant Lookup Chrome Extension

一个美观、快速、透明的Chrome扩展，用于显示选中中文文本的HSK级别和拼音。

## 功能特点

- ⚡ **极速响应** - 优化的查找算法和本地缓存，毫秒级响应
- 🎨 **美观设计** - 透明背景、毛玻璃效果、现代化UI
- 📚 **完整信息** - 显示HSK级别、拼音、英文释义、词性和例句
- 🔄 **智能匹配** - 支持最长4个字符的词汇匹配
- 💾 **本地缓存** - 数据本地存储，无需重复请求

## 安装方法

1. 打开Chrome浏览器，访问 `chrome://extensions/`
2. 开启右上角的"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择 `chinese_ocr_extension` 文件夹
5. 扩展安装完成！

## 使用方法

1. 在任何网页上选中包含中文的文本
2. 自动弹出美观的提示框，显示：
   - 汉字
   - HSK级别（带颜色标识）
   - 拼音
   - 英文释义
   - 词性（如有）
   - 例句（如有）

## 技术特性

- 使用Shadow DOM隔离样式，不影响页面
- 毛玻璃效果（backdrop-filter）实现透明背景
- 防抖处理优化性能
- 智能定位，自动调整位置避免超出屏幕
- 支持HSK 2.0和3.0版本

## API

使用API: `https://whsk-backend-git-main-batis1s-projects.vercel.app/hsk-words?combined=true`

## 颜色方案

- HSK 1级: 红色 (#FF8A8A)
- HSK 2级: 绿色 (#4CAF50)
- HSK 3级: 蓝色 (#3F51B5)
- HSK 4级: 橙色 (#FF9800)
- HSK 5级: 紫色 (#9C27B0)
- HSK 6级: 青色 (#00BCD4)
- HSK 7级: 灰色 (#607D8B) - 仅3.0版本

