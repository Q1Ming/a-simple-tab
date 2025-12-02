// 搜索引擎配置（基础引擎）
const BASE_SEARCH_ENGINES = {
  google: {
    name: 'Google',
    url: 'https://www.google.com/search?q='
  },
  bing: {
    name: 'Bing',
    url: 'https://www.bing.com/search?q='
  },
  baidu: {
    name: '百度',
    url: 'https://www.baidu.com/s?wd='
  },
  duckduckgo: {
    name: 'DuckDuckGo',
    url: 'https://duckduckgo.com/?q='
  }
};

// 全局变量
let SEARCH_ENGINES = { ...BASE_SEARCH_ENGINES };
let currentWallpaperIndex = 0;
let wallpaperImages = [];
let autoSwitchInterval = null;

// 监听来自设置页面的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'settingsUpdated') {
    handleSettingsUpdate(message.settings);
  }
});

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  await loadCustomSearchEngines();
  initTime();
  initSearch();
  initControls();
  await loadSettings();
  await loadWallpaper();
  await loadQuickLinks();
});

// 加载自定义搜索引擎
async function loadCustomSearchEngines() {
  const result = await chrome.storage.sync.get({
    customSearchEnginesText: ''
  });

  if (result.customSearchEnginesText) {
    const lines = result.customSearchEnginesText.split('\n');
    for (const line of lines) {
      const parts = line.split(',');
      if (parts.length >= 2) {
        const name = parts[0].trim();
        const url = parts[1].trim();
        if (name && url) {
          // 创建一个唯一的 key（使用名称的 slug）
          const key = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
          SEARCH_ENGINES[key] = {
            name: name,
            url: url,
            custom: true
          };
        }
      }
    }
  }

  // 动态渲染搜索引擎图标
  renderSearchEngineIcons();
}

