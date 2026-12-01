export const englishPage = document.documentElement.lang === "en";
export const locale = englishPage ? "en" : "zh-CN";

export const choices = englishPage ? {
  xrModes: ["XR modes", { inline: "Inline", "immersive-vr": "Immersive VR", "immersive-ar": "Immersive AR" }],
  inputs: ["Inputs", { "mouse-keyboard": "Mouse and keyboard", controller: "Controller", gaze: "Gaze", "hand-tracking": "Hand tracking", touch: "Touch" }],
  content: ["Content notices", { "scary-scenes": "Scary scenes", "mild-violence": "Mild violence", "open-chat": "Open chat", "user-generated-content": "User-generated content" }],
  comfort: ["Comfort notices", { "flashing-lights": "Flashing lights", "fast-motion": "Fast motion", "smooth-locomotion": "Smooth locomotion" }],
} : {
  xrModes: ["XR 模式", { inline: "网页内", "immersive-vr": "沉浸 VR", "immersive-ar": "沉浸 AR" }],
  inputs: ["输入方式", { "mouse-keyboard": "键鼠", controller: "控制器", gaze: "凝视", "hand-tracking": "手势", touch: "触控" }],
  content: ["内容提示", { "scary-scenes": "惊悚场景", "mild-violence": "轻度暴力", "open-chat": "开放聊天", "user-generated-content": "用户生成内容" }],
  comfort: ["舒适度提示", { "flashing-lights": "闪烁光线", "fast-motion": "快速移动", "smooth-locomotion": "平滑移动" }],
};

export const catalogText = englishPage ? {
  empty: "No experiences published yet",
  count: count => `${count} ${count === 1 ? "experience" : "experiences"}`,
  error: "Unable to load the catalog. Reload the page to try again.",
  statusError: "Reachability status is unavailable",
  coverError: "Cover unavailable",
  age: age => age === null ? "Age unrated" : age === 0 ? "Recommended for all ages" : `Recommended for ages ${age}+`,
  accessAge: age => `Minimum access age ${age}`,
  login: "Site sign-in required",
  open: "Open experience",
  source: "Source or attribution",
  unchecked: "Not checked yet",
  expired: "Reachability check expired",
  reachable: "HTTP reachable",
  unreachable: "HTTP unreachable",
} : {
  empty: "该目录暂无作品",
  count: count => `${count} 个作品`,
  error: "无法读取目录，请刷新页面重试。",
  statusError: "探测状态暂不可用",
  coverError: "封面不可用",
  age: age => age === null ? "年龄未分级" : age === 0 ? "建议全年龄" : `建议 ${age} 岁以上`,
  accessAge: age => `最低访问年龄 ${age} 岁`,
  login: "需要站点登录",
  open: "打开作品",
  source: "源码或来源",
  unchecked: "暂未检测",
  expired: "检测过期",
  reachable: "HTTP 可访问",
  unreachable: "HTTP 暂不可访问",
};

export const submissionText = englishPage ? {
  download: file => `Download ${file}`,
  saved: path => `Validation passed. Place the site file in sites/${path}/ and the experience file in its items/ folder.`,
  https: "Use a public HTTPS address on the default port.",
  requiredCopy: "Enter a Chinese and English title and summary. Titles can be up to 100 characters and summaries up to 500.",
  choice: label => `Select at least one option under ${label.toLowerCase()}.`,
  error: "Check the highlighted requirements and try again.",
} : {
  download: file => `下载 ${file}`,
  saved: path => `校验通过。站点文件放入 sites/${path}/，作品文件放入其下的 items/。`,
  https: "请填写使用默认端口的公开 HTTPS 地址。",
  requiredCopy: "请填写中英文标题和简介。标题最多 100 字符，简介最多 500 字符。",
  choice: label => `请至少选择一项${label}。`,
  error: "请检查表单中的填写要求。",
};
