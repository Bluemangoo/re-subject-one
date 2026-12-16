# 刷题小工具

容易注意到，项目名称开头是 `re-`。同时如果你有更好的注意力，就会发现作者名下还有一个不带 `re-` 的**开源了 prompt** 的纯
vibe coding 项目。

很显然作者用不下去那个东西了。因此作者决定纯手工重制一个。

~~ai 写的真丑啊，用起来也不顺手。~~

所有数据都存储在本地，因此本项目受到浏览器 localStorage 的体积限制，通常是 5MB。如果**合理使用**下碰到体积限制问题了就提
issue，作者去换 [IndexedDB](https://developer.mozilla.org/zh-CN/docs/Web/API/IndexedDB_API)。

## 使用方法

回归正题。部署在了 [https://re-subject-one.bluemangoo.net](https://re-subject-one.bluemangoo.net)， 你可以直接访问。

**请在电脑访问，未做触屏优化。**

在管理题库的窗口，提供了示例题库 json 文件和此文件的格式描述 .d.ts 文件。一个大脑或者算法足够健康的智慧体都可以从里面提取出必要的信息来生成完整的题库并使用完整的功能。

不管你有什么 txt、docx、pdf、pptx、xlsx、不知道哪来的截图，甚至导出的不明格式的聊天记录，只要你的 ai 愿意高抬贵眼识别一下，都可以生成有效的题库
json 文件。

然后导入。管理题库的窗口里面点击每个题库的 panel 可以切换启用和禁用。