// 动态渲染搜索引擎图标
function renderSearchEngineIcons() {
  const engineSelector = document.getElementById('engineSelector');
  const activeEngine = document.querySelector('.engine-icon.active');
  const currentEngine = activeEngine ? activeEngine.dataset.engine : 'google';

  // 清空现有图标
  engineSelector.innerHTML = '';

  // 添加所有搜索引擎的图标
  Object.keys(SEARCH_ENGINES).forEach((engine, index) => {
    const icon = document.createElement('div');
    icon.className = 'engine-icon';
    icon.dataset.engine = engine;

    if (engine === currentEngine) {
      icon.classList.add('active');
    }

    // 创建SVG图标
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');

    if (SEARCH_ENGINES[engine].custom) {
      // 自定义搜索引擎 - 使用通用的搜索图标
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', '12');
      circle.setAttribute('cy', '12');
      circle.setAttribute('r', '10');
      circle.setAttribute('fill', '#667eea');
      svg.appendChild(circle);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', '12');
      text.setAttribute('y', '16');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('fill', 'white');
      text.setAttribute('font-size', '8');
      text.setAttribute('font-weight', 'bold');
      text.textContent = SEARCH_ENGINES[engine].name.substring(0, 3).toUpperCase();
      svg.appendChild(text);
    } else {
      // 预设搜索引擎 - 使用原来的SVG
      if (engine === 'google') {
        svg.innerHTML = `
          <path d="M21.5 12.2c0-.1 0-.2-.1-.3h-9.6v3.6h5.5c-.6 2.1-2.4 3-4.2 3-2.7 0-4.7-2.1-4.7-4.6s2.1-4.6 4.7-4.6c1.3 0 2.6.5 3.5 1.3L19 6.3c-1.7-1.6-3.8-2.4-6.1-2.4-5 0-9 3.8-9 9s4 9 9 9c5.1 0 8.6-3.6 8.6-8.8z" fill="#4285F4"/>
          <path d="M11.9 7.1c1.3 0 2.5.4 3.4 1.3l2.6-2.6c-1.7-1.6-4-2.5-6.4-2.5-3.7 0-6.9 2.1-8.6 5.1l3.3 2.6c.8-2.4 3.1-3.9 5.7-3.9z" fill="#EA4335"/>
          <path d="M3.3 11.6c-.1.4-.1.9-.1 1.4s0 1 .1 1.4l3.3-2.6v-3.4L3.3 11.6z" fill="#FBBC05"/>
          <path d="M11.9 21.1c3.7 0 6.9-2.1 8.6-5.1l-3.3-2.6c-.8 2.4-3.1 3.9-5.7 3.9-1.7 0-3.3-.6-4.5-1.7l-3.3 2.6c1.7 2.9 4.9 4.9 8.2 4.9z" fill="#34A853"/>
        `;
      } else if (engine === 'bing') {
        svg.innerHTML = `
          <circle cx="12" cy="12" r="10" fill="#00809D"/>
          <path d="M11.3 7.9c0-.4.3-.7.7-.7h3.3c1.8 0 3.2 1.5 3.2 3.3s-1.5 3.3-3.4 3.3h-2.4c-.4 0-.7-.3-.7-.7V7.9zm1.4 1.3v3.2h2c.9 0 1.6-.7 1.6-1.6s-.7-1.6-1.6-1.6h-2z" fill="white"/>
          <path d="M8 17.4c-1.7 0-3.1-1.4-3.1-3.1s1.4-3.1 3.1-3.1c.6 0 1.2.2 1.7.5l-.5.9c-.3-.2-.7-.3-1.1-.3-.9 0-1.6.7-1.6 1.6s.7 1.6 1.6 1.6c.4 0 .8-.1 1.1-.3l.5.9c-.5.3-1.1.5-1.7.5z" fill="white"/>
        `;
      } else if (engine === 'baidu') {
        svg.innerHTML = `
          <circle cx="12" cy="12" r="10" fill="#2932E1"/>
          <path d="M8.5 9.5c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm6.8 4.3c-.2-.3-.4-.4-.7-.4-.6 0-1.1.5-1.1 1.1 0 .3.1.5.4.7.5.4 1.2.6 1.8.6 1.7 0 3.1-1.2 3.1-2.7 0-1.5-1.2-2.8-2.7-2.8-.8 0-1.5.3-2 .9-.5-.6-1.2-.9-2-.9-1.5 0-2.7 1.3-2.7 2.8 0 1.5 1.4 2.7 3.1 2.7.6 0 1.3-.2 1.8-.6.2-.1.3-.4.3-.7 0-.6-.5-1.1-1.1-1.1z" fill="white"/>
        `;
      } else if (engine === 'duckduckgo') {
        svg.innerHTML = `
          <circle cx="12" cy="12" r="10" fill="#DE5833"/>
          <path d="M9.3 10.7c.3.5.9.8 1.5.8s1.2-.3 1.5-.8c.3.5.9.8 1.5.8s1.2-.3 1.5-.8c.3.5.9.8 1.5.8s1.2-.3 1.5-.8c.3.5.9.8 1.5.8.8 0 1.5-.6 1.5-1.4 0-.8-.7-1.4-1.5-1.4-.6 0-1.2.3-1.5.8-.3-.5-.9-.8-1.5-.8s-1.2.3-1.5.8c-.3-.5-.9-.8-1.5-.8s-1.2.3-1.5.8c-.3-.5-.9-.8-1.5-.8-.8 0-1.5.6-1.5 1.4s.7 1.4 1.5 1.4c.6 0 1.2-.3 1.5-.8z" fill="white"/>
          <circle cx="8.2" cy="10.7" r="1.5" fill="#DE5833"/>
          <circle cx="12" cy="10.7" r="1.5" fill="#DE5833"/>
          <circle cx="15.8" cy="10.7" r="1.5" fill="#DE5833"/>
        `;
      }
    }

    icon.appendChild(svg);
    engineSelector.appendChild(icon);
  });
}

