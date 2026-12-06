# 人教／鄂教版小学科学

2026 年 12 月 5 日核对国家中小学智慧教育平台公开的课程目录和编写页。课名、页码和教材顺序供备课核对，学生端收录原创活动、模型和配音。

## 制作范围

已制作下表中 9 册新版的 143 节编号课和 42 项单元回顾。一年级上册保留《走近科学》原有三项实验及回顾，并沿用书签和进度键。四至六年级下册现有公开目录属于较早版次，待核实新版后补入。

| 年级 | 上册目录 | 下册目录 |
| --- | --- | --- |
| 一 | [新版 · 12 课](https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/64e96b25-9c23-498a-91da-c63e1ef531c7.t/zh-CN/1787020650456/transcode/image/5.jpg) | [新版 · 12 课](https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/e231dd57-90b2-49c3-a82f-a44a72f8e330.t/zh-CN/1772437172935/transcode/image/5.jpg) |
| 二 | [新版 · 12 课](https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/4fefad7e-ded1-4b6e-8798-4c53f7d18fd3.t/zh-CN/1787020651608/transcode/image/5.jpg) | [新版 · 12 课](https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/3908f76e-f017-4002-b675-3007005d3b9a.t/zh-CN/1772437173628/transcode/image/5.jpg) |
| 三 | [新版 · 19 课](https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/514a37c8-107a-42b4-a4e7-b385debef4f2.t/zh-CN/1787020652656/transcode/image/5.jpg) | [新版 · 19 课](https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/92b96caf-648e-4e33-86b7-8ae0045d6087.t/zh-CN/1772437174286/transcode/image/5.jpg) |
| 四 | [新版 · 19 课](https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/dc128ba8-658e-4b17-bdc9-f1de1b81d211.t/zh-CN/1787815538952/transcode/image/5.jpg) | [平台现有版 · 18 课](https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/00af1648-7893-427d-a8e2-ec26cd73da47.t/zh-CN/1772437175046/transcode/image/4.jpg) |
| 五 | [新版 · 19 课](https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/e46d4ba6-c572-4fb0-b77d-d8b0e9d5a026.t/zh-CN/1787815310472/transcode/image/5.jpg) | [平台现有版 · 16 课](https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/74252724-0655-41e5-80c0-8d7387eb6fad.t/zh-CN/1772437175770/transcode/image/4.jpg) |
| 六 | [新版 · 19 课](https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/6782eaa6-91c5-4dd7-925e-a8be66aff00e.t/zh-CN/1787291627435/transcode/image/5.jpg) | [平台现有版 · 14 课](https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/93aeceec-7684-462b-93d0-4dc12fd4c515.t/zh-CN/1772437176531/transcode/image/4.jpg) |

## 教师备课入口

[人民教育出版社教材和配套资料说明](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/xx/202409/t20240920_1995560.html) 列有教科书、教师教学用书、学生活动与评价手册以及教学具。本次掌握的是出版信息，各册教参、手册全文尚待逐册核对。

[人教网小学科学同步教学](https://www.pep.com.cn/xxkx/tbjx/) 可按教材核对教学设计、微课等资源。[教育部教材目录，第 10 页](https://www.moe.gov.cn/srcsite/a26/s8001/202408/W020240805496325238752.pdf#page=10) 可核对教材和出版社。

## 离线配音

使用已配置的本地 Ming Python 环境执行。语音使用「灵风信_中性」，配音与课件一同构建。

```powershell
python scripts/synthesize-voice.py --manuscript content/grade-1-first-term/explorer-voice.json --audio-dir assets/grade-1-first-term/explorer/audio
python scripts/synthesize-renjiao.py
```
