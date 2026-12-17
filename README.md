<div align="center">
  <h1>
    <img src="assets/icon.svg" width="32" height="32" 
         />
    Steam Wishlist Enhancer
  </h1>
</div>

<div align="center">

<a href="https://github.com/beerleexc"><img src="https://img.shields.io/badge/Author-beerleexc-blue.svg"></a>
<a href="https://github.com/beerleexc/Steam-Wishlist-Enhancer/releases"><img src="https://img.shields.io/github/v/release/beerleexc/Steam-Wishlist-Enhancer?color=green"></a>
<a href="https://github.com/beerleexc/Steam-Wishlist-Enhancer/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-orange.svg"></a>
<a href="https://github.com/beerleexc/Steam-Wishlist-Enhancer/blob/main/README.md"><img src="https://img.shields.io/badge/Windows-MacOS-navy.svg"></a>
<a href="https://github.com/beerleexc/Steam-Wishlist-Enhancer/blob/main/README.md"><img src="https://img.shields.io/badge/Android-IOS-deeppink.svg"></a>

**简体中文 | [English](./README.EN.md)**
</div>

> [!NOTE]
> 本脚本仅作用于 **[Steam 愿望单](https://store.steampowered.com/wishlist)**，脚本不会上传你的Steam账号、Cookie给第三方；所有请求均为获取公开价格、愿望单列表；账号已拥有游戏列表仅在本地浏览器读取，不会外传。脚本运行所需数据将储存在本地。

<a id="目录导航"></a>
# 📑 [目录导航](#目录导航)
> 点击 **目录标题** 可以快速定位到相关正文<br>
> 点击正文的 **蓝色标题** 可以快速回到目录
> * [核心功能](#核心功能)
>     * [史低查询](#史低查询)
>     * [汇总与统计](#汇总与统计)
>     * [季节特卖倒计时](#季节特卖倒计时)
> * [效果展示](#效果展示)
>     * [功能概览](#功能概览)
>     * [国家切换](#国家切换)
>     * [返回顶部按钮](#返回顶部按钮)
>     * [折扣倒计时](#折扣倒计时)
>     * [只看史低](#只看史低)
>     * [一键加购](#一键加购)
> * [使用与安装](#使用与安装)
> * [数据来源](#数据来源)
> * [使用说明](#使用说明)
> * [问题反馈](#问题反馈)
> * [开源许可](#license)
> * [相关推荐](#相关推荐)
> * [支持作者](#支持作者)
---
<a id="核心功能"></a>
# ✨ [核心功能](#目录导航)

<a id="史低查询"></a>
## 🏷️ 史低查询
- 在愿望单中直接显示每个游戏的多地区当前价格与历史最低价。
- 史低价格蓝色高亮、折扣百分比、无数据警告。
- 价格缓存：30 分钟内视为新鲜，最长保留 24 小时；请求节流，减少 API 调用。

<a id="汇总与统计"></a>
## 📊 汇总与统计
- 显示愿望单“当前合计”和“史低合计”。
- 显示“等史低可省”金额。
- 按汇率折算为人民币；在适用时显示非人民币原币种合计。

<a id="季节特卖倒计时"></a>
## ⏱️ 折扣和特卖倒计时
- 显示 Steam 季节特卖倒计时：冬季、春季、夏季、秋季特卖。显示“距开始 / 距结束”倒计时。
- 游戏折扣倒计时。

## 🛒 购物车一键加购
- 筛选史低游戏，一键全选加入购物车。
- 自动跳过 steam 的确认弹窗。
---

<a id="效果展示"></a>
# 📸 [效果展示](#目录导航)
  
## 功能概览
![折扣倒计时](assets/CleanShot_11.47.14.png)

<p align="center">
<img src="assets/CleanShot_12.24.48.png" width="74%">
<img src="assets/IMG_3784.jpg" width="25%">
</p>

* 自动加载愿望单游戏，显示当前价格、历史史低价；

* 愿望单顶部汇总栏展示：史低合计、当前合计、预估节省金额。愿望单数量较多时，由于史低价格接口的限制，会优先抓取计算ID排序前100的游戏。余下游戏采取懒加载策略。

* 史低数据价格数据会自动存入脚本存储，普通价格缓存30分钟，最长保留24小时，汇率缓存24小时，特卖信息缓存6小时，减少重复网络请求。切换地区、页面刷新会重新拉取价格。

## 国家切换
<img src="assets/IMG_3782.jpg" width="100%">

* 页面顶部汇总栏有地区下拉选择器，可切换国家。切换后会重新拉取对应地区价格。

* 支持切换查询地区：中国🇨🇳、美国🇺🇸、印度🇮🇳、印尼🇮🇩、日本🇯🇵、乌克兰🇺🇦、俄罗斯🇷🇺、独联体🇦🇿、阿根廷🇦🇷、土耳其🇹🇷。
  
* 按地区自动选择历史最低价来源：中国/美国/印度/印尼/日本使用ITAD的数据来源。乌克兰/俄罗斯/独联体/阿根廷/土耳其使用小黑盒 API。

## 返回顶部按钮 
<p align="center">
<img src="assets/CleanShot_14.40.46.png" width="100%">
</p>

* 按钮会显示愿望单的已加载成功的项目数量，点击可返回愿望单顶部。

## 折扣倒计时
![折扣倒计时](assets/CleanShot_00.21.14.png)

<a id="只看史低"></a>
## 只看史低
![只看史低](assets/CleanShot_11.45.20.png)

* 点击切换愿望单价格处于史低的游戏，此时汇总栏只统计史低页的游戏价格。
* 在此页面点击全部加购按钮，只加购史低页的游戏。

<a id="一键加购"></a>
## 一键加购
![全部加购](assets/CleanShot_12.00.26.png)
* 可以一键加购整个愿望单的项目，当开启“只看史低”时，仅把史低游戏加入购物车。
* 开启脚本会会自动跳过 steam 的加入购物车成功提示的弹窗。

<a id="使用与安装"></a>

# 📥 [使用与安装](#目录导航)
> [!TIP]
> **脚本管理器安装：**
> * **PC端**：推荐使用 [Tampermonkey](http://tampermonkey.net/)
> * **iOS端**：推荐使用 [Stay](https://apps.apple.com/cn/app/stay-for-safari-%E7%94%A8%E6%88%B7%E8%84%9A%E6%9C%AC%E4%B8%8E%E5%B9%BF%E5%91%8A%E6%8B%A6%E6%88%AA%E6%8F%92%E4%BB%B6/id1591620171)
> * **Steam客户端**：推荐使用 [脚本猫](https://scriptcat.org/zh-CN) &  [Steamcommunity 302](https://www.dogfight360.com/blog/18682/)

## 安装地址
> * [Github](https://github.com/beerleexc/Steam-Wishlist-Enhancer/releases)
> * [GreasyFork](https://greasyfork.org/zh-CN/scripts/605431)
> * [脚本猫](https://scriptcat.org/zh-CN/script-show-page/9188)

---

<a id="数据来源"></a>
# 🔒 [数据来源](#目录导航)
脚本会请求以下域名：
- `api.augmentedsteam.com`：Augmented Steam 价格/史低数据
- `api.xiaoheihe.cn`：小黑盒史低数据
- `api.steampowered.com`：Steam 商店/地区价格数据
- `store.steampowered.com`：Steam 愿望单/商店数据
- `partner.steamgames.com`：Steam 季节特卖活动页
- `open.er-api.com`：汇率数据
---

<a id="问题反馈"></a>
# 🐛 [问题反馈](#目录导航)
如有 Bug、功能建议，欢迎提交 [**Issues**](https://github.com/beerleexc/Steam-Wishlist-Enhancer/issues)
---

<a id="使用说明"></a>
# 📝 [使用说明](#目录导航)
> [!note]
> **注意：**
> * 价格与史低数据仅供参考，最终价格以 Steam 结算页为准。第三方数据可能缺失、延迟或存在地区/货币误差。
> * 价格缓存：史低 14 天、史低 30 天。
> * 由于小黑盒的 API 请求限制，每分钟最多请求次数为 300，超过会导致IP封禁，因此乌克兰/俄罗斯/独联体/阿根廷/土耳其的价格加载会较之其他国家更慢
> * 推荐愿望单总数在100时使用效果最佳，数量越多耗时越慢。默认一次性获取ID排序前100游戏的史低价格
---

<a id="license"></a>
# 📄 [开源许可](#目录导航)
本项目基于[**MIT License**](https://github.com/beerleexc/Steam-Wishlist-Enhancer/blob/main/LICENSE)开源，欢迎学习与使用。
---

<a id="相关推荐"></a>
# 🪁 相关推荐

## beerlee：Steam-Text-Editing-Enhancer
作者: [beerlee](https://github.com/beerleexc)
- [GreasyFork](https://greasyfork.org/zh-CN/scripts/610433)
- [GitHub](https://github.com/beerleexc/Steam-Text-Editing-Enhancer)


## beerlee：Steam-Registerkey-Enhancer
作者: [beerlee](https://github.com/beerleexc)
- [GreasyFork](https://greasyfork.org/zh-CN/scripts/605973)
- [GitHub](https://github.com/beerleexc/Steam-Registerkey-Enhancer)

## marioplus：Steam-Price-Converter
作者: [marioplus](https://github.com/marioplus)
- [GreasyFork](https://greasyfork.org/zh-CN/scripts/452504)
- [GitHub](https://github.com/marioplus/steam-price-converter)

---

<a id="支持作者"></a>
# 💗 [支持作者](#目录导航)
**喜欢的话就点个⭐Star 吧(°∀°)ﾉ**
**或者也可以考虑捐助支持一下哦(｀・ω・´)**
<p align="center">
<img src="assets/WeChat.JPG" width="48%">
<img src="assets/AliPay.PNG" width="48%">
</p>

作者：**beerlee**  
版本：**1.8.3**


# Steam Wishlist Enhancer

在 Steam 愿望单和购物车页面里，直接查看多地区价格、历史最低价、金额合计与促销倒计时的油猴脚本。

- 版本：2.0
- 作者：beerlee
- 许可：MIT
- 项目地址：<https://github.com/beerleexc/Steam-Wishlist-Enhancer>

---

## 功能特性

### 愿望单页面

- **多地区价格**：一键切换 10 个地区查询，价格与史低按所选地区显示，只显示货币符号（`$`、`¥`、`₺` 等），无 `US$` 之类前缀。
- **当前价 / 史低价**：每个游戏同时显示当前价与史低价；史低命中时高亮，并区分「新史低」与「原史低」。
- **金额合计**：顶部汇总条显示史低合计、当前合计、等史低可省金额，以及史低中 / 新史低 / 无数据项数，并折算人民币参考值。
- **史低抽屉**：一键展开所有处于史低的游戏，附带封面、评价、标签、折扣倒计时等信息。
- **全部加购**：一键把整个愿望单或当前史低项加入购物车，自动跳过免费、锁区、已拥有及重复项目。
- **加载进度**：浮动进度条实时显示已加载数量，加载完成后变为「返回顶部」按钮。
- **特卖倒计时**：显示 Steam 夏促 / 冬促 / 春促 / 秋促的开闭幕时间与倒计时，以及单个游戏折扣截止时间。
- **中英文自适应**：按页面语言自动切换中英文界面。

### 购物车页面

- 为每个商品显示所选地区的史低价格信息。
- 显示折扣截止时间倒计时。

---

## 支持的地区与数据源

| 地区                  | 史低数据源          |
| ------------------- | -------------- |
| 中国、美国、印度、印尼、日本      | AugmentedSteam |
| 乌克兰、俄罗斯、独联体、阿根廷、土耳其 | 小黑盒            |

AugmentedSteam 地区若拿不到史低，会用小黑盒兜底；小黑盒地区被限流时不会静默回退到错误数据，而是显示「史低获取失败」。

---

## 安装

1. 安装油猴（Tampermonkey）或脚本猫等用户脚本管理器。
2. 安装本脚本文件 `Steam Wishlist Enhancer-2.0.js`。
3. 脚本会在 `store.steampowered.com` 的愿望单页和购物车页自动生效，无需手动启动。

脚本需要以下权限与跨域域名访问，`@connect` 已声明：`api.augmentedsteam.com`、`api.steampowered.com`、`api.xiaoheihe.cn`、汇率接口（`open.er-api.com`、`cdn.jsdelivr.net`、`latest.currency-api.pages.dev`）、`store.steampowered.com`、`partner.steamgames.com`、`steamcommunity.com`。若管理器提示确认跨域请求，请选择允许。

---

## 使用说明

- **切换地区**：点击汇总条右侧的旗帜按钮，选择目标地区。切换后会读取该地区缓存，缺失时重新拉取价格。
- **查看史低详情**：点击汇总条的「展开史低游戏」打开抽屉。
- **批量加购**：点击「全部加购」，按提示选择加入整个愿望单或当前史低项。
- **刷新数据**：切换地区或清除脚本存储后，相应数据会重新拉取。

---

## 缓存说明

数据会自动存入脚本存储，减少重复网络请求：

| 数据                   | 保留时长  |
| -------------------- | ----- |
| 普通价格                 | 7 天   |
| 历史最低价                | 14 天  |
| 原史低（上一条史低记录，用于判断新史低） | 30 天  |
| 汇率                   | 24 小时 |
| 特卖信息                 | 6 小时  |
| 购物车史低                | 24 小时 |
| 游戏标签表                | 7 天   |
| 愿望单行详情（封面 / 评价 / 标签） | 6 小时  |
| 小黑盒「查无史低」的否定结果       | 12 小时 |

汇率即使过期，仍会用旧值折算并显示，同时在后台按 30 秒到 5 分钟的间隔重试更新。

---

## 请求频率与限流

脚本对各接口做了限速，且上限低于各网站标称值，正常单开一个脚本不易触发封禁：

| 接口             | 自设上限       | 说明                                |
| -------------- | ---------- | --------------------------------- |
| AugmentedSteam | 180 次 / 小时 | 每批最多 50 个游戏合并为 1 次请求；请求间隔 0.12 秒起 |
| Steam 官方       | 无硬性次数上限    | 请求间隔 0.2 秒起，最大 4 秒                |
| 小黑盒            | 200 次 / 分钟 | 1 个游戏 = 1 次请求，并发数 1；请求间隔 0.2 秒起   |

小黑盒按 IP 限流。一旦触发限流，脚本进入冷却（30 分钟起、最高 24 小时），冷却期内不再发起任何小黑盒请求；**没有自动重试**，需手动刷新页面才会重新获取。

---

## 注意事项

> 价格与史低数据仅供参考，最终价格以 Steam 结算页为准。第三方数据可能缺失、延迟或存在地区 / 货币误差。
>
> 由于小黑盒的 API 请求限制（每分钟最多 200 次，超过可能导致 IP 封禁），乌克兰 / 俄罗斯 / 独联体 / 阿根廷 / 土耳其的价格加载会较之其他国家更慢。
>
> 推荐愿望单总数在 100 个以内时体验最佳。脚本采用全量分批加载：首批 12 个快速展示，之后每批 50 个，数量越多耗时越久。

其他提示：

- **别在同一 IP 下多开实例或频繁刷新**，否则各实例的次数会叠加，容易触发限流。
- **清缓存要谨慎**：清除价格数据后，下次打开会重新拉取全部价格和史低，量大时可能触发限流。
- **史低一直失败**：多半是 IP 在小黑盒的封禁期内。删除小黑盒冷却记录只能提前解除本地冷却；若 IP 仍在封禁期，下一次请求失败后会重新写回更长的冷却时间。

---

## 手动清除缓存

脚本没有提供清除缓存的菜单按钮。需要手动清理时，在油猴 / 脚本猫面板中打开本脚本的存储数据，删除对应的键，或清空该脚本的全部存储。

| 现象                | 建议删除的键                                            |
| ----------------- | ------------------------------------------------- |
| 价格 / 史低不对、换地区串数据  | `steamHistoryPrices_{地区}`                         |
| 人民币折算明显不对         | `steamHistoryFxRates`                             |
| 特卖倒计时不对           | `steamHistorySalesV6_zh`                          |
| 愿望单封面 / 评价 / 标签过期 | `steamRowDataV5_*`、`steamTagTable`                |
| 购物车史低过期           | `steamCartLows_{地区}`                              |
| 小黑盒一直提示获取失败       | `steamHistoryXhhCooldown`、`steamHistoryXhhBudget` |
| 查询地区记忆错乱          | `steamHistoryCountry`                             |

---

## 故障排查

脚本把最近 40 条网络失败记录挂在 `window.__shcNetLog` 上。在浏览器控制台输入 `__shcNetLog` 即可查看是哪个接口、什么错误导致数据没拉到，排查「史低获取失败」时比清缓存更直接。