// 初始化时间显示
function initTime() {
  let timeSettings = {};
  const timeEl = document.getElementById('time');
  const dateEl = document.getElementById('date');

  // 加载时间日期设置
  chrome.storage.sync.get({
    showTime: true,
    showSeconds: false,
    showDate: true,
    dateFormat: 'YYYY年MM月DD日 星期X'
  }).then(result => {
    timeSettings = result;

    // 初始化显示
    updateTimeDisplay();
  });

  const updateTime = () => {
    updateTimeDisplay();
  };

  function updateTimeDisplay() {
    const now = new Date();

    // 显示时间
    if (timeSettings.showTime) {
      timeEl.style.display = 'block';
      let hours = now.getHours().toString().padStart(2, '0');
      let minutes = now.getMinutes().toString().padStart(2, '0');
      let timeText = `${hours}:${minutes}`;

      if (timeSettings.showSeconds) {
        const seconds = now.getSeconds().toString().padStart(2, '0');
        timeText += `:${seconds}`;
      }

      timeEl.textContent = timeText;
    } else {
      timeEl.style.display = 'none';
    }

    // 显示日期
    if (timeSettings.showDate) {
      dateEl.style.display = 'block';
      const year = now.getFullYear();
      const month = (now.getMonth() + 1).toString().padStart(2, '0');
      const day = now.getDate().toString().padStart(2, '0');
      const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      const weekday = weekdays[now.getDay()];
      const weekdayShort = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()];

      let dateText = '';
      switch (timeSettings.dateFormat) {
        case 'YYYY-MM-DD ddd':
          dateText = `${year}-${month}-${day} ${weekdayShort}`;
          break;
        case 'MM/DD/YYYY ddd':
          dateText = `${month}/${day}/${year} ${weekdayShort}`;
          break;
        case 'DD/MM/YYYY dddd':
          dateText = `${day}/${month}/${year} ${weekday}`;
          break;
        default:
          dateText = `${year}年${month}月${day}日 ${weekday}`;
      }

      dateEl.textContent = dateText;
    } else {
      dateEl.style.display = 'none';
    }
  }

  updateTime();
  setInterval(updateTime, 1000);

  // 暴露更新函数给外部调用
  window.updateTimeSettings = function(newSettings) {
    timeSettings = { ...timeSettings, ...newSettings };
    updateTimeDisplay();
  };
}

// 初始化搜索功能
function initSearch() {
  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('searchInput');
  const engineSelector = document.getElementById('engineSelector');
  let currentEngine = 'google';

  // 加载当前搜索引擎
  chrome.storage.sync.get({ searchEngine: 'google' }).then(result => {
    currentEngine = result.searchEngine;
    updateEngineIcon(currentEngine);
  });

  // 点击切换搜索引擎
  engineSelector.addEventListener('click', (e) => {
    const icons = engineSelector.querySelectorAll('.engine-icon');
    const activeIndex = Array.from(icons).findIndex(icon =>
      icon.classList.contains('active')
    );

    // 切换到下一个引擎
    const nextIndex = (activeIndex + 1) % icons.length;
    const nextEngine = icons[nextIndex].dataset.engine;

    currentEngine = nextEngine;
    updateEngineIcon(nextEngine);
    chrome.storage.sync.set({ searchEngine: nextEngine });
  });

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (query) {
      let searchUrl = SEARCH_ENGINES[currentEngine].url;

      // 如果URL包含 %s 占位符，则替换它
      if (searchUrl.includes('%s')) {
        searchUrl = searchUrl.replace('%s', encodeURIComponent(query));
      } else {
        // 否则直接拼接（兼容旧的URL格式）
        searchUrl = searchUrl + encodeURIComponent(query);
      }

      window.open(searchUrl, '_blank');
      searchInput.value = '';
    }
  });

  // 更新搜索引擎图标显示
  function updateEngineIcon(engine) {
    const icons = engineSelector.querySelectorAll('.engine-icon');
    icons.forEach(icon => {
      if (icon.dataset.engine === engine) {
        icon.classList.add('active');
      } else {
        icon.classList.remove('active');
      }
    });
  }
}

// 初始化控制按钮
function initControls() {
  // 刷新壁纸按钮
  document.getElementById('refreshWallpaper').addEventListener('click', () => {
    loadNewWallpaper();
  });

  // 设置按钮 - 使用模态弹窗
  document.getElementById('settingsBtn').addEventListener('click', () => {
    openSettingsModal();
  });
}

