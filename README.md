<div align="center">
  <h1>
    <img src="https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/icon.svg" width="32" height="32" 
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
* [核心功能](#核心功能)
  * [史低查询](#史低查询)
  * [汇总与统计](#汇总与统计)
  * [季节特卖倒计时](#季节特卖倒计时)
  * [购物车一键加购](#购物车一键加购)
* [效果展示](#效果展示)
  * [功能概览](#功能概览)
  * [国家切换](#国家切换)
  * [返回顶部按钮](#返回顶部按钮)
  * [折扣倒计时](#折扣倒计时)
  * [只看史低](#只看史低)
  * [一键加购](#一键加购)
* [使用与安装](#使用与安装)
  * [安装地址](#安装地址)
* [数据来源](#数据来源)
  * [支持的地区与数据源](#支持的地区与数据源)
* [使用说明](#使用说明)
  * [注意事项](#注意事项)
  * [缓存说明](#缓存说明)
* [问题反馈](#问题反馈)
* [开源许可](#license)
* [相关推荐](#相关推荐)
  * [Steam-Text-Editing-Enhancer](#Steam-Text-Editing-Enhancer)
  * [Steam-Registerkey-Enhancer](#Steam-Registerkey-Enhancer)
  * [Steam-Price-Converter](#Steam-Price-Converter)
* [支持作者](#支持作者)
  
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
- 显示游戏折扣倒计时。

## 🛒 购物车一键加购
- 筛选史低游戏，一键全选加入购物车。
- 自动跳过 steam 的确认弹窗。
- 购物车显示折扣倒计时和史低数据。
---

<a id="效果展示"></a>
# 📸 [效果展示](#目录导航)
  
## 功能概览
![折扣倒计时](https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/CleanShot_11.47.14.png)

<p align="center">
<img src="https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/CleanShot_12.24.48.png" width="74%">
<img src="https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/IMG_3784.jpg" width="25%">
</p>

* 自动加载愿望单游戏，显示当前价格、历史史低价；
* 顶部汇总条显示愿望单史低合计、当前合计、等史低可省金额，以及史低中 / 新史低 / 无数据项数，并折算人民币参考值。

## 国家切换
<img src="https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/IMG_3782.jpg" width="100%">

* 页面顶部汇总栏有地区下拉选择器，可切换国家。切换后会重新拉取对应地区价格。

* 支持切换查询地区：中国🇨🇳、美国🇺🇸、印度🇮🇳、印尼🇮🇩、日本🇯🇵、乌克兰🇺🇦、俄罗斯🇷🇺、独联体🇦🇿、阿根廷🇦🇷、土耳其🇹🇷。

## 返回顶部按钮 
<p align="center">
<img src="https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/CleanShot_14.40.46.png" width="100%">
</p>

* 按钮会显示愿望单的已加载成功的项目数量，点击可返回愿望单顶部。

## 折扣倒计时
- 为购物车和愿望单添加游戏折扣截止时间提醒。
![折扣倒计时](https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/CleanShot_00.21.14.png)

<a id="只看史低"></a>
## 只看史低
* 点击切换愿望单价格处于史低的游戏，此时汇总栏只统计史低页的游戏价格。
* 在此页面点击全部加购按钮，只加购史低页的游戏。

![只看史低](https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/CleanShot_11.45.20.png)


<a id="一键加购"></a>
## 一键加购
* 可以一键加购整个愿望单的项目，当开启“只看史低”时，仅把史低游戏加入购物车。
* 开启脚本会会自动跳过 steam 的加入购物车成功提示的弹窗。
* 
![全部加购](https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/CleanShot_12.00.26.png)
![全部加购](https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/CleanShot-11.26.02.png)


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

## 支持的地区与数据源
| 地区                  | 史低数据源          |
| ------------------- | -------------- |
| 中国🇨🇳、美国🇺🇸、印度🇮🇳、印尼🇮🇩、日本🇯🇵      | AugmentedSteam |
| 阿根廷🇦🇷、土耳其🇹🇷、乌克兰🇺🇦、俄罗斯🇷🇺、独联体🇦🇿| 小黑盒            |

AugmentedSteam Api 地区若拿不到史低，会用小黑盒Api 兜底；小黑盒地区被限流时不会静默回退到错误数据，而是显示「史低获取失败」。
小黑盒的史低年限保留较短，存在数据遗漏，AugmentedSteam 则不支持乌俄低价美元区，故采用两个数据源交叉获取。

---

<a id="问题反馈"></a>
# 🐛 [问题反馈](#目录导航)
如有 Bug、功能建议，欢迎提交 [**Issues**](https://github.com/beerleexc/Steam-Wishlist-Enhancer/issues)

---

<a id="使用说明"></a>
# 📝 [使用说明](#目录导航)

## 注意事项
* 价格与史低数据仅供参考，最终价格以 Steam 结算页为准。第三方数据可能缺失、延迟或存在地区 / 货币误差。
* 由于API 请求限制，频繁大量访问可能导致 IP 短暂封禁，不建议多开网页访问。
* 小黑盒Api 无法批量获取价格，因此乌克兰/ 俄罗斯 / 独联体 / 阿根廷 / 土耳其的价格加载会较之其他国家更慢。
* 推荐愿望单总数在 100 个以内时体验最佳。脚本采用全量分批加载：首批 12 个快速展示，之后每批 50 个，数量越多耗时越久。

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

汇率即使过期，仍会用旧值折算并显示，同时在后台按 30 秒到 5 分钟的间隔重试更新。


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
<img src="https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/WeChat.JPG" width="48%">
<img src="https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/main/assets/AliPay.PNG" width="48%">
</p>

作者：**beerlee**  
版本：**1.8.3**
