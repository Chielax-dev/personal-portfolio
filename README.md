# 刘子声的个人主页

在线地址：https://chielax-dev.github.io/personal-portfolio/

纯静态页面，没有构建步骤。推送到 `main` 后由 GitHub Actions 自动部署到 GitHub Pages。

## 文件

| 文件 | 内容 |
| --- | --- |
| `index.html` | 全部文字内容（中英文都在这里） |
| `style.css` | 版式与配色，含深色模式、手机适配、打印样式 |
| `script.js` | 中英/深浅切换、首屏划线动效、复制邮箱、从 GitHub 补充新仓库 |
| `assets/projects/` | 项目截图 |
| `assets/logos/` | 学校校徽与公司标志 |
| `assets/fonts/` | 裁剪过的网页字体（思源宋体、霞鹜文楷） |
| `tools/subset_fonts.py` | 重新裁剪字体的脚本 |

## 怎么改内容

每段文字都成对写了两份，用 `lang` 区分，页面只显示当前语言：

```html
<p lang="zh-CN">中文内容</p>
<p lang="en">English content</p>
```

两种语言下都要显示的英文（比如英文论文标题），加上 `class="both"`。

右侧红色的批注是 `<aside class="note">`，放在对应条目里即可，手机上会自动移到正文下方。

## 改了样式或脚本之后

`index.html` 里引用 `style.css?v=3`、`script.js?v=3`。改动这两个文件后把数字加一，访客的浏览器就不会继续用旧缓存。

## 新增了汉字之后

字体文件只包含页面上现有的字，新加的字会先用系统宋体/楷体显示。想让字形统一，按 `tools/subset_fonts.py` 开头的说明重新生成一次字体即可。

## 新项目

GitHub 上新建的公开仓库会自动出现在“其他公开仓库”里。想单独介绍某个项目，在 `index.html` 的项目部分照着现有条目加一段，并把仓库名加进 `script.js` 里的 `FEATURED` 列表，避免重复显示。