// 加载设置
async function loadSettings() {
  const result = await chrome.storage.sync.get({
    searchEngine: 'google',
    autoSwitch: false,
    switchInterval: 30,
    positionOffset: 0, // 新增：位置偏移
    searchBoxWidth: 600, // 新增：搜索框宽度
    searchBoxRadius: 24 // 新增：搜索框圆角
  });

  // 应用样式设置
  applyStyleSettings(result);

  // 设置自动切换
  if (result.autoSwitch) {
    startAutoSwitch(result.switchInterval);
  }
}

// 处理设置更新
function handleSettingsUpdate(settings) {
  // 重新应用样式设置
  applyStyleSettings(settings);

  // 更新时间日期设置
  if (window.updateTimeSettings) {
    const timeSettings = {
      showTime: settings.showTime,
      showSeconds: settings.showSeconds,
      showDate: settings.showDate,
      dateFormat: settings.dateFormat
    };
    window.updateTimeSettings(timeSettings);
  }

  // 重新设置自动切换
  stopAutoSwitch();
  if (settings.autoSwitch) {
    startAutoSwitch(settings.switchInterval);
  }
}

// 应用样式设置
function applyStyleSettings(settings) {
  const container = document.querySelector('.container');
  const searchContainer = document.querySelector('.search-container');

  // 应用位置偏移
  if (settings.positionOffset !== undefined) {
    container.style.transform = `translateY(${settings.positionOffset}px)`;
  }

  // 应用搜索框宽度
  if (settings.searchBoxWidth) {
    searchContainer.style.width = `${settings.searchBoxWidth}px`;
  }

  // 应用搜索框圆角
  if (settings.searchBoxRadius !== undefined) {
    searchContainer.style.borderRadius = `${settings.searchBoxRadius}px`;
  }
}

// 加载壁纸
async function loadWallpaper() {
  try {
    // 获取缓存设置
    const cacheSettings = await chrome.storage.sync.get({
      cacheWallpapers: true
    });

    if (cacheSettings.cacheWallpapers) {
      // 使用缓存
      const savedWallpaper = await chrome.storage.local.get(['currentWallpaper', 'wallpaperImages']);

      if (savedWallpaper.wallpaperImages && savedWallpaper.wallpaperImages.length > 0) {
        // 使用缓存的图片
        wallpaperImages = savedWallpaper.wallpaperImages;
        currentWallpaperIndex = savedWallpaper.currentWallpaperIndex || 0;
        setWallpaper(wallpaperImages[currentWallpaperIndex]);
      } else {
        // 获取新的壁纸列表
        await fetchBingWallpapers();
      }
    } else {
      // 不使用缓存，直接获取
      console.log('缓存已关闭，重新获取壁纸...');
      await fetchBingWallpapers();
    }
  } catch (error) {
    console.error('加载壁纸失败:', error);
    setDefaultWallpaper();
  }
}

// 从 Bing 获取壁纸列表
async function fetchBingWallpapers() {
  try {
    // 获取缓存设置
    const settings = await chrome.storage.sync.get({
      wallpaperCacheCount: 8,
      cacheWallpapers: true
    });

    console.log(`开始获取 Bing 壁纸，数量: ${settings.wallpaperCacheCount}...`);
    const response = await fetch(`https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=${settings.wallpaperCacheCount}&mkt=zh-CN`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('获取到壁纸数据:', data);

    if (!data.images || data.images.length === 0) {
      throw new Error('没有获取到壁纸数据');
    }

    wallpaperImages = data.images.map(img => ({
      url: `https://www.bing.com${img.url}`,
      title: img.title,
      copyright: img.copyright
    }));

    console.log('处理后的壁纸列表:', wallpaperImages);

    // 如果启用了缓存，则保存到本地缓存
    if (settings.cacheWallpapers) {
      await chrome.storage.local.set({
        wallpaperImages: wallpaperImages,
        currentWallpaperIndex: 0,
        lastFetchTime: Date.now()
      });
    }

    currentWallpaperIndex = 0;
    setWallpaper(wallpaperImages[0]);
    console.log('壁纸设置成功:', wallpaperImages[0].url);
  } catch (error) {
    console.error('获取 Bing 壁纸失败:', error);
    setDefaultWallpaper();
  }
}

// 设置壁纸
function setWallpaper(image) {
  const background = document.getElementById('background');
  background.style.backgroundImage = `url('${image.url}')`;

  // 保存当前壁纸
  chrome.storage.local.set({
    currentWallpaper: image,
    currentWallpaperIndex: currentWallpaperIndex
  });
}

// 加载新壁纸
async function loadNewWallpaper() {
  // 检查缓存设置
  const cacheSettings = await chrome.storage.sync.get({
    cacheWallpapers: true
  });

  if (!cacheSettings.cacheWallpapers) {
    // 如果缓存已关闭，每次都重新获取新壁纸
    await fetchBingWallpapers();
  } else {
    // 如果缓存开启，则循环使用已有的壁纸
    if (wallpaperImages.length > 0) {
      currentWallpaperIndex = (currentWallpaperIndex + 1) % wallpaperImages.length;
      setWallpaper(wallpaperImages[currentWallpaperIndex]);
    } else {
      await fetchBingWallpapers();
    }
  }
}

// 设置默认壁纸（当获取失败时使用）
function setDefaultWallpaper() {
  const defaultUrl = 'https://bing.com/az/hprichbg/rb/LimestoneShore_ZH-CN11752395422_1920x1080.jpg';
  const background = document.getElementById('background');
  background.style.backgroundImage = `url('${defaultUrl}')`;
  console.log('使用默认壁纸:', defaultUrl);
}

// 开始自动切换
function startAutoSwitch(intervalMinutes) {
  if (autoSwitchInterval) {
    clearInterval(autoSwitchInterval);
  }

  autoSwitchInterval = setInterval(() => {
    loadNewWallpaper();
  }, intervalMinutes * 60 * 1000);
}

// 停止自动切换
function stopAutoSwitch() {
  if (autoSwitchInterval) {
    clearInterval(autoSwitchInterval);
    autoSwitchInterval = null;
  }
}

// 快捷标签功能
async function loadQuickLinks() {
  const result = await chrome.storage.sync.get({
    quickLinks: [
      { name: 'GitHub', url: 'https://github.com' },
      { name: 'B站', url: 'https://www.bilibili.com' },
      { name: '知乎', url: 'https://www.zhihu.com' },
      { name: '微博', url: 'https://weibo.com' }
    ]
  });

  renderQuickLinks(result.quickLinks);
}

// 渲染快捷标签
function renderQuickLinks(links) {
  const container = document.querySelector('.container');
  let quickLinksEl = document.getElementById('quickLinks');

  // 如果已存在则移除
  if (quickLinksEl) {
    quickLinksEl.remove();
  }

  // 创建快捷标签容器
  quickLinksEl = document.createElement('div');
  quickLinksEl.id = 'quickLinks';
  quickLinksEl.className = 'quick-links';

  links.forEach((link, index) => {
    const linkEl = document.createElement('a');
    linkEl.className = 'quick-link';
    linkEl.href = link.url;
    linkEl.target = '_blank';
    linkEl.textContent = link.name;
    linkEl.title = link.url;
    linkEl.dataset.index = index;

    // 右键菜单
    linkEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      showContextMenu(e.pageX, e.pageY, index, link);
    });

    quickLinksEl.appendChild(linkEl);
  });

  // 添加到容器
  container.appendChild(quickLinksEl);
}

// 显示右键菜单
function showContextMenu(x, y, index, link) {
  // 如果已存在则移除
  const existingMenu = document.getElementById('contextMenu');
  if (existingMenu) {
    existingMenu.remove();
  }

  const menu = document.createElement('div');
  menu.id = 'contextMenu';
  menu.className = 'context-menu';
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';

  menu.innerHTML = `
    <div class="menu-item" data-action="edit">编辑</div>
    <div class="menu-item" data-action="delete">删除</div>
    <div class="menu-item" data-action="add">新增标签</div>
  `;

  document.body.appendChild(menu);

  // 菜单项点击事件
  menu.addEventListener('click', async (e) => {
    const action = e.target.dataset.action;
    menu.remove();

    if (action === 'edit') {
      const newName = prompt('请输入新的名称:', link.name);
      const newUrl = prompt('请输入新的 URL:', link.url);
      if (newName && newUrl) {
        await editQuickLink(index, newName, newUrl);
      }
    } else if (action === 'delete') {
      if (confirm(`确定要删除 "${link.name}" 吗？`)) {
        await deleteQuickLink(index);
      }
    } else if (action === 'add') {
      const name = prompt('请输入名称:');
      const url = prompt('请输入 URL:');
      if (name && url) {
        await addQuickLink(name, url);
      }
    }
  });

  // 点击其他地方关闭菜单
  setTimeout(() => {
    document.addEventListener('click', function closeMenu() {
      const menu = document.getElementById('contextMenu');
      if (menu) {
        menu.remove();
      }
      document.removeEventListener('click', closeMenu);
    });
  }, 100);
}

// 添加快捷标签
async function addQuickLink(name, url) {
  const result = await chrome.storage.sync.get({ quickLinks: [] });
  const links = result.quickLinks;
  links.push({ name, url });
  await chrome.storage.sync.set({ quickLinks: links });
  renderQuickLinks(links);
  showStatus('标签已添加', 'success');
}

// 编辑快捷标签
async function editQuickLink(index, name, url) {
  const result = await chrome.storage.sync.get({ quickLinks: [] });
  const links = result.quickLinks;
  if (index >= 0 && index < links.length) {
    links[index] = { name, url };
    await chrome.storage.sync.set({ quickLinks: links });
    renderQuickLinks(links);
    showStatus('标签已更新', 'success');
  }
}

// 删除快捷标签
async function deleteQuickLink(index) {
  const result = await chrome.storage.sync.get({ quickLinks: [] });
  const links = result.quickLinks;
  if (index >= 0 && index < links.length) {
    links.splice(index, 1);
    await chrome.storage.sync.set({ quickLinks: links });
    renderQuickLinks(links);
    showStatus('标签已删除', 'success');
  }
}

// 显示状态消息（来自 options.js）
function showStatus(message, type = 'success') {
  const status = document.createElement('div');
  status.textContent = message;
  status.style.position = 'fixed';
  status.style.top = '20px';
  status.style.right = '20px';
  status.style.padding = '12px 20px';
  status.style.borderRadius = '6px';
  status.style.background = type === 'error' ? '#f44336' : '#4caf50';
  status.style.color = 'white';
  status.style.zIndex = '9999';
  status.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
  document.body.appendChild(status);

  setTimeout(() => {
    status.remove();
  }, 3000);
}

// 设置弹窗相关变量
let settingsModal = null;
let isLoadingSettings = false;

// 初始化设置弹窗
document.addEventListener('DOMContentLoaded', () => {
  settingsModal = document.getElementById('settingsModal');
  initSettingsModal();
});

// 初始化设置弹窗事件
function initSettingsModal() {
  const settingsBtn = document.getElementById('settingsBtn');
  const closeBtn = document.getElementById('closeSettings');
  const saveBtn = document.getElementById('saveBtn');
  const cancelBtn = document.getElementById('cancelBtn');

  // 打开设置弹窗
  settingsBtn.addEventListener('click', () => {
    openSettingsModal();
  });

  // 关闭设置弹窗
  closeBtn.addEventListener('click', () => {
    closeSettingsModal();
  });

  cancelBtn.addEventListener('click', () => {
    closeSettingsModal();
  });

  // 点击弹窗外部关闭
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
      closeSettingsModal();
    }
  });

  // 保存设置
  saveBtn.addEventListener('click', () => {
    saveSettingsFromModal();
  });

  // 监听设置变化
  setupSettingsListeners();

  // 初始加载设置
  loadSettingsToModal();
}

// 打开设置弹窗
async function openSettingsModal() {
  settingsModal.classList.add('show');
  if (!isLoadingSettings) {
    await loadSettingsToModal();
  }
}

// 关闭设置弹窗
function closeSettingsModal() {
  settingsModal.classList.remove('show');
}

// 加载设置到弹窗
async function loadSettingsToModal() {
  isLoadingSettings = true;
  try {
    const result = await chrome.storage.sync.get({
      searchEngine: 'google',
      autoSwitch: false,
      switchInterval: 30,
      positionOffset: -80,
      searchBoxWidth: 600,
      searchBoxRadius: 24,
      quickLinksText: "GitHub,https://github.com\nB站,https://www.bilibili.com\n知乎,https://www.zhihu.com\n微博,https://weibo.com",
      cacheWallpapers: true,
      wallpaperCacheCount: 8,
      showTime: true,
      showSeconds: false,
      showDate: true,
      dateFormat: 'YYYY年MM月DD日 星期X',
      customSearchEnginesText: ''
    });

    // 加载设置值
    document.getElementById('defaultSearchEngine').value = result.searchEngine;
    document.getElementById('autoSwitch').checked = result.autoSwitch;
    document.getElementById('switchInterval').value = result.switchInterval;
    document.getElementById('positionOffset').value = result.positionOffset;
    document.getElementById('positionOffsetValue').textContent = result.positionOffset + 'px';
    document.getElementById('searchBoxWidth').value = result.searchBoxWidth;
    document.getElementById('searchBoxWidthValue').textContent = result.searchBoxWidth + 'px';
    document.getElementById('searchBoxRadius').value = result.searchBoxRadius;
    document.getElementById('searchBoxRadiusValue').textContent = result.searchBoxRadius + 'px';

    // 加载壁纸缓存设置
    document.getElementById('cacheWallpapers').checked = result.cacheWallpapers;
    document.getElementById('wallpaperCacheCount').value = result.wallpaperCacheCount;

    // 加载时间日期设置
    document.getElementById('showTime').checked = result.showTime;
    document.getElementById('showSeconds').checked = result.showSeconds;
    document.getElementById('showDate').checked = result.showDate;
    document.getElementById('dateFormat').value = result.dateFormat;

    // 加载快捷标签
    document.getElementById('quickLinks').value = result.quickLinksText;

    // 加载自定义搜索引擎
    document.getElementById('customSearchEngines').value = result.customSearchEnginesText;

    // 更新显示控制
    updateDisplayControls();
  } finally {
    isLoadingSettings = false;
  }
}

// 更新显示控制
function updateDisplayControls() {
  const autoSwitch = document.getElementById('autoSwitch').checked;
  const intervalSetting = document.getElementById('intervalSetting');
  intervalSetting.style.display = autoSwitch ? 'flex' : 'none';

  const cacheWallpapers = document.getElementById('cacheWallpapers').checked;
  const cacheCountSetting = document.getElementById('cacheCountSetting');
  cacheCountSetting.style.display = cacheWallpapers ? 'flex' : 'none';

  const showTime = document.getElementById('showTime').checked;
  const showSecondsSetting = document.getElementById('showSecondsSetting');
  showSecondsSetting.style.display = showTime ? 'flex' : 'none';

  const showDate = document.getElementById('showDate').checked;
  const dateFormatSetting = document.getElementById('dateFormatSetting');
  dateFormatSetting.style.display = showDate ? 'flex' : 'none';
}

// 设置监听器
function setupSettingsListeners() {
  // 自动切换壁纸
  document.getElementById('autoSwitch').addEventListener('change', () => {
    updateDisplayControls();
  });

  // 缓存壁纸
  document.getElementById('cacheWallpapers').addEventListener('change', () => {
    updateDisplayControls();
  });

  // 显示时间
  document.getElementById('showTime').addEventListener('change', () => {
    updateDisplayControls();
  });

  // 显示日期
  document.getElementById('showDate').addEventListener('change', () => {
    updateDisplayControls();
  });

  // 范围滑块值更新
  setupRangeSliders();

  // 清除缓存
  document.getElementById('clearCache').addEventListener('click', clearCache);
}

// 设置范围滑块
function setupRangeSliders() {
  const sliders = [
    { id: 'positionOffset', unit: 'px' },
    { id: 'searchBoxWidth', unit: 'px' },
    { id: 'searchBoxRadius', unit: 'px' }
  ];

  sliders.forEach(slider => {
    const element = document.getElementById(slider.id);
    const valueElement = document.getElementById(slider.id + 'Value');

    element.addEventListener('input', (e) => {
      valueElement.textContent = e.target.value + slider.unit;
    });
  });
}

// 从弹窗保存设置
async function saveSettingsFromModal() {
  // 解析快捷标签
  const quickLinksText = document.getElementById('quickLinks').value.trim();
  const quickLinks = [];

  if (quickLinksText) {
    const lines = quickLinksText.split('\n');
    for (const line of lines) {
      const parts = line.split(',');
      if (parts.length >= 2) {
        const name = parts[0].trim();
        const url = parts[1].trim();
        if (name && url) {
          quickLinks.push({ name, url });
        }
      }
    }
  }

  // 解析自定义搜索引擎
  const customSearchEnginesText = document.getElementById('customSearchEngines').value.trim();
  const customSearchEngines = [];

  if (customSearchEnginesText) {
    const lines = customSearchEnginesText.split('\n');
    for (const line of lines) {
      const parts = line.split(',');
      if (parts.length >= 2) {
        const name = parts[0].trim();
        const url = parts[1].trim();
        if (name && url) {
          customSearchEngines.push({ name, url });
        }
      }
    }
  }

  const settings = {
    searchEngine: document.getElementById('defaultSearchEngine').value,
    autoSwitch: document.getElementById('autoSwitch').checked,
    switchInterval: parseInt(document.getElementById('switchInterval').value),
    positionOffset: parseInt(document.getElementById('positionOffset').value),
    searchBoxWidth: parseInt(document.getElementById('searchBoxWidth').value),
    searchBoxRadius: parseInt(document.getElementById('searchBoxRadius').value),
    quickLinks: quickLinksText,
    cacheWallpapers: document.getElementById('cacheWallpapers').checked,
    wallpaperCacheCount: parseInt(document.getElementById('wallpaperCacheCount').value),
    showTime: document.getElementById('showTime').checked,
    showSeconds: document.getElementById('showSeconds').checked,
    showDate: document.getElementById('showDate').checked,
    dateFormat: document.getElementById('dateFormat').value,
    customSearchEnginesText: customSearchEnginesText
  };

  try {
    await chrome.storage.sync.set(settings);
    showStatusFromModal('设置已保存');

    // 更新快捷标签
    if (quickLinks.length > 0) {
      await chrome.storage.sync.set({ quickLinks });
    }

    // 重新加载自定义搜索引擎
    await reloadCustomSearchEngines();

    // 通知所有标签页更新设置
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      try {
        await chrome.tabs.sendMessage(tab.id, { action: 'settingsUpdated', settings });
      } catch (error) {
        // 忽略错误
      }
    }

    // 应用到当前页面 - 重新加载所有相关设置
    // 1. 应用时间日期设置
    if (window.updateTimeSettings) {
      window.updateTimeSettings({
        showTime: settings.showTime,
        showSeconds: settings.showSeconds,
        showDate: settings.showDate,
        dateFormat: settings.dateFormat
      });
    }

    // 2. 应用样式设置（位置、搜索框宽度、圆角等）
    applyStyleSettings(settings);

    // 3. 重新加载快捷标签
    if (quickLinks.length > 0) {
      renderQuickLinks(quickLinks);
    }

    // 4. 处理自动切换设置
    stopAutoSwitch();
    if (settings.autoSwitch) {
      startAutoSwitch(settings.switchInterval);
    }

    // 5. 如果缓存设置被修改，可能需要重新加载壁纸
    //    这里不自动刷新壁纸，让用户手动点击刷新按钮

    // 关闭弹窗
    setTimeout(() => {
      closeSettingsModal();
    }, 1000);
  } catch (error) {
    console.error('保存设置失败:', error);
    showStatusFromModal('保存失败', 'error');
  }
}

// 清除壁纸缓存
async function clearCache() {
  try {
    await chrome.storage.local.remove(['wallpaperImages', 'currentWallpaper', 'currentWallpaperIndex', 'lastFetchTime']);
    showStatusFromModal('缓存已清除');
  } catch (error) {
    console.error('清除缓存失败:', error);
    showStatusFromModal('清除失败', 'error');
  }
}

// 重新加载自定义搜索引擎
async function reloadCustomSearchEngines() {
  // 重新加载自定义搜索引擎
  await loadCustomSearchEngines();
}

// 从弹窗显示状态消息
function showStatusFromModal(message, type = 'success') {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = `status show ${type}`;
  status.style.color = type === 'error' ? '#f44336' : '#4caf50';

  setTimeout(() => {
    status.classList.remove('show');
  }, 3000);
}
