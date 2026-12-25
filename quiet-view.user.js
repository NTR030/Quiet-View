// ==UserScript==
// @name         静看 · B站 / 斗鱼 / 虎牙 / 抖音
// @namespace    local.quiet-view
// @version      2.2.0
// @description  深度净化四站，保留普通弹幕与聊天。Alt+Shift+V 设置，Alt+Shift+X 点选隐藏。
// @match        https://www.bilibili.com/*
// @match        https://search.bilibili.com/*
// @match        https://live.bilibili.com/*
// @match        https://t.bilibili.com/*
// @match        https://space.bilibili.com/*
// @match        https://www.douyu.com/*
// @match        https://v.douyu.com/*
// @match        https://www.huya.com/*
// @match        https://v.huya.com/*
// @match        https://www.douyin.com/*
// @match        https://live.douyin.com/*
// @homepageURL  https://github.com/NTR030/Quiet-View
// @supportURL   https://github.com/NTR030/Quiet-View/issues
// @updateURL    https://github.com/NTR030/Quiet-View/releases/latest/download/quiet-view.user.js
// @downloadURL  https://github.com/NTR030/Quiet-View/releases/latest/download/quiet-view.user.js
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_addValueChangeListener
// ==/UserScript==

(() => {
  'use strict';
  // 对外发行版只需维护元数据中的版本。未提供 GM_info 的脚本管理器省略版本标记。
  const release = typeof GM_info !== 'undefined' ? GM_info?.script?.version : '';
  const versionLabel = release ? ' v' + release : '';
  const host = location.hostname;
  const site = host.split('.').at(-2);
  const names = { bilibili: '哔哩哔哩', douyu: '斗鱼', huya: '虎牙', douyin: '抖音' };
  if (!Object.hasOwn(names, site)) return;
  const topLevel = window.top === window.self;
  // 直播活动页可能通过 iframe 嵌入播放器。避免在其他辅助框架里运行。
  if (!topLevel && !host.startsWith('live.')) return;

  // ── 哔哩哔哩 ──

  function bilibiliRules() {
    // 火箭也用于回到顶部。只处理平台工具区明确标为推广的入口，避开正文、作者菜单和编辑器。
    const promoArea =
      ':is(.palette-button-wrap,.bili-header .right-entry,.video-toolbar-right,.video-toolbar-left-main,.bili-dyn-item__footer,.bili-dyn-item__more,.bili-dyn-more,.bili-video-card__more,.shortcuts-ctnr,#head-info-vm .header-right,#sidebar-vm,.side-toolbar)';
    const promoControl =
      ':is(a,button,[role=button],[role=menuitem],.menu-item,.more-item,.bili-dyn-more__item,.video-toolbar-right-item,.bili-dyn-item__action,.shortcut-item,.side-bar-btn)';
    const promoLabels = [
      '火箭推广',
      '推广',
      '立即推广',
      '视频推广',
      '推广视频',
      '推广作品',
      '推广动态',
      '推广直播间',
      '直播推广',
      '游戏推广',
      '广告投放',
      '起飞',
      '立即起飞',
      '一键起飞',
      '稿件起飞',
      '视频起飞',
      '帮TA起飞',
      '助力起飞',
      '流量推广',
    ];
    const promo = promoArea + ' ' + promoControl;
    const noTop =
      ':not(.to-top,.to-top-btn,.back-top,.back-to-top,.to-top-btn *,.back-to-top *,[title*="顶部"],[aria-label*="顶部"])';
    const promoAttr =
      ':is(' + promoLabels.flatMap((t) => ['[title="' + t + '"]', '[aria-label="' + t + '"]']).join(',') + ')';
    const nav =
      '.bili-header .left-entry__item,.bili-header .right-entry__item,.shortcuts-ctnr .shortcut-item,#sidebar-vm .side-bar-btn,' +
      promo;
    function navClass(el) {
      if (el.matches('#sidebar-vm .side-bar-btn') && el.textContent.trim() === '实验室') return 'aux';
      if (
        location.hostname === 'live.bilibili.com' &&
        el.textContent.trim() === '购物' &&
        el.closest('.link-navbar-ctnr,.link-navbar-wrap')
      )
        return 'navClean';
      if (!promoLabels.includes(el.textContent.replace(/[\s\u200b\ufe0f🚀]/gu, ''))) return '';
      return el.matches(promo + noTop) && !el.closest('[contenteditable=true],.bili-dyn-publishing')
        ? 'ads'
        : '';
    }
    const commonAds = [
      promo + noTop + promoAttr,
      promo + noTop + ':has(> :is(i,svg,img,span)' + promoAttr + ')',
      promoArea + ' :is(.rocket-promote,.promote-btn,.qifei-btn,.promotion-btn,.promote-entry)' + noTop,
      '.bili-header :is(.left-loc-entry,.download-entry,.game-download-notify-entry-wrap)',
      '.bili-header .left-entry__item:has(a[href*="//app.bilibili.com/"],a[href*="//game.bilibili.com/"])',
      '.bili-footer .qrcode-wrapper_biliapp,.palette-button-adcard,.palette-button-wrap .adcard-content',
    ];
    const navClean = [
      '.bili-header .left-entry__item:has(a[href*="//show.bilibili.com/"])',
      '.bili-header .right-entry__item.vip-entry,.bili-header .trending,.bili-header .hot-search-list',
    ];
    if (location.hostname === 'live.bilibili.com') {
      navClean.push(
        '.link-navbar .nav-items-ctnr .dp-table-cell > a.购物,:is(.link-navbar-ctnr,.link-navbar-wrap,.bili-header,nav) a[href*="/p/eden/area-tags?parentAreaId=300&"]'
      );
      const liveGrid =
        '.v2-main-scroll main .yl-skeleton > .flex.flex-wrap:has(> div > div > .swiper.shadow-card)';
      // 已关注后，平台会把关注按钮换成左侧粉丝团和右侧大航海。单独保留关注状态。
      const paidPair =
        '#head-info-vm .follow-ctnr .followed:has(> .left-part[pre-fetch-framehost="fanspanel"]):has(> .right-part > :is(.guard-not-on,.guard-on,.guard-expired))';
      // 赛事页将直播放入 /blanc/ 内嵌页。用 flex 排序提到首屏，不重载直播，不动正常直播间。
      const eventLayer =
        '.rendererRoot [class*="pageRoot_"] > .layerWrapperRoot:has(.live-player-bg iframe[src*="/blanc/"])';
      const eventBackdrop =
        '.rendererRoot [class*="pageRoot_"]:has(.live-player-bg iframe[src*="/blanc/"]) > [class*="fixedBox_"]';
      return {
        nav,
        navClean,
        navClass,
        ads: [
          ...commonAds,
          '.live-room-app .game-entry:has(> .game-entry-text):has(.game-entry-pic)',
          '.live-room-app .game-shop:has(.game-shop-pic,.game-shop-text)',
          '.live-room-app :is(ecommerce-entry,.ecommerce-entry,.shopping-cart-entry,.ecommerce-entry-wrap),.link-navbar .shortcut-item:has(.item-icon-shopping,.item-icon-shop)',
          '#shop-popover-vm,.partner-banner,.bili-download-panel,.web-player-icon-download',
          '.shortcuts-ctnr .shortcut-item:has(.bili-download-panel),.activity-welcome-section,#activity-welcome-area-vm',
          '.shortcuts-ctnr .shortcut-item:has(.item-icon-electronDownload),.link-footer .footer-img-linker > li:has(.footer-img-download)',
          '.live-room-app-download,.room-bg-activity,.activity-entry,.activity-banner,.room-activity-entry,.live-room-banner',
        ],
        // 横幅与穿插在直播卡之间的活动轮播，保留主播放器和直播推荐。
        carousel: [
          'main .yl-skeleton:has(> .group.bg-tv-bg > ul .banner-dot):not(:has(video,iframe,.main-player))',
          '.v2-main-scroll main .yl-skeleton > .flex.flex-wrap > div:has(> div > .swiper.shadow-card .swiper-slide img[alt]):not(:has(a.group,video,iframe,.main-player))',
        ],
        carouselStyle:
          liveGrid +
          '{column-gap:14px!important}' +
          liveGrid +
          ' > div{margin-right:0!important}' +
          '.h-screen > .yl-skeleton.py-16px:has(> nav.flex-nowrap):has(+ div > .v2-main-scroll){padding-block:6px!important}' +
          '.v2-main-scroll main > .mt-22px:has(.swiper.shadow-card){margin-top:0!important}',
        send: [
          paidPair + ' > :is(.left-part,.right-part)',
          '.shortcuts-ctnr .shortcut-item:has(.item-icon-recharge)',
          '#gift-control-vm,.gift-control-section,.gift-control-panel,#gift-menu-vm,.gift-menu-root',
          '.gift-wish-card-root,[data-upgrade-intro="giftSender"],.z-gift-sender-panel',
          '#web-player-controller-wrap-el .web-live-player-gift-icon-wrap,#super-chat-guide',
          '#fullscreen-container :is(.web-live-player-gift-panel-btn,.fullscreen-gift-panel-gift-button,.fullscreen-gift-btn-tip)',
          '#chat-control-panel-vm .icon-right-part > .super-chat',
          '.web-player-icon-gift,.gift-sender-panel,.gift-panel-recharge,.live-recharge-btn,.guard-purchase',
          '#head-info-vm :is(.guard-entry,.guard-btn,.fans-club-entry),#guard-popup',
          '.live-room-app :is(.guard-ent,.m-guard-ent,.recharge-guard-ent,.m-recharge-guard-ent,.guard-renew-btn,.gift-planet-entry,.gift-popup-guide-card-inner)',
        ],
        sendStyle:
          paidPair +
          '{background:none!important;border:none!important;cursor:default!important}' +
          paidPair +
          '::before{content:"已关注"!important;color:var(--text2,#9499a0)!important;font-size:12px!important;white-space:nowrap}' +
          '#fullscreen-container:has(> #gift-control-vm){grid-template-rows:minmax(0,1fr) 0!important} #fullscreen-container:has(> #gift-control-vm) > .player-section{height:100%!important;min-height:0!important}',
        effects: [
          '#gift-screen-animation-vm,.bilibili-live-player-video-gift,#gift-animation-cntr,#gift-animation-cntr2',
          '#my-dear-haruna-vm .super-gift-bubbles,#player-effect-vm .rhythm-storm,.gift-animation-container',
        ],
        gifts: [
          '.chat-item.gift-item,.chat-item.guard-buy,#penury-gift-msg,.penury-gift-msg,#lottery-gift-toast',
          '#aside-area-vm :is(.lottery-gift-toast,.lottery-gift-msg,.penury-gift-item,.guard-renew-msg)',
          '#chat-gift-bubble-vm,.chat-gift-bubble-vm,.bilibili-live-player-danmaku-gift',
          '#chat-items .chat-item:is([data-type="gift"],[data-type="guard_buy"])',
          '#chat-items .chat-item:has(.danmaku-advanced-effect-gift-icon,.danmaku-advanced-effect-gift-count):not(:has(.danmaku-item-right,.danmaku-content,.chat-item-text))',
          '#chat-items .chat-item.danmaku-item :is(.danmaku-advanced-effect-gift-icon,.danmaku-advanced-effect-gift-count)',
        ],
        extras: [
          '.live-room-app .anchor-team-sprint-bar:has(.anchor-team-sprint-bar__rocket,.anchor-team-sprint-bar__bonus)',
          '#rank-list-vm,#welcome-area-bottom-vm,#like-moment-animation-vm,.anchor-lottery-runtime,.gift-planet-runtime',
          '#head-info-vm #LiveRoomHotrankEntries,.live-room-app :is(.anchor-lottery-center-entry,.anchor-lottery-tour-entry,.popularity-gift-lottery)',
          '#room-background-vm,#head-info-vm :is(.activity-entry,.activity-gather-entry.activity-pendant,.hot-rank-entry,.rank-entry)',
        ],
        activityStyle:
          eventBackdrop +
          '{background:#1a1c21!important}' +
          eventLayer +
          '{order:-10!important;position:relative!important;z-index:2!important;margin-block:8px!important;background:#15171b!important}' +
          eventLayer +
          ' > .live-non-revenue-player{display:flex!important;flex-direction:column!important}' +
          eventLayer +
          ' .live-player-bg{order:-1!important;flex-shrink:0!important}' +
          eventLayer +
          ' .live-player-handle-bar.expandable{max-height:120px!important;overflow-y:auto!important}',
        extrasStyle: '#aside-area-vm .chat-history-panel{flex:1 1 auto!important;min-height:0!important}',
        quietChat: [
          '.chat-item:is(.welcome-msg,.guard-welcome,.top3-notice,.like-msg,.follow-msg),#welcome-area-bottom-vm,#brush-prompt',
        ],
        badges: [
          '#chat-items .chat-item :is(.group-medal-ctnr,.fans-medal-item-ctnr,.wealth-medal-ctnr,.title-label,.pilot-icon,.rank-icon,.vip-icon,.user-level,.guard-icon,.danmaku-advanced-effect-medal)',
          '#chat-items .chat-item.has-bubble .danmaku-item-left > br,.web-player-danmaku .bili-danmaku-x-dm > .bili-icon',
        ],
        badgesStyle:
          '#chat-items .chat-item:is(.danmaku-item,.wealth-bubble,.has-bubble){border-image:none!important;background:none!important;box-shadow:none!important} #chat-items .danmaku-item .danmaku-content{color:inherit!important;text-shadow:none!important}',
        allDanmu: ['.web-player-danmaku,.bilibili-live-player-video-danmaku,.danmaku-item-container'],
        immersion: [
          '#aside-area-vm,#sidebar-vm,#sections-vm,.aside-area-toggle-btn,.live-room-app .link-footer',
        ],
        immersionStyle: '.player-and-aside-area > #player-ctnr{width:100%!important;margin-right:0!important}',
        chatRoot: '#chat-items,.web-player-danmaku',
        row: '#chat-items .chat-item,.web-player-danmaku .bili-danmaku-x-dm',
        normal: '.danmaku-item-right,.danmaku-item-left,.danmaku-content,.chat-item-text',
        customRow(el) {
          if (el.matches('.gift-item,.guard-buy,[data-type="gift"],[data-type="guard_buy"]')) return 'gifts';
          if (el.matches('.welcome-msg,.guard-welcome,.top3-notice,.like-msg,.follow-msg')) return 'quietChat';
          if (
            el.matches('.danmaku-item,[data-danmaku],.bili-danmaku-x-dm') ||
            el.querySelector('.danmaku-item-right,.danmaku-content,.chat-item-text')
          )
            return 'normal';
          return '';
        },
      };
    }
    const card =
      '.feed-card,.video-list-item,.bili-video-card:not(.feed-card *,.video-list-item *),.bili-feed-card:not(.feed-card *),.spread-module';
    const adTag =
      '.bili-video-card__info--ad,.bili-video-card__info--creative-ad,.bili-video-card__info--ad-creative,.video-card-ad-small';
    const blocked = /该内容被(?:AdGuard[/／])?AdBlock类插件屏蔽/i;
    // 推荐流的广告占位使用临时类名和两行 CSS 伪元素。按占位文案识别本次页面生成的类，
    // 只让这些类匹配推荐网格的单张卡，不靠空白、加载时长或视频标题做判断。
    const ghostClasses = new Set();
    function inspectPlaceholderStyle(style) {
      if (kind !== 'home' || !style || style.nodeName !== 'STYLE' || !blocked.test(style.textContent)) return;
      let added = false;
      try {
        for (const rule of style.sheet?.cssRules || []) {
          if (!rule.selectorText || !blocked.test(rule.style?.content || '')) continue;
          for (const part of rule.selectorText.split(',')) {
            const name = part.trim().match(/^(\.[a-zA-Z_][\w-]{4,80})::?before$/)?.[1];
            if (!name || ghostClasses.has(name) || ghostClasses.size >= 32) continue;
            ghostClasses.add(name);
            added = true;
          }
        }
      } catch {}
      if (added && prefs.enabled && prefs.ads) setStyle(createCSS());
    }
    function ghostStyle() {
      if (!ghostClasses.size || kind !== 'home') return '';
      const cls = ':is(' + [...ghostClasses].join(',') + ')';
      const grid =
        ':is(.bili-feed4-layout,.recommended-container_floor-aside,.bili-feed4) .container > :is(div,li,article):not(.load-more-anchor,.recommended-swipe):not(:has(video,iframe,input,textarea))';
      return [grid + cls, grid + ':has(' + cls + ')'].join(',') + hideRule;
    }
    // 只复用浏览器的实时计算样式对象。每次重新读取 content，不缓存文案或判断结果。
    // 样式晚到、路由切换和节点复用时仍能纠正结果，移除的卡片可随节点一起回收。
    const pseudoStyles = new WeakMap();
    function hasBlockedPseudo(node) {
      let styles = pseudoStyles.get(node);
      if (!styles) {
        styles = { before: getComputedStyle(node, '::before'), after: null };
        pseudoStyles.set(node, styles);
      }
      if (blocked.test(styles.before.content)) return true;
      styles.after ||= getComputedStyle(node, '::after');
      return blocked.test(styles.after.content);
    }
    function checkCard(el) {
      if (
        el.closest('.recommended-swipe,.carousel-item,.carousel-area') ||
        el.querySelector('iframe,.carousel-item,.recommended-swipe')
      )
        return false;
      if (el.matches('.spread-module'))
        return /^(广告|推广|商业推广)$/.test(el.querySelector('.pic .promote')?.textContent.trim() || '');
      if (el.querySelector(adTag)) return true;
      for (const n of el.querySelectorAll('.bili-video-card__mask .bili-video-card__stats--text')) {
        if (/^(广告|推广)$/.test(n.textContent.trim())) return true;
      }
      // 有真实标题的普通推荐优先保留。未加载的骨架卡也不能凭空白判为广告。
      if (
        el.querySelector(
          'a[href*="/video/"] .bili-video-card__info--tit,.bili-video-card__info--tit a[href*="/video/"],a[href*="/bangumi/play/"]'
        )
      )
        return false;
      const text = el.textContent;
      if (text.includes('屏') && blocked.test(text.replace(/\s/g, ''))) return true;
      // 广告扩展拦截后，提示可能只存在于 ::before，textContent 读不到。
      if (hasBlockedPseudo(el)) return true;
      for (const part of el.querySelectorAll(
        ':scope > div,.bili-video-card,.bili-video-card > div,.bili-feed-card > div'
      )) {
        if (hasBlockedPseudo(part)) return true;
      }
      return false;
    }
    return {
      nav,
      navClean,
      navClass,
      card,
      checkCard,
      inspectPlaceholderStyle,
      ghostStyle,
      onApply(p) {
        if (kind === 'home' && p.enabled && p.ads)
          for (const sheet of document.querySelectorAll('style')) inspectPlaceholderStyle(sheet);
      },
      ads: [
        ...commonAds,
        '.video-card-ad-small,#slide_ad,.slide-ad-exp,.ad-report.strip-ad,.ad-report.ad-floor-exp',
        '.video-page-game-card-small,.game-card-ad,#banner_ad,.bili-dyn-item__ad,.bili-dyn-ad,.adblock-tips',
        '.bpx-player-toast-wrap .bpx-player-toast-item-ad,.bili-header__banner > :is(.banner-img,.banner-link,.taper-line,.header-banner__inner)',
        ':is(.feed-card,.bili-feed-card,.bili-video-card,.video-list-item):has(' + adTag + ')',
        '.adcard:has(> .fixed-card-inner > .palette-button-adcard picture.ad-img),.palette-button-wrap .fixed-card:has(> .palette-button-adcard.pop-ad)',
        '.bili-header a[href*="reward-activity-list-page"],.bili-header__channel a[href*="reward-activity-list-page"]',
      ],
      adsStyle:
        '.bili-header--large .bili-header__banner{height:64px!important;min-height:64px!important;max-height:64px!important;background:#354352!important}' +
        '.recommended-container_floor-aside > .container{grid-auto-flow:row dense!important;row-gap:26px!important}' +
        '.recommended-container_floor-aside > .container > :is(.feed-card,.bili-video-card,.load-more-anchor,.floor-single-card){margin-top:0!important}',
      send: [
        '.upinfo-btn-panel .new-charge-btn,.up-info__btn-panel .charge-btn,.up-info-container .up-charge-btn,.bpx-player-charging-wrap .bpx-player-charging-btn',
      ],
      extras: [
        '.video-page-special-card-small,.bili-header .trending,.bili-header .hot-search-list',
        '.video-resource-list > .video-resource-list__item:has(> .video-resource-card.activity-m-v1:only-child)',
        '.video-resource-list .video-resource-card.activity-m-v1,.video-container-v1 .activity-m-v1.has-tip .tip',
      ],
      carousel: ['.recommended-container_floor-aside .recommended-swipe,.bili-feed4-layout .recommended-swipe'],
      channels: ['.bili-feed4 .bili-header__channel'],
      recommend: [
        '.video-container-v1 .right-container .rcmd-tab,.video-container-v1 .recommend-list-v1,.bpx-player-ending-related',
      ],
      liveCards: [
        '.recommended-container_floor-aside :is(.feed-card,.floor-single-card):has(.living,.bili-live-card,.bili-video-card__info--live)',
      ],
      allDanmu: [
        '.bpx-player-row-dm-wrap,.bpx-player-video-area .bili-danmaku-x,.bpx-player-video-area .bas-danmaku',
      ],
      immersion: ['.video-container-v1 > .right-container,.bpx-player-ending-related'],
      immersionStyle:
        '.video-container-v1 > .left-container{max-width:100%!important;flex:1 1 auto!important;margin-right:0!important}',
    };
  }

  // ── 斗鱼 ──

  function douyuRules() {
    const gift =
      '.Barrage-giftname,.Barrage-gifticon,.Barrage-gifthits,.Barrage-giftbatchs,.Barrage-giftsp,.NormalGift-giftIcon,.ThirdGiftBarrage,.Barrage-propRedEnvelopeIcon,.WishGiftMsg,.Barrage-gift,.Barrage-giftIcon,.Barrage-giftNum,.Barrage-giftName,.Barrage-notice--giftBarrage';
    const regular = '.Barrage-content,.Barrage-nickName.is-colon,.Barrage-message--warning';
    const entry =
      '.Barrage-userEnter,.Barrage-EntranceIntroduce,.UserRideBanner,.EnterEffect,.BarrageNobleNotify';
    const eventRoom = 'main > #root:has(> .wm-general + [class*="playerWrap__"] #js-player-main)';
    const offers =
      '.GameRecommend-info a:is([href*="/topic/"],[href*="play.douyu.com/"],[href*="wan.douyu.com/"])';
    const mixed =
      '.layout-Customize .GameRecommend-container .dySlider:has(' +
      offers +
      '):has(.GameRecommend-info a[href*="www.douyu.com/"]:not([href*="/topic/"]))';
    return {
      ads: [
        '#js-room-top-banner,#js-player-asideTopSuspension,#js-room-activity,#js-layout-fixed-banner',
        '#js-layout-fixed-buff,#js-layout-fixed-right .IconCardAdBoundsBox,.ScreenBannerAd,.CoconutFantasyIslandTips',
        '.Barrage-chat-ad,.BarrageSuspendedBallAd,.Bottom-ad,.RechargeBigRewards,.AnchorUpTips',
        '#js-player-main :is(.PlayerSuspendedBallAd,.AIRealTimeSceneAd,.CaptureMomentAd,.WebGameAdEntry,.GuessGameAdContainer,.SignRoomAnchorAd)',
        '#js-player-barrage :is(.DeviceAdDanmu,.SignRoomAnchorAd),.Barrage-listItem:has(.DeviceAdDanmu)',
        '.layout-Customize .layout-Slider a:is(.is-advert,[href*="play.douyu.com/"],[href*="wan.douyu.com/gameCPS/"])',
        '.RoomText-list,.RoomText-icon,.XinghaiAd,.VideoAboveVivoAd,.ActivityQiyuGiftTips',
        // 停播后的独立广告层，保留播放器上的回放、推荐和重试控件。
        '#js-player-video-widgets .CloseVideoPlayerAd:has(.CVPlayer-link,.CVPlayer-skip)',
        '#recommend-view-container a[class*="wantBoBtn-"],#js-player-dialog .GamePropShopWebviewWrap',
        '.DropMenuList-ad,.DropPane-ad,.SignBaseComponent-sign-ad,.Header-download-wrap,.SysSign-Ad',
        '.liveNextActivityCommonPendant,#IconCardAdBounds,.room-top-banner-box,#actRandomEffectGiftBanner',
        '#js-header .ActEntry,#js-header .NextScheduleNavBg,#js-header .ScheduleNav',
        '.NavigationBar-tools a[href*="/client"],.NavigationBar-navigation>a[href*="play.douyu.com"]',
        '.Barrage-listItem:has(.Barrage-chat-ad,.Barrage-deviceAd,.SignChatAd-chat-ad-cls,.PubgGamePropShopBarrage)',
      ],
      send: [
        '[class*="anchorDetailPanel__"] [class*="activeEntranceContainer__"] > :is([class*="giftEntery__"],[class*="giftEntry__"],[class*="fansClubEntry__"])',
        '#js-player-main :is(.GiftVotePendant,.GiftExpandPanel,.GiftSliderPanel,.InteractiveToolGift,.MultiRoomsSendGift,.FudaiGiftPanel)',
        '#js-giftList-area,.ToolbarGiftArea,.InteractABAd-recharge,#js-backpack-enter,.GiftInfoPanel,.InteractiveGiftPanel',
        '#giftNamingEnter,[id^="liveActivityGiftHallEnter"],.ToolbarGiftCard,.GiftPanel,.DiamondsFansEnter',
        '#js-player-toolbar:has(#js-giftList-area,.ToolbarGiftArea,.PlayerToolbar):not(:has(video,#js-player-controlbar,textarea,[contenteditable="true"]))',
        '.layout-Player-toolbar:has(.PlayerToolbar):not(:has(video,#js-player-controlbar,textarea))',
      ],
      sendStyle:
        '[class*="stage__"]:has(> #js-player-main #js-player-toolbar #js-giftList-area):not(:has(#js-player-toolbar :is(video,#js-player-controlbar,textarea,[contenteditable="true"]))){--stage-interactive-height:0px!important}',
      effects: [
        '.GiftEffect-container,.GiftEffect-box,.GiftSvgaContainer,#GiftSvgaPlayer-box,.GiftSvgaPlayer,.ComboFireworks',
        '.EffectPlayerDom-svgaPlayer,.EffectPlayerDom-vapPlayer,.AsideEffectPlayerDom,.DiamondsFansSvgaPlayerDom',
        '#js-player-effect:not(:has(#js-player-controlbar,#js-player-video)),.layout-Player-effect:not(:has(#js-player-video,#js-player-controlbar))',
        '#ConfigEffectSvgaPlayer,#ConfigEffectSvgaPlayerAside,#douyu_room_normal_player_danmuEffect,.DanmuEffectBC',
        '#js-player-dialog :is(.SuperFansSvgaContainer,.LuckyStarSvgaContainer,.CarnivalUserBoxWrap)',
        '#js-player-dialog :is(.MMSvgaBaseContainer,.ConfigEffect-player),#js-player-barrage .SvgaConfigEffect',
        '#js-player-barrage :is(#js-spine-player,.mp4EffctPlayer,#js-svgaV1-player)',
      ],
      gifts: [
        '#js-aside-gift-barrage-banner,.NewGiftBarrageBanner,.VideoBarrageGiftBannerList,.ThirdGiftBarrage,.WishGiftMsg',
        '.Barrage-listItem:has(' + gift + ')',
        '#douyu_room_normal_player_danmuDom .gift-broadcast',
      ],
      extras: [
        // 分区推荐同时包含直播和礼包。仅移除活动幻灯片，保留直播链接。
        mixed + ' > .dySliderInner > .sliderItem:has(' + offers + ')',
        mixed + ' :is(.dySliderArrow,.dySliderFocusList)',
        // 头像悬浮卡的资料、关注、私信、视频及动态入口与下方付费区分开。
        '[class*="anchorDetailPanel__"] [class*="advancedInfoContainer__"]:has(> :is([class*="dfansInfo__"],[class*="LevelInfo__"]))',
        '[class*="anchorDetailPanel__"] [class*="activeEntranceContainer__"] > :is([class*="achievementEntry__"],[class*="pkLevelEntry__"],[class*="anchorCampEntry__"])',
        '#js-player-above-controller :is(.GuessGameMiniPanel-wrapper,.GuessGameMiniPanelB-wrapper),.bc-wrapper > .wmTaskV3',
        '#js-player-main :is(.AnchorDrawLotteryGuide,.AnchorTaskReminder,.GiftRebatesBanner,.BannerPKGiftTask,.HighEnergyBarrageEntrance,.HighEnergyBarrageEntranceTips)',
        '#js-player-asideMain :is(.BarrageVoteEntry,.HighEnergyBarrageEntrance,.HighEnergyBarrageEntranceTips,.DiamondFansAIGiftPush,.DiamondsFansOutreachPopup,.DiamondsFansNameplateOutreachPopup,.FansBadgeDiscountBanner)',
        // 榜单和弹幕是并列的 flex 子项，隐藏榜单即可让聊天列表自然展开。
        '#js-player-asideMain .layout-Player-rank,#js-player-asideMain .layout-Player-rankAll,.ChatRank,.ChatRankWeek',
        '#js-player-main [class*="activeContainer__"]:has([class*="activeBar__"])',
        // 赛事房的评分卡和选主队按钮独立于赛事视频、比分与聊天输入框。
        '#js-layout-fixed-right :is(.MatchCard-box,.MatchCard-box-content,.MatchCardCarousel)',
        '.layout-Player-chat .ChatSpeak > :is(.MatchSystemV2Enter,.MatchSystemMedalPanel-container)',
        '.layout-Player-chat .ChatToolBar :is(.ChatRoleBarrage,.MatchSystemChatFansBarrage,.Horn4Category,.ChatNobleBarrage,.ChatFansBarrage,.ChatHigherBarrage,.ChatBarrageCollect,.ChatAchievement)',
        '.AnchorDrawLottery,.PopularBarrage,.AiLiveSummaryBarrage,.Barrage-listItem:has(.AiLiveSummaryBarrage)',
        '#js-player-video-widgets [class*="ai-highlight-"],#js-player-controlbar [class*="aiHighlightEntry-"]',
        // 广播、喇叭与普通滚动弹幕分层。保留 .danmuItem-*.scroll-* 和原生弹幕按钮。
        '#js-player-video-widgets :is([class*="broadcastDiv-"],[class*="ordinaryBcBox-"],[class*="cateHornBox-"],[class*="customBc-"])',
        '.DanmuEffectDom :is(.ConfigBroadcast,.ConfigFansHomeBroadcast,.ActSuperFansBroadcast,.DrawStartBroadcast,.RandomPKBroadcast,.PKDrainageBroadcast,.GuessStartBroadcast)',
        '#js-player-dialog :is(.AnchorUpDialog,.LittleLuckyV2),#js-player-barrage .BarrageBanner',
      ],
      extrasStyle:
        mixed +
        ' > .dySliderInner{left:0!important;width:100%!important;transform:none!important;transition:none!important;overflow:auto hidden!important}' +
        mixed +
        ' > .dySliderInner > .sliderItem{width:100%!important}' +
        '#js-player-main [class*="title__"][class*="info__"],#js-player-asideMain .layout-Player-chat .Chat{background-image:none!important;background-color:var(--front-background-color,#fff)!important} #js-player-asideMain .layout-Player-barrageStage{flex:1 1 0%!important;min-height:0!important}',
      quietChat: [
        entry,
        '.Barrage-listItem:has(' + entry + '),.UserRideBanner-svga,.Barrage-userEnter--diamond',
      ],
      badges: [
        '#js-player-barrage .Barrage-listItem :is(.js-user-level,.UserLevel,.FansMedalWrap,dy-fan-medal,.Barrage-noble,.Barrage-nobleImg,.Barrage-luckystarIcon,.Barrage-superLikeIcon,.Barrage-backgroundIcon,.Barrage-roomVipIcon,.Barrage-honor,.Barrage-luckyStar)',
        '#js-player-main [class*="anchorLevelBox__"],.ChatSpeak .FansMedalPanel-container',
        'a[class*="livingMask__"] [class*="coreMaskTitleContainer__"],.NavigationBar-navigation .NavigationBar-navigation-newBadge',
        '.DyLiveListCover-cover .DyLiveCoreMask-coreMaskTitleContainer,.DyLiveCardTitle-cardSubTitle .DyLiveCardTitle-lazyTag:not(:has(a))',
      ],
      badgesStyle:
        '#js-player-barrage .Barrage-listItem .Barrage-content{color:var(--text-color,inherit)!important;text-shadow:none!important} #js-player-barrage .Barrage-nickName{background-image:none!important;text-shadow:none!important} #js-player-asideMain .ChatSpeak .ChatSend{flex:1 1 auto!important;min-width:0!important}',
      aux: [
        '.ChatToolBar .ChatToolBar__left :is(.EnergyBarrageIcon,[title="高能弹幕"],[aria-label="高能弹幕"])',
        '#js-room-snapbar > .snapbar-menu-item[title="发布动态"],.ListHeader-extra .ListHeader-hot-video',
      ],
      navClean: [
        '#js-header .Header-taskentry-wrap,#js-header .Header-broadcast-wrap,#js-header .Header-createcenter-wrap',
        '#js-header .Header-menu>li:has(a[href*="play.douyu.com"]),#js-header .Header-menu-linkNew',
        '[class*="elevatorItem__"]:has(> a[class*="elevatorItemHolder__"]:is([href*="/client"],[href*="/pages/streamingtools"],[href*="play.douyu.com"]))',
        '.NavigationBar-navigation-drop:has(.NavigationBar-navigation-match),.NavigationBar-tools a[href*="/special/guide/anchor"]',
      ],
      // 只调整活动页的视觉顺序，原活动、赛程和主播内容仍可在播放器下方访问。
      activity: [
        '[class*="playerWrap__"] > :is([class*="playerBackground__"],[class*="playerBackgroundBlur__"]):empty',
        eventRoom + ' > .bc-wrapper:has(> .LadderNav)',
      ],
      activityStyle:
        eventRoom +
        '{display:flex!important;flex-direction:column!important;align-items:stretch!important;margin-top:0!important}' +
        eventRoom +
        ' > [class*="playerWrap__"]{order:-1!important;min-width:100%!important;width:100%!important;box-sizing:border-box!important;align-self:stretch!important;flex:none!important}' +
        eventRoom +
        ' > .wm-general:has(+ [class*="playerWrap__"]){margin-top:0!important}',
      carousel: [
        '.layout-Customize > .layout-Slider:has(.layout-Slider-nav):not(:has(video,iframe,#js-player-main))',
      ],
      carouselStyle:
        '.layout-Customize:has(> .layout-Slider .layout-Slider-nav):not(:has(video,iframe,#js-player-main)){padding-top:0!important}',
      // 广告和直播共用卡片样式。仅识别封面上平台的广告标识，忽略标题、昵称及分类。
      card: 'div[class^="card__"]',
      checkCard(el) {
        const flag = el.querySelector('[class*="cardTypeContainer__"] [class*="cardTypeLabel__"]');
        return (
          !!flag &&
          /^(广告|推广)$/.test(flag.textContent.trim()) &&
          !el.querySelector('video,iframe,textarea,[contenteditable=true]')
        );
      },
      navCleanStyle:
        '.NavigationBar-navigation-newLabel::after,.NavigationBar-navigation-newLabel::before{display:none!important}',
      immersion: [
        '[class*="stage__"] > [class*="sidebar__"]:has(#js-player-asideMain)',
        '#js-room-snapbar,#js-bottom-left,#yuba-bottom-region',
      ],
      immersionStyle:
        '[class*="stage__"]:has(> #js-player-main) > #js-player-main{margin-right:0!important} [class*="stage__"]:has(> #js-player-main){--stage-sidebar-width:0px!important}',
      allDanmu: [
        '.DanmuEffectDom,#js-player-video-widgets [class^="danmu-"],#js-player-video-case [class^="danmuItem-"]',
      ],
      row: '#js-barrage-list > li,#js-barrage-extendList > li,.Barrage-listItem,#douyu_room_normal_player_danmuDom .ani-broadcast',
      normal: regular,
      nav: '#js-header :is(a,button,[role="button"]),.NavigationBar-tools a,.NavigationBar-navigation>a',
      chatRoot: '#js-player-barrage,#js-barrage-list,#js-barrage-extendList,#douyu_room_normal_player_danmuDom',
      customRow(el) {
        if (el.querySelector(gift)) return 'gifts';
        if (el.querySelector(regular)) return 'normal';
        if (el.querySelector(entry)) return 'quietChat';
        const t = (el.textContent || '').trim();
        if (t.length > 130 || /[：:]/.test(t)) return '';
        if (/^.{0,36}(?:赠送给主播|送给全麦|送出了?).{1,24}(?:[×xX*]\s*\d+|\d+连击)$/.test(t)) return 'gifts';
        if (/直播间(?:内)?掉落.{0,25}宝箱|(?:宝箱|红包).{0,12}(快来|前往)领取/.test(t)) return 'quietChat';
        return '';
      },
    };
  }

  // ── 抖音 ──

  function douyinRules() {
    const chatRoot = '#chatroom,.webcast-chatroom,[data-e2e="live-chatroom"],[data-e2e="chatroom"]';
    const row =
      '.webcast-chatroom___item,.webcast-chatroom___item_new,[data-e2e="live-chat-item"],#chatroom [data-e2e="chat-item"],#chatroom [data-e2e="chat-message"],#chatroom [role="listitem"],xg-danmu > div';
    const normal =
      '.webcast-chatroom___content-with-emoji-text,.webcast-chatroom___content-with-emoji-emoji,.webcast-chatroom___chat-message,.webcast-chatroom__chat-message,.bcast-chatroom__chat-message,[data-e2e="chat-content"],[data-message-type="chat"]';
    const giftMsg =
      '.webcast-chatroom___gift-message,[data-e2e="gift-message"],[data-e2e="live-gift-message"],:is(' +
      chatRoot +
      ',xg-danmu) :is([data-message-type="gift"],[data-type="gift"])';
    const display =
      '.webcast-chatroom___display-text,[data-e2e="gift-icon"],[class*="gift-icon"],img[src*="/gift/"],img[src*="gift_"]';
    const forbidden =
      'video,audio,iframe,input,textarea,[contenteditable="true"],[role="textbox"],xg-controls,[role="alert"],.emoji-panel-wrapper,.webcast-chatroom___input-container';
    const rankHead =
      '#chatroom > div > div:has(> div > [data-e2e="live-room-audience"]):not(:has(.webcast-chatroom,textarea,[contenteditable="true"]))';
    const text = (s) => (s || '').replace(/[\s\u200b-\u200f\ufeff]/gu, '');
    const verb = '(?:送出了?|赠送了?|送给主播|送了主播)';
    const count = '[xX×✕*]\\d{1,8}';
    const giftLine = new RegExp('^(?:[^:：]{1,42}[:：])?' + verb + '[^:：？?!！。]{0,28}' + count + '$', 'u');
    const giftWithIcon = new RegExp(
      '^[^:：？?!！。]{0,42}[:：]?' + verb + '[^:：？?!！。]{0,28}' + count + '$',
      'u'
    );
    const notice = /^(?:[^:：]{1,42}[:：]?)?(?:(?:加入|进入)了?直播间|为主播点赞了?|关注了主播|加入了粉丝团)$/u;
    const giftPart = giftMsg + ',.webcast-chatroom___gift-send';
    const noticeOnly = /^(?:(?:加入|进入)了?直播间|为主播点赞了?|关注了主播|加入了粉丝团)$/u;
    function customRow(el) {
      return classifyRow(el, el.textContent);
    }
    function classifyRow(el, raw, line) {
      if (el.matches(giftMsg)) return 'gifts';
      // 用户发言区里的“送出礼物”不作为系统消息。新版礼物文案常与用户昵称用冒号分隔。
      if (!raw || raw.length > 150 || el.matches(normal) || el.querySelector(normal)) return 'normal';
      if (el.closest(forbidden) || el.querySelector(forbidden)) return 'normal';
      const t = line ?? text(raw);
      if (/谨防|诈骗|安全提醒|理性消费|未成年人/.test(t)) return 'normal';
      const known = el.matches(row);
      if (known && el.querySelector(giftPart)) return 'gifts';
      if (
        giftLine.test(t) ||
        (known &&
          /^[^:：？?!！。]{1,32}送出[^:：？?!！。]{1,24}[×xX]\d{1,6}$/u.test(t) &&
          !/谁|刚才|我说/.test(t))
      )
        return 'gifts';
      const signal = el.matches(display) || !!el.querySelector(display);
      if (signal && giftWithIcon.test(t)) return 'gifts';
      if (
        signal &&
        /^(?:[^:：？?!！。]{0,42}[:：]?)?(?:送出了?|赠送了?|送给主播)[^:：？?!！。]{0,25}$/u.test(t)
      )
        return 'gifts';
      if (/^[^:：]{1,45}为主播加了[0-9]+分$/u.test(t) || /^[^:：]{1,42}等[0-9]+人在说.{1,76}$/u.test(t))
        return 'quietChat';
      // “来了”也是常见发言。只识别无冒号、昵称与后缀分开的进场提示。
      if (
        /^[^:：？?!！。]{1,42}来了$/u.test(t) &&
        (/\S\s+来了\s*$/u.test(raw) ||
          el.querySelector('.webcast-chatroom___nickname,.webcast-chatroom___social-message') ||
          (el.childNodes.length > 1 && text(el.lastChild?.textContent) === '来了'))
      )
        return 'quietChat';
      if (notice.test(t) && (!/[:：]/.test(t) || signal || /[:：]为主播点赞了$/.test(t))) return 'quietChat';
      return 'normal';
    }
    function dynamicRow(node) {
      const leaf = node.nodeType === 1 ? node : node.parentElement;
      if (!leaf || leaf.closest(forbidden)) return null;
      const root = leaf.closest('.webcast-chatroom___list,.webcast-chatroom___items,' + chatRoot);
      if (!root) return null;
      const known = leaf.closest(row);
      if (known && known !== root && root.contains(known)) return known;
      if (leaf.closest(normal)) return null;
      // 哈希类名常变。沿命中的文本节点向上查找单条消息，遇到聊天列表或相邻消息立即停止。
      let best = null,
        bestLine = '';
      for (let e = leaf, i = 0; e && e !== root && i < 10; e = e.parentElement, i++) {
        if (e.matches('[role="list"],[role="log"]') || e.childElementCount > 14) break;
        const raw = e.textContent;
        if (raw.length > 150) break;
        const line = text(raw);
        if (/[:：].*[:：]/.test(line)) break;
        if (
          best &&
          (line === bestLine ||
            (!/[:：]/.test(line) &&
              !(
                best.matches('span') &&
                e.childElementCount <= 3 &&
                e.lastElementChild === best &&
                noticeOnly.test(bestLine)
              )))
        )
          break;
        if (e.querySelector(row) || e.querySelector(normal)) break;
        const kind = classifyRow(e, raw, line);
        if (kind === 'normal') {
          if (best && /[:：]/.test(line) && best.matches('span')) return null;
          if (best) break;
          continue;
        }
        best = e;
        bestLine = line;
        if (/[:：]/.test(line) || e.querySelector('.webcast-chatroom___nickname') || e.parentElement === root)
          break;
        if (kind === 'quietChat' && !noticeOnly.test(line)) {
          if (e.matches('span') && e.parentElement !== root && /[:：]/.test(e.parentElement.textContent))
            return null;
          break;
        }
      }
      if (
        best?.matches('span') &&
        best.parentElement?.parentElement === root &&
        best.parentElement.childElementCount === 1 &&
        !best.parentElement.matches('[role=list],[role=log],.webcast-chatroom___list') &&
        text(best.parentElement.textContent) === bestLine
      )
        return best.parentElement;
      return best;
    }
    // 抖音将礼物和普通滚屏绘制在同一画布。用播放器已有的独立设置，保留弹幕总开关。
    const report = new Map();
    const iconIds = ['danmaku-setting-icon', 'gift-setting'];
    const nativeIcons = () =>
      iconIds.map((id) =>
        document.querySelector(
          '.douyin-player [data-e2e="' + id + '"],[data-e2e="living-container"] [data-e2e="' + id + '"]'
        )
      );
    const pending = () => [...report.values()].includes('未确认');
    const routeKey = () => location.pathname + location.search;
    let active = null,
      lastRun = 0,
      identified = [],
      interrupted = false;
    const currentTask = (task) => active === task && !document.hidden && task.route === routeKey();
    // 同步为串行任务，任一时刻至多一个定时器、一个由脚本打开的浮层。
    function cancelSync() {
      const task = active;
      if (!task) return;
      active = null;
      task.cancelWait?.();
      task.release?.();
    }
    function onSuspend() {
      if (active) interrupted = true;
      cancelSync();
    }
    function onResume(p) {
      if (
        !p.enabled ||
        !p.native ||
        kind !== 'live' ||
        host !== 'live.douyin.com' ||
        !report.size ||
        active ||
        document.hidden
      )
        return;
      if (interrupted) {
        onApply(p);
        return;
      }
      const icons = nativeIcons();
      if (icons.some((el, i) => el && el !== identified[i]) || (pending() && Date.now() - lastRun > 60000)) {
        onApply(p);
      }
    }
    function wait(task, ms) {
      if (!currentTask(task)) return Promise.resolve();
      return new Promise((resolve) => {
        const done = () => {
          task.cancelWait = null;
          resolve();
        };
        const timer = setTimeout(done, ms);
        task.cancelWait = () => {
          clearTimeout(timer);
          done();
        };
      });
    }
    function readOption(panel, title, key) {
      const label = [...panel.querySelectorAll('span')].find((e) => e.textContent.trim() === title);
      const wrap = label?.nextElementSibling;
      if (
        !wrap ||
        wrap.childElementCount !== 1 ||
        wrap.textContent.trim() ||
        (key && wrap.dataset.e2e !== key) ||
        (!key && wrap.hasAttribute('data-e2e')) ||
        wrap.closest('a,button,[role="button"],[data-e2e="gift-btn"]')
      )
        return;
      const rail = wrap.firstElementChild,
        knob = rail.firstElementChild;
      if (
        !knob ||
        rail.childElementCount !== 1 ||
        knob.childElementCount ||
        !rail.matches('div') ||
        !knob.matches('div')
      )
        return;
      const c = getComputedStyle(rail),
        k = getComputedStyle(knob);
      const w = parseFloat(c.width),
        d = parseFloat(k.width);
      if (!(w >= 25 && w <= 42 && d > 9 && d < w * 0.6)) return;
      // 同时核实滑块位置和开关颜色。状态未知、过渡动画中或改版时，均不操作。
      const offset = k.transform === 'none' ? 0 : new DOMMatrixReadOnly(k.transform).m41;
      const rgb = c.backgroundColor.match(/[\d.]+/g)?.map(Number);
      if (!rgb || rgb.length < 3) return;
      if (offset > w * 0.28 && rgb[0] > 215 && rgb[1] < 100 && rgb[2] < 155) return { rail, on: true };
      if (offset === 0 && rgb[0] === rgb[1] && rgb[1] === rgb[2] && (rgb[3] || 1) < 0.85)
        return { rail, on: false };
    }
    async function playerOptions(index, settings, task) {
      const icon = identified[index];
      const panel = icon?.parentElement;
      if (!panel?.isConnected || panel.matches(':hover') || panel.children.length !== 1) return;
      const hover = (on) =>
        icon.dispatchEvent(
          new MouseEvent(on ? 'mouseover' : 'mouseout', { bubbles: true, relatedTarget: document.body })
        );
      const ready = () =>
        currentTask(task) && panel.isConnected && icon.parentElement === panel && !panel.matches(':hover');
      task.release = () => {
        task.release = null;
        try {
          if (icon.isConnected && icon.parentElement === panel && !panel.matches(':hover')) hover(false);
        } finally {
          panel.removeAttribute('data-qv-sync');
        }
      };
      try {
        panel.setAttribute('data-qv-sync', '');
        hover(true);
        await wait(task, 390);
        for (const [title, key, wanted] of settings) {
          if (!ready()) return;
          if (index === 0 && !panel.querySelector('[data-e2e="danmaku-switch"]')) return;
          const state = readOption(panel, title, key);
          if (!state) continue;
          let result = state;
          if (state.on !== wanted) {
            // 仅调整这三个独立选项，绝不点击礼物、充值、确认或弹幕总开关。
            state.rail.click();
            await wait(task, 420);
            if (!ready()) return;
            result = readOption(panel, title, key);
          }
          if (result) report.set(title, result.on ? '已开启' : '已关闭');
        }
      } catch {
      } finally {
        task.release?.();
      }
    }
    function onApply(p) {
      const enabled = p.enabled && p.native && host === 'live.douyin.com' && kind === 'live';
      const flags = (p.gifts ? 1 : 0) | (p.effects ? 2 : 0) | (p.send ? 4 : 0);
      if (enabled && active && active.flags === flags && currentTask(active)) return;
      cancelSync();
      interrupted = false;
      identified = [];
      lastRun = Date.now();
      report.clear();
      if (!enabled || !flags) return;
      const a = [],
        b = [];
      if (p.gifts) a.push(['送礼信息', '', false]);
      if (p.effects) b.push(['屏蔽礼物特效', 'effect-switch', true]);
      if (p.send) b.push(['快捷键送礼', 'gift-shortcut-key-switch', false]);
      for (const [title] of [...a, ...b]) report.set(title, '未确认');
      if (document.hidden) {
        interrupted = true;
        return;
      }
      const task = (active = { flags, route: routeKey() });
      const groups = [a, b];
      (async () => {
        for (const delay of [1450, 1800, 3400, 6500, 12000]) {
          await wait(task, delay);
          if (!currentTask(task)) return;
          identified = nativeIcons();
          for (const [i, items] of groups.entries()) {
            const todo = items.filter(([name]) => report.get(name) === '未确认');
            if (todo.length) await playerOptions(i, todo, task);
            if (!currentTask(task)) return;
          }
          if (!pending()) return;
        }
      })()
        .catch(() => {})
        .finally(() => {
          if (active === task) active = null;
        });
    }
    const menu = '#douyin-header-menuCt pace-island > div > div';
    const download = '[data-e2e="douyin-navigation"] > div > div';
    const promoArea =
      ':is(#douyin-header,#douyin-header-menuCt,#douyin-navigation,[data-e2e="douyin-navigation"],footer[data-e2e="page-footer"])';
    // 悬浮下载条及搜索热榜在聚焦或滚动后单独挂载。保留搜索栏、历史、联想、提示和实际结果。
    const safeBlock =
      ':not([role="alert"],[role="status"],[contenteditable="true"]):not(:has(video,audio,input,textarea,xg-controls,[contenteditable="true"],[role="alert"],[role="status"],[data-e2e="search-history-container"],[data-e2e="search-guess-container"],[data-e2e="searchbar-input"]))';
    return {
      chatRoot,
      row,
      normal,
      customRow,
      dynamicRow,
      onApply,
      onSuspend,
      onResume,
      report,
      nativeStyle:
        '[data-qv-sync] > div:not([data-e2e]){visibility:hidden!important;pointer-events:none!important}',
      nav: [
        menu,
        download,
        '#douyin-header :is(a,button,[role="button"])',
        '[data-e2e="douyin-navigation"] :is(a,button,[role="button"])',
        'div:has(+ [data-e2e="search-hot-container"])',
        '#douyin-header-menuCt [data-e2e="something-button"],#room_info_bar .__leftContainer > :is(div,button,span)',
        '#room_info_bar :is([role="button"],button,a)',
      ].join(','),
      navClass(el) {
        const t = text(el.textContent);
        if (t === '抖音热点' && el.nextElementSibling?.matches('[data-e2e="search-hot-container"]'))
          return 'extras';
        if (el.closest('#room_info_bar')) {
          if (
            el.matches('[data-e2e="live-followbutton"],[data-e2e="rooom-info-bar-anchor"]') ||
            el.querySelector('[data-e2e="live-followbutton"],[data-e2e="live-room-nickname"]')
          )
            return '';
          const iconNum =
            el.matches('button:not([data-e2e])') && el.querySelector(':scope > :is(svg,img) + span');
          if (
            iconNum &&
            /^(?:\+|\d{1,3})?$/.test(text(iconNum.textContent)) &&
            /加粉丝团|粉丝团|点亮|今日任务/.test(t)
          )
            return 'send';
          if (
            /^(?:\d{0,4}(?:钻石点亮|粉丝团|钻石加入|抖币点亮)(?:加会员)?|加会员|加入会员|开通会员|\+?加(?:入)?粉丝团|点亮粉丝团|充值|送礼)$/u.test(
              t
            )
          )
            return 'send';
          return '';
        }
        if (/^(?:充钻石|钻石充值|充值|充值抖币|充抖币)$/u.test(t)) return 'send';
        if (
          /^(?:NEW)?(?:下载抖音精选|下载抖音(?:电脑版|客户端|APP)?|下载电脑客户端|下载客户端|客户端|抖音客户端|壁纸|抖音电商|广告投放|下载电脑版)(?:NEW)?$/iu.test(
            t
          )
        )
          return 'ads';
        return '';
      },
      ads: [
        '#douyin-web-download-guide-container,a[download*="douyin-downloader"],#douyin-navigation [data-e2e="download-btn"],#douyin-header [data-e2e="download-btn"]',
        promoArea +
          ' a:is([href*="/download/pc/"],[href*="/downloadpage/pc"],[href^="https://www.oceanengine.com/resource/douyin"],[href^="https://mix.jinritemai.com/falcon/mix_page/"])',
        'div:has(> div + [data-e2e="download-container"] + div)' + safeBlock,
        '[data-e2e="ad-cta"],[data-e2e="ad-button"],[data-e2e="exhibition-banner"],[data-e2e="product-card"]',
        '[data-e2e="yellowCart-container"],.xgplayer-shop-anchor,[data-e2e="video-cart-entry"],[data-e2e="shop-anchor"]',
        '#EcmoCardLayout:not(:has(video,xg-controls))',
      ],
      send: [
        '#room_info_bar .__leftContainer .NW4SLijE:has(> button span.LcLTzrtP):not(:has([data-e2e="live-followbutton"]))',
        '#live-gift-panel,#live-gift-panel-right,[data-e2e="giftItem-wrap"],[data-e2e="gift-honor-level-trigger"],[data-e2e="gift-recipient-bar-trigger"]',
        '#giftPanelEntrance,[data-e2e="gifts-container"],[data-e2e="gifts-switch"],[data-e2e="__right_gift_panel__"]',
        '[data-e2e="gift-btn"],[data-e2e="recharge-btn"],.gift_item_gift_bar,#GiftMenuLayout,.vip-emoji-panel-wrapper > .vip-emoji-subscribe',
        '#room_info_bar :is([data-e2e="fan-club"],[data-e2e="live-fansclub"],[data-e2e="live-fansclub-button"],[data-e2e="member-btn"])',
        '#BottomLayout:has([data-e2e="gifts-container"],#giftPanelEntrance,.gitBarOptimizeEnabled):not(:has(video,xg-controls,textarea,[contenteditable="true"],[data-e2e="gift-setting"]))',
      ],
      effects: [
        '#GiftTrayLayout,#GiftEffectLayout,div[id^="gift_effect_bg_"],.GiftEffectPlugin,.GiftTrayPlugin',
      ],
      gifts: [giftMsg],
      extras: [
        '.redpacket-short-touch-big,.redpacket-short-touch',
        '[data-e2e="search-hot-container"]' + safeBlock,
        '[data-e2e="chat-room-rank-entrance"],[data-e2e="live-rank-container"]' + safeBlock,
        '#room_info_bar > div:has(> :is([data-e2e="hour-rank-entrance"],[data-e2e="game-rank-entrance"],[data-e2e="exhibition-banner"])):not(:has([data-e2e="live-followbutton"],[data-e2e="fullscreen-back"],[data-e2e="live-room-nickname"]))',
        '[data-e2e="hour-rank-entrance"],[data-e2e="game-rank-entrance"],#LikeLayout,#ShortTouchLayout',
        rankHead + ' > div:not(:has([data-e2e="live-room-audience"]))' + safeBlock,
      ],
      extrasStyle:
        rankHead +
        '{min-height:0!important;height:auto!important;flex:0 0 auto!important;padding-bottom:4px!important}' +
        rankHead +
        ' + div{min-height:0!important;height:auto!important;flex:1 1 0!important}',
      allDanmu: ['#DanmakuLayout,xg-danmu.xgplayer-danmu,.CanvasDanmakuPlugin'],
      navClean: ['#douyin-navigation a[href*="douyin.com/mall"],#douyin-header [data-e2e="wallpaper-entry"]'],
      quietChat: [
        '.webcast-chatroom___enter-message,.webcast-chatroom___like-message,#chatroom [data-message-type="member"],#chatroom [data-message-type="like"]',
      ],
      badges: [
        '.webcast-chatroom___fansclub-normal-badge,.webcast-chatroom___badge,.webcast-chatroom___badge-item,.webcast-chatroom___ponit-nine-badge,.webcast-chatroom___fans_club_name_wrap,.webcast-chatroom___fans_club_name',
        '#chatroom [data-e2e="user-badge"],#chatroom [data-e2e="fans-badge"],#chatroom img:is([src*="level_badge"],[src*="fans_badge"],[src*="grade_level"],[src*="fansclub_badge"]):not(.webcast-chatroom___content-with-emoji-emoji)',
      ],
      immersion: [
        '#RightBackgroundLayout:has(#chatroom):not(:has(video,xg-controls)),#chatroom:not(:has(video,xg-controls))',
      ],
      immersionStyle:
        '#ContainerBackgroundLayout:has(#chatroom) > #LeftBackgroundLayout{width:100%!important;max-width:100%!important;flex:1 1 auto!important}',
    };
  }

  // ── 虎牙 ──

  function huyaRules() {
    // 只触发虎牙播放器自己的“跳过”。不点付费免广告、反馈项或主播的自定义按钮。
    const skipped = new WeakSet();
    const skipSel = '#liveRoomObj #videoContainer > .pre-ab-new-wrap .ab-skip-group > div.ab-skip';
    const report = new Map();
    function skipIfReady(node) {
      if (
        !prefs.enabled ||
        !prefs.ads ||
        kind !== 'live' ||
        document.hidden ||
        !node.isConnected ||
        !node.matches(skipSel) ||
        skipped.has(node) ||
        node.childElementCount ||
        node.textContent.trim() !== '跳过' ||
        node.closest('a,button,[inert],[disabled],[aria-disabled="true"]')
      )
        return;
      const r = node.getBoundingClientRect();
      if (
        r.width < 15 ||
        r.width > 180 ||
        r.height < 10 ||
        r.height > 70 ||
        getComputedStyle(node).visibility !== 'visible' ||
        getComputedStyle(node).pointerEvents === 'none' ||
        document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== node
      )
        return;
      skipped.add(node);
      node.click();
      report.set('虎牙片头', '已点跳过');
    }
    let pending;
    function scheduleSkip() {
      if (pending || document.hidden) return;
      pending = setTimeout(() => {
        pending = undefined;
        if (!prefs.enabled || !prefs.ads) return;
        document.querySelectorAll(skipSel).forEach(skipIfReady);
      }, 200);
    }
    // 只精简平台未登录提示的末尾文本，保留原有登录按钮、事件和输入区。
    const loginTip = '#J_RoomChatSpeaker [class*="loginTips--"]';
    const originals = new WeakMap();
    const fanPanel =
      '#chatHostPic:has(> :is([class*="FanClub--"],[class*="team-medal--"])):not(:has(input,textarea,[contenteditable=true]))';
    function trimLogin(el) {
      const tail = el.lastChild;
      if (
        el.childNodes.length !== 2 ||
        tail?.nodeType !== 3 ||
        !el.firstElementChild?.matches('span') ||
        el.firstElementChild.textContent.trim() !== '登录' ||
        !/^发弹幕[，,]免费领银豆[！!]?$/.test(tail.data.trim())
      )
        return;
      originals.set(tail, tail.data);
      tail.data = '后发弹幕';
    }
    function onApply(p) {
      if (!p.enabled || !p.ads || kind !== 'live')
        document.querySelectorAll(loginTip).forEach((el) => {
          const tail = el.lastChild;
          if (tail?.data === '后发弹幕' && originals.has(tail)) {
            tail.data = originals.get(tail);
            originals.delete(tail);
          }
        });
      report.clear();
      if (!p.enabled || !p.ads || kind !== 'live') return;
      scheduleSkip();
      for (const delay of [1200, 2800, 5200, 8000, 12500]) setTimeout(scheduleSkip, delay);
    }
    function checkCard(el) {
      if (el.matches(loginTip)) {
        if (kind === 'live') trimLogin(el);
        return false;
      }
      if (el.matches('.ab-skip')) {
        scheduleSkip();
        return false;
      }
      if (el.querySelector('input,textarea,video,[role=alert]')) return false;
      if (el.matches('#js-main .item-nav > li'))
        return !![...el.querySelectorAll('.item-pic .img-tips')].find((e) =>
          /^(广告|推广)$/.test(e.textContent.trim())
        );
      const t = (el.textContent || '').replace(/\s+/g, '');
      if (el.matches('#chatHostPic')) return /^(成为粉丝|加入粉丝团|点亮粉丝牌|开通守护)$/.test(t);
      if (
        el.querySelector('.content .btn') &&
        /(?:魔盒|抽奖|宝箱|赢取|免费领|豪礼|红包|礼包|领好礼|贵族|钻粉)/.test(t) &&
        /(?:去试试|去看看|立即参与|去参与|去领取|立即领取|立即抽奖|去抽奖|去开通)/.test(t)
      )
        return true;
      return (
        t.length < 140 &&
        /(?:虎牙VIP|会员权益|充值福利|首充礼包|开通贵族)/i.test(t) &&
        /(?:开通|续费|购买|去充值|领取优惠)/.test(t)
      );
    }
    return {
      onApply,
      onResume: (p) => {
        if (p.ads && kind === 'live' && document.querySelector(skipSel)) scheduleSkip();
      },
      report,
      card:
        '#chatRoom #J_CommonLiveRoomPopupWindow,#js-main .item-nav > li,#chatHostPic,' +
        loginTip +
        ',' +
        skipSel,
      checkCard,
      ads: [
        '.mod-list a[href*="y.wan.huya.com/static/arts/"],a[href*="y.wan.huya.com/"][href*="web-wsy-zblb-tips"]',
        '#room-hd-banner,#J_roomGamePromote,#sidebarBanner,.sidebar-banner,.diy-toutu2,.room-gg-chat',
        '#banner-ab,#public-screen-ab,#ab-banner,#player-ctrl-wrap .player-app-qrcode,.diy-activity-icon,.more-activity-icon',
        '#J-room-platform-vip-banner,#J_sidebarDownload,#download-pc-btn,#pc-watch-download-tips,#player-pc-watch-btn',
        '[class*="helperbar-root--"] :is([class*="helper-mm--"],[class*="helper-download--"],a:has([class*="icon-download--"]))',
        '#player-ctrl-wrap #player-login-guide-tip:has(.player-login-guide-text),#J_roomHeader #J_programListGuide',
        '#duya-header [class*="NavDownload--"],.room-gamePromote,#J_roomHeader .room-business-game',
        '#js-live-list > li#ab-item,.live-list > .game-live-item:has(> .huya-ab),.mod-index-list #J_adBnM',
        '.mod-index-wrap > #banner:has(.banner-close):not(:has(video)),.huya-footer_prod,.helperbar .helper-download',
        '.helperbar .nav-item:has(.icon-download),#videoContainer .pre-ab-new-wrap .ad-open-vip-btn',
        '#player-ctrl-wrap .player-pc-download-btn,.room-sidebar-tab [class*="navTab--"]:has(> img[class*="navTabIcon--"]:only-child)',
      ],
      adsStyle:
        '.mod-index-wrap > .mod-index-recommend{background-image:none!important;background-color:#20232b!important}' +
        '[class*="helperbar-root--"] [class*="helper-nav--"]{height:auto!important}' +
        '.room-sidebar-tab [class*="roomSidebarTab--"] > [class*="navTab--"]{flex:1 1 auto!important}',
      send: [
        fanPanel,
        '#player-guard-btn,#player-noble-btn,#player-nobel-open,#player-recharge-click,#week-star-btn',
        '#chatRoom #messageboard,.room-chat-tools #J-room-chat-msgboard,.room-chat-tools [class*="RoomOrnament--"]',
        '#player-gift-wrap,#player-recharge-btn,.room-player-gift-placeholder,.gift-info-wrap,.gift-info-btn',
        '.gift-show-btn,#gift-show-btn,.player-all-gift-panel,.player-face-gift,#player-package-btn,#recharge-discount-icon',
      ],
      sendStyle:
        fanPanel +
        ' ~ .chat-room__input:has(> #J_RoomChatSpeaker){width:100%!important;box-sizing:border-box!important;margin-left:0!important}' +
        '#J_playerMain:has(#player-gift-wrap) #player-wrap{height:100%!important} #J_playerMain:has(#player-gift-wrap) #player-ctrl-wrap{bottom:0!important}',
      effects: [
        '#J_roomPlayerLayer:not(:has(#liveRoomObj,#player-video,#player-ctrl-wrap,#hy-video)),.player-gift-anim,.player-banner-gift',
        '.player-marquee-box-reward,.player-danmu-effect-notice,.danmu-effect-wrap,#J_bigStreamerStage,.bigStreamerStage',
      ],
      gifts: [
        '#wrap-income,#chat-room__list > :is(div,li):has(.send-gift,.send-comb,.msg-gift):not(:has(.J_msg,.colon,.msg-normal,.msg-bubble))',
        '#chat-room__list .send-gift,#player-marquee-wrap .player-marquee-gift-item',
      ],
      extras: [
        '#J_treasureChestContainer,.treasureChestContainer,.player-banner-enter,.player-marquee-noble-item',
        '#J_roomHourRank,#J_roomFansRank,#J_roomWeeklyRankList,#J_mod_matchCamp,#J_mainRoom .diy-comm-award',
        '#J_roomSideHd:has(> :is(#J_roomWeeklyRankList,#J_mod_matchCamp)):not(:has(video,textarea,input,#chatRoom))',
        '#J_roomSideHd:has(#J_roomWeeklyRankList):not(:has(#chatRoom,textarea,video,input))',
        '#chat-room__list > [data-cmid]:has([class*="box-noble-level-"] [class*="msg-pic--"]):not(:has(.J_msg,.colon,.msg-normal,.msg-bubble))',
      ],
      extrasStyle:
        '@media (min-height:640px){' +
        '#J_mainRoom:has(#player-gift-wrap):not(:has(:fullscreen)) .room-core{--qv-top:156px}' +
        '#J_mainRoom:has(> .match-room > .match-nav):has(#player-gift-wrap) .room-core{--qv-top:210px}' +
        '#J_mainRoom:has(#player-gift-wrap):not(:has(:fullscreen)) .room-core:not([class*="full"]) #J_playerMain:not([class*="full"]){max-height:calc(100vh - var(--qv-top,156px))!important}' +
        '#J_mainRoom:has(#player-gift-wrap):not(:has(:fullscreen)) .room-core:not([class*="full"]) .room-core-r{max-height:calc(100vh - var(--qv-top,156px) + 78px)!important}}' +
        '.room-sidebar-chat > #chatRoom{flex:1 1 0%!important;min-height:0!important}' +
        '#J_mainRoom:has(> .match-room){background-image:none!important}' +
        '#J_mainRoom > .match-room > .match-nav{display:flex!important;flex-wrap:nowrap!important;gap:6px;overflow-x:auto!important;overflow-y:hidden!important;max-height:48px!important;margin-bottom:6px!important;scrollbar-width:thin}' +
        '#J_mainRoom > .match-room > .match-nav > a{flex:0 0 auto!important;margin:0!important}' +
        '#J_mainRoom > .match-room > .match-nav > a:not(.on){background-color:#454854!important;color:white!important}',
      carousel: [
        '.mod-list > .box > .box-recom:has(#recom-banners.recom-banners):not(:has(video,#js-live-list))',
      ],
      allDanmu: ['#danmudiv,#danmudiv2'],
      row: '#chat-room__list > [data-cmid],#chat-room__list > li.J_msg,#danmuwrap .danmu-item',
      normal: '.msg-normal,.msg-nobleSpeak,.msg-bubble,.msg.J_msg,.colon',
      nav: '#duya-header :is(a,button,[role="button"]),.helperbar .helper-nav a.nav-item,[class*="helper-nav--"] a[class*="nav-item--"]',
      navClass(el) {
        return el.matches('.helperbar .helper-nav a.nav-item,[class*="helper-nav--"] a[class*="nav-item--"]') &&
          /^(下载|开播|合作|网游)$/.test(el.textContent.trim())
          ? 'navClean'
          : '';
      },
      customRow(el) {
        if (
          el.matches('.msg-normal,.msg-bubble,.msg-nobleSpeak') ||
          el.querySelector(
            '.J_msg,.msg-normal,.msg-bubble,.msg-nobleSpeak,.colon,.Announcement,.RoomMessageAnchorInfo'
          )
        )
          return 'normal';
        if (el.querySelector('.send-gift,.send-comb,.msg-gift')) return 'gifts';
        if (
          el.querySelector('[class*="box-noble-level-"] .msg-text') &&
          /(?:进入了?直播间|驾临直播间|进入频道|来到了?本直播间)/.test(el.textContent)
        )
          return 'quietChat';
        return '';
      },
      chatRoot: '#chat-room__list',
      quietChat: [
        '#chat-room__list > div:has(.msg-enter,.msg-welcome,.msg-subscribe):not(:has(.J_msg,.colon,.msg-normal,.msg-bubble)),.player-banner-enter',
      ],
      badges: [
        '#J_roomHeader #J_roomHdHostLvIcon,#chat-room__list :is(.msg-normal-decorationPrefix,.msg-bubble-decorationPrefix,.fans-icon,.J_CustomFansBadge,.msg-platformVipIcon,[class*="ConsumeLevelBadge"],[class*="platform-vip--"])',
      ],
      badgesStyle:
        '#chat-room__list :is(.msg-bubble,.msg-normal){background-image:none!important} #chat-room__list .msg.J_msg{color:inherit!important}',
      immersion: ['#chatRoom,.room-core-r,.mod-sidebar,#duya-header,.room-footer,#J_roomHeader'],
      immersionStyle: '.room-core-l,.room-player-wrap{width:100%!important}',
      navClean: [
        '#J_hyHdNavItemGame,#J_hyHdNavItemShop,#task-item,.room-activity-icon,#duya-header [class*="NavIg--"],#duya-header [class*="NavKaiBo--"],.mod-sidebar .sidebar-icon-author,.mod-sidebar a[title="我要直播"]',
      ],
    };
  }

  // ── 设置、页面识别与增量更新 ──

  const isBiliLive = host === 'live.bilibili.com';
  const isLiveSite =
    isBiliLive || site === 'douyin' || (['huya', 'douyu'].includes(site) && host.startsWith('www.'));
  const simple = (s) => (s || '').replace(/[\s\u200b-\u200d\ufeff]+/gu, '');
  const modes = { standard: '标准净化', deep: '深度净化', focus: '沉浸观看', off: '原始页面' };
  const pageNames = {
    live: '直播间',
    video: '视频页',
    home: '首页',
    search: '搜索页',
    list: '列表页',
    other: '其他页面',
  };
  function pageKind() {
    const p = location.pathname;
    if (site === 'bilibili') {
      if (isBiliLive) return /\/(?:blanc\/|h5\/)?\d+(?:\/|$)/.test(p) ? 'live' : 'list';
      if (host.startsWith('search.')) return 'search';
      if (/^\/(video|bangumi|list|festival|cheese|medialist)\//.test(p)) return 'video';
      return host.startsWith('www.') && /^\/(index.html)?$/.test(p) ? 'home' : 'other';
    }
    if (site === 'douyin') {
      if (host.startsWith('live.')) return /^\/\d+/.test(p) ? 'live' : 'list';
      if (p.startsWith('/search')) return 'search';
      return p.startsWith('/video/') || location.search.includes('modal_id=') ? 'video' : 'home';
    }
    if (host.startsWith('v.')) return 'video';
    if (/^\/search/.test(p)) return 'search';
    if (site === 'huya' && /^\/(?:l|g|g_[^/]+|games|category)(?:\/|$)/.test(p)) return 'list';
    if (/^\/(?:directory|category|g_|l\/|pages\/|games|game\/|list)/.test(p)) return 'list';
    return p === '/' ? 'home' : 'live';
  }
  const base = {
    enabled: true,
    ads: true,
    send: true,
    effects: true,
    gifts: true,
    extras: true,
    quietChat: true,
    badges: true,
    navClean: true,
    allDanmu: false,
    immersion: false,
    carousel: true,
    channels: false,
    liveCards: false,
    recommend: false,
    wide: false,
    activity: true,
    native: true,
  };
  if (site !== 'huya') base.aux = true;
  const presets = {
    deep: base,
    standard: {
      ...base,
      ...(site !== 'huya' ? { aux: false } : {}),
      extras: false,
      quietChat: false,
      badges: false,
      navClean: false,
      carousel: false,
      activity: false,
      native: false,
    },
    focus: { ...base, allDanmu: true, immersion: true, channels: true, recommend: true, wide: true },
  };
  const key = 'quiet-view:v2:' + site;
  const legacy = GM_getValue('quiet-view:v1:' + site, {});
  let db = GM_getValue(key, { labels: legacy?.labels || '' }) || {};
  let kind = pageKind();
  function current() {
    const p = db.pages?.[kind] || db.default || base;
    return {
      ...base,
      ...(site !== 'huya' && p.navClean === false ? { aux: false } : {}),
      ...p,
      enabled: !db.paused && p.enabled !== false,
      labels: String(db.labels || '').slice(0, 240),
    };
  }
  let prefs = current(),
    refreshPanel,
    dialog,
    pickStop;
  let temp = new Set();
  function writeDB() {
    GM_setValue(key, db);
    prefs = current();
    apply();
  }
  function save(changes) {
    if ('labels' in changes) {
      db.labels = changes.labels;
      delete changes.labels;
    }
    if (Object.keys(changes).length) {
      const data = { ...prefs, ...changes };
      delete data.labels;
      db.paused = false;
      db.pages = { ...db.pages, [kind]: data };
    }
    writeDB();
  }
  const rules = { bilibili: bilibiliRules, douyu: douyuRules, huya: huyaRules, douyin: douyinRules }[site]();
  const marker = 'data-qv2',
    marked = '[data-qv2]';
  const protectedChild = 'video,iframe,audio,input,textarea,[contenteditable="true"],xg-controls';
  const controls =
    '#web-player-controller-wrap-el,#js-player-controlbar,#player-ctrl-wrap,.bpx-player-control-wrap,xg-controls,.douyin-player-controls';
  const rooms = rules.chatRoot || '#chat-items,#chatroom,#js-barrage-list,#chat-room__list';
  const navBox =
    '.bili-header,#biliMainHeader,.link-navbar-ctnr,#right-part,#js-header,#duya-header,' +
    '#douyin-header,#douyin-header-menuCt,[data-e2e="douyin-navigation"],#HeaderLayout,#room_info_bar,nav,header';
  const candidates = 'button,[role="button"]';
  const navParts = ':is(' + navBox + ') :is(a,button,[role=button],span,li,div,i),footer a';
  const giftNames = [
    '送礼',
    '送礼物',
    '赠送礼物',
    '一键送礼',
    '快捷送礼',
    '赠送给主播',
    '给主播送礼',
    '充值送礼',
    '充值',
    '充钻石',
    '充值抖币',
    '开通大航海',
    '给TA充电',
    '成为钻粉',
    '开通贵族',
    '加会员',
    '立即充值',
  ];
  const downloadNames = [
    '下载客户端',
    '下载APP',
    '客户端下载',
    '立即下载',
    '下载哔哩哔哩客户端',
    '下载斗鱼',
    '下载斗鱼客户端',
    '虎牙客户端',
    '下载虎牙',
    '下载抖音',
    '下载抖音精选',
    '下载抖音客户端',
    '下载电脑客户端',
    '客户端打开',
    '抖音客户端',
    '下载电脑版',
    '客户端',
  ];
  const navNames = [
    '会员购',
    '游戏中心',
    '大会员',
    '年度报告',
    '三国志',
    '星光之夜',
    '页游中心',
    '页游中心NEW',
    '任务',
    '开播',
    '我要开播',
    '壁纸',
    '抖音电商',
    '广告投放',
  ];
  const cleanTitle =
    ':is(button,[role=button],span,i,div):is(' +
    giftNames
      .slice(0, 8)
      .flatMap((t) => ['[title="' + t + '"]', '[aria-label="' + t + '"]'])
      .join(',') +
    ')';
  // 不用按钮标题、活动关键字或导航文案过滤主播资料、评论和用户发言。
  const protectedContent =
    rooms +
    ',#room-introduction,#room-announcement,.room-intro,.room-announcement,.room-anchor-info,.room-notice,.room-desc,.host-desc,.RoomMessageAnchorInfo,.Announcement,.RoomAnnounce,.RoomIntro,.room-desc-content,.video-desc-container,.video-info-detail,.reply-content,.comment-list,.bili-dyn-content,[data-e2e="comment-list"],[data-e2e="video-desc"],[data-e2e="live-room-introduction"],[role="alert"]';
  const extraCSS = {
    send: [
      cleanTitle +
        ':not(:is(' +
        protectedContent +
        '),:is(' +
        protectedContent +
        ') *):not(:has(input,textarea,video,[contenteditable=true]))',
      ':is(#douyin-header,#HeaderLayout) a[href*="/recharge"]',
    ],
    ads: [
      ':is(' + navBox + ') a[href*="/download/pc/"]',
      ':is(#duya-header,#js-header,aside) a[href*="/client?"]',
    ],
    navClean: [
      '.bili-header a[href*="game.bilibili.com"],.bili-header a[href*="mall.bilibili.com"]',
      '#js-header a[href*="play.douyu.com"]',
    ],
  };
  if (site === 'bilibili') {
    extraCSS.wide = [];
    extraCSS.wideStyle =
      '.video-container-v1:has(#bilibili-player) .left-container{flex:1 1 auto!important;max-width:none!important}.video-container-v1:has(#bilibili-player):not(:has(.bpx-state-fullscreen)) .right-container{display:none!important}';
  }
  if (site === 'bilibili')
    extraCSS.aux = ['.bili-header .right-entry .upload-entry:has(.upload-entry__trigger)'];
  if (site === 'douyu')
    extraCSS.aux = [
      '#js-header .Header-menu .Header-menu-yuba,.NavigationBar-navigation > a[href^="/directory/rank_list/"]',
    ];
  if (site === 'douyin')
    extraCSS.aux = [
      ':is(#douyin-navigation,[data-e2e="douyin-navigation"]) .tab-aisearch:has(> a[href*="/aisearch"])',
      ':is(#douyin-navigation,[data-e2e="douyin-navigation"]) a:is([href="/aisearch"],[href="https://www.douyin.com/aisearch"])',
    ];
  function activeSelectors(k) {
    return [...(rules[k] || []), ...(extraCSS[k] || [])].filter((s) => typeof s === 'string');
  }
  let sheet, backup;
  function setStyle(css) {
    try {
      if (!sheet) sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      if (!document.adoptedStyleSheets.includes(sheet))
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    } catch {
      if (!backup?.isConnected) backup = GM_addStyle(css);
      else backup.textContent = css;
    }
  }
  const hideRule = ' {display:none!important;pointer-events:none!important}';
  const filterRules = () =>
    (Array.isArray(db.picks) ? db.picks : []).filter(
      (p) => p.host === host && (!p.kind || p.kind === kind) && safeSelector(p.selector)
    );
  const safeSelector = (s) => typeof s === 'string' && s.length < 340 && /^[a-zA-Z0-9_#. >\[\]="\-]+$/.test(s);
  const guard =
    ':not(:is(html,body,main,video,iframe,textarea,input,canvas,[contenteditable=true],' +
    controls +
    ')):not(:has(' +
    protectedChild +
    ',' +
    controls +
    '))';
  function createCSS() {
    if (!prefs.enabled) return '';
    let css = [marked + hideRule];
    for (const k of Object.keys(base)) {
      if (!prefs[k]) continue;
      for (const s of activeSelectors(k)) css.push(s + hideRule);
      css.push(rules[k + 'Style'] || '', extraCSS[k + 'Style'] || '');
    }
    if (prefs.ads && rules.ghostStyle) css.push(rules.ghostStyle());
    for (const p of filterRules()) css.push(p.selector + guard + hideRule);
    return css.join('\n');
  }
  function mark(el, reason) {
    if (!el || !el.isConnected) return;
    if (reason) {
      if (el.getAttribute(marker) !== reason) el.setAttribute(marker, reason);
    } else if (el.hasAttribute(marker)) el.removeAttribute(marker);
  }
  const giftVerb = /(?:送出了?|赠送了?|投喂了?|送给主播|送了主播)/u;
  const giftQty = /(?:[xX×✕*]\d{1,8}|\d{1,6}(?:个|朵|架|辆|发|艘|根|组|份|颗|枚|束).{1,12})$/u;
  const noticeTail =
    /(?:进入了?直播间|加入了?直播间|为主播点赞了?|点亮了粉丝团|刚刚关注了主播|关注了主播|加入了粉丝团|驾临直播间)$/u;
  const giftIcon =
    'img[src*="/gift"],img[src*="gift_"],.webcast-chatroom___display-text,.send-gift,.Barrage-gifticon,[class*="gift-icon"],[data-e2e*="gift-icon"]';
  function chatKind(el) {
    if (
      el.matches('[role=alert],.Announcement,.RoomMessageAnchorInfo,.Barrage-message--warning') ||
      el.querySelector('[role=alert],.Announcement,.RoomMessageAnchorInfo,.Barrage-message--warning')
    )
      return '';
    if (el.querySelector('textarea,input,[contenteditable=true],video')) return '';
    const raw = el.textContent || '';
    if (raw.length > 230) return '';
    const t = simple(raw);
    if (!t) return '';
    const special = rules.customRow?.(el);
    if (special) return special === 'normal' ? '' : special;
    if ((rules.normal && el.querySelector(rules.normal)) || el.matches('[data-danmaku],.danmaku-item'))
      return '';
    if (noticeTail.test(t) && !/[：:]/.test(t)) return 'quietChat';
    if (/[？?！!。]/.test(t) || !giftVerb.test(t)) return '';
    const m = t.split(/[：:]/).pop();
    const structured = el.querySelector(giftIcon);
    if (!structured && m !== t && !/^(?:送出了|赠送了|投喂了)/.test(m)) return '';
    if (structured || giftQty.test(m)) return 'gifts';
    return '';
  }
  const classifiedRoots = new Map();
  let general, labels, generalSel;
  function classifyChat(el) {
    if (!el?.isConnected || el.matches(rooms) || el.getAttribute(marker) === 'pick') return;
    const why = chatKind(el);
    mark(el, why && prefs[why] ? why : '');
  }
  // 同一批中经常既插入整行，又更新它的若干子节点。最终 DOM 只遍历最外层。
  function visitBranches(nodes, visit) {
    for (const node of nodes) {
      if (!node.isConnected) continue;
      if (nodes.size > 1) {
        let parent = node.parentElement;
        while (parent && !nodes.has(parent)) parent = parent.parentElement;
        if (parent) continue;
      }
      visit(node);
    }
  }
  const rowSelector = rules.row ? rules.row + ',' + marked : marked;
  function processRoom(root, changes) {
    if (!root.isConnected || !prefs.enabled) return;
    const rows = new Set();
    const sel = rowSelector;
    const pending = new Set();
    function fromText(node) {
      if (!rules.dynamicRow || !node || node.nodeType !== 3 || !node.parentElement || !root.contains(node))
        return;
      const t = node.data;
      if (!/送出|赠送|投喂|进[入场]|加入|为主播|关注了主播|人在说|人正在说|人都在说|来了|点亮粉丝团|×/.test(t))
        return;
      const item = rules.dynamicRow?.(node);
      if (item && item !== root && root.contains(item)) rows.add(item);
    }
    function scan(n) {
      if (n.nodeType === 3) {
        fromText(n);
        return;
      }
      if (n.nodeType !== 1 || !n.isConnected) return;
      if (n !== root && n.matches(sel)) rows.add(n);
      if (n.childElementCount) n.querySelectorAll(sel).forEach((x) => rows.add(x));
      if (!rules.dynamicRow) return;
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) fromText(w.currentNode);
    }
    if (!changes) scan(root);
    else
      for (const r of changes) {
        const target = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        if (!target || !root.contains(target)) continue;
        const near = target.closest(sel);
        if (near && near !== root && root.contains(near)) rows.add(near);
        // 复用旧消息时还需复核上一次标为隐藏的外层节点。
        for (let n = target; n !== root; n = n.parentElement) if (n.hasAttribute(marker)) rows.add(n);
        if (r.type === 'attributes') {
          if (site === 'douyin' && target.matches('[data-message-type],[data-e2e=chat-content],[data-index]'))
            pending.add(target);
        } else if (r.type === 'characterData') {
          if (rules.dynamicRow) pending.add(r.target);
        } else {
          for (const n of r.addedNodes)
            if (n.nodeType === 1 || (rules.dynamicRow && n.nodeType === 3)) pending.add(n);
          if (site === 'douyin' && near?.hasAttribute(marker) && root.contains(near)) pending.add(near);
        }
      }
    visitBranches(pending, (n) => {
      if (root.contains(n)) scan(n);
    });
    for (const row of rows) classifyChat(row);
  }
  // 只处理最外层聊天容器。定期复核异步挂载和替换的节点。
  function attachRooms() {
    for (const [root, ob] of classifiedRoots)
      if (!root.isConnected || !root.matches(rooms) || root.parentElement?.closest(rooms)) {
        ob.disconnect();
        classifiedRoots.delete(root);
      }
    if (!prefs.enabled || (!prefs.gifts && !prefs.quietChat)) return;
    for (const root of document.querySelectorAll(rooms)) {
      if (classifiedRoots.has(root) || root.parentElement?.closest(rooms)) continue;
      const ob = new MutationObserver((records) => processRoom(root, records));
      ob.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributeFilter:
          site === 'douyin'
            ? ['data-message-type', 'data-e2e', 'data-type', 'data-index', 'class']
            : ['data-cmid', 'data-type', 'class'],
      });
      classifiedRoots.set(root, ob);
      processRoom(root);
    }
  }
  const labelSelector =
    ':is(' + navBox + ') :is(a,button,li,[role=button]),.left-entry__item,.right-entry-item,.shortcut-item';
  // 平台会先挂空图标，再写标题、悬停文案或菜单角色。只在操作控件上比对完整标签。
  const refine = site !== 'huya';
  const uiBox =
    navBox +
    ',.video-toolbar-container,.video-toolbar-right,.palette-button-wrap,.bili-dyn-item__footer,.bili-dyn-more,.bili-video-card__more,.shortcuts-ctnr,#sidebar-vm,.side-toolbar,#js-room-snapbar,.ChatToolBar,.NavigationBar-tools,#js-player-toolbar,#douyin-navigation,[role="toolbar"],[role="menu"]';
  const uiControl =
    'button,[role="button"],[role="menuitem"],[data-e2e="something-button"]' +
    (site === 'bilibili' ? ',.bili-header .right-entry .right-entry__item' : '');
  const uiSelector = refine
    ? uiControl +
      ',:is(' +
      uiBox +
      ') :is(a,li,[data-tooltip],[data-tip],[data-title],[aria-label],[title]),a[role="button"]'
    : '';
  const iconAttrs = ['title', 'aria-label', 'data-tooltip', 'data-title', 'data-tip', 'alt'];
  const explicitAd = {
    bilibili:
      /^(?:小?火箭推广|推广火箭|我要推广|推广此视频|作品推广|推广助力|加热推广|投稿推广|稿件推广|视频加热|作品加热|加热视频|推广上热门|投放广告|推广服务|帮TA推广|帮TA上热门|助推上热门|推广我的视频|用小火箭推广)$/i,
    douyu:
      /^(?:斗鱼推广|开播领福利|充值领福利|广告合作|推广直播间|游戏推广|主播推广|首充礼包|直播推广|领取首充礼包|下载斗鱼客户端|下载斗鱼APP|下载直播伴侣)$/i,
    douyin:
      /^(?:DOU[+＋]|投放DOU[+＋]|DOU[+＋]上热门|上热门|帮TA上热门|帮TA推广|直播间加热|抖加上热门|视频加热|作品加热|加热作品|巨量千川|抖音来客|广告投放|电商推广|下载抖音精选|下载抖音客户端|下载直播伴侣)$/i,
  }[site];
  const safeUI =
    '[contenteditable=true],[role=textbox],[role=status],[role=alert],form,.bili-dyn-publishing,.bili-dyn-item__body,.video-title,.video-desc,.bpx-player-row-dm-wrap,.web-player-danmaku,xg-danmu,.danmaku-content,.Barrage-content,[data-e2e="video-title"],[data-e2e="search-history-container"],[data-e2e="search-guess-container"],[data-e2e="gift-setting"],.to-top,.to-top-btn,.back-top,.back-to-top,[aria-label*="顶部"],[title*="顶部"]';
  const normBtn = (s) => simple(s).replace(/[\uFE0F🚀]/gu, '');
  function extraControl(el, text) {
    if (
      !refine ||
      !(prefs.ads || prefs.aux) ||
      !el.matches(uiSelector) ||
      el.closest(safeUI) ||
      el.querySelector('[role=alert],[role=textbox],input,textarea,video,iframe,[contenteditable=true]')
    )
      return '';
    if (prefs.aux) {
      if (
        site === 'bilibili' &&
        el.matches('.bili-header .right-entry .right-entry__item') &&
        (text === '创作中心' ||
          el.querySelector(':scope > .right-entry__item-trigger .trigger-text')?.textContent.trim() ===
            '创作中心')
      )
        return 'aux';
      if (
        site === 'douyin' &&
        el.matches(
          '#douyin-header-menuCt [data-e2e="something-button"],#douyin-header [data-e2e="something-button"],pace-island [data-e2e="something-button"]'
        ) &&
        (text === '投稿' || el.querySelector(':scope > p')?.textContent.trim() === '投稿')
      )
        return 'aux';
    }
    if (!prefs.ads) return '';
    if (text.length <= 24 && explicitAd.test(normBtn(text))) return 'ads';
    function labeled(n) {
      for (const attr of iconAttrs) {
        const value = n.getAttribute(attr);
        if (value && value.length < 50 && explicitAd.test(normBtn(value))) return true;
      }
      return false;
    }
    if (labeled(el)) return 'ads';
    if (!text || text.length < 16) {
      for (const icon of el.children) {
        if (!icon.matches('svg,img,span,i')) continue;
        if (
          labeled(icon) ||
          (icon.localName === 'svg' && explicitAd.test(normBtn(icon.querySelector('title')?.textContent)))
        )
          return 'ads';
      }
    }
    return '';
  }
  function classifyPage(el) {
    if (!el.isConnected || el.closest(rooms)) return;
    if (el.hasAttribute(marker) && el.getAttribute(marker) === 'pick') return;
    if (el.closest(protectedContent)) {
      mark(el, '');
      return;
    }
    if (rules.row && el.matches(rules.row)) {
      classifyChat(el);
      return;
    }
    if (rules.card && el.matches(rules.card)) {
      mark(el, prefs.ads && rules.checkCard?.(el) ? 'ads' : '');
      return;
    }
    if (el.childElementCount > 12 || el.querySelector(protectedChild)) {
      mark(el, '');
      return;
    }
    let why = '';
    const text = simple(el.textContent);
    if (
      refine &&
      (text.length <= 80 ||
        el.matches('.bili-header .right-entry .right-entry__item,[data-e2e=something-button]'))
    )
      why = extraControl(el, text);
    if (text && text.length < 50) {
      const nav = el.matches(navParts) || (rules.nav && el.matches(rules.nav));
      const button = el.matches(candidates);
      if (nav && rules.navClass) {
        const category = rules.navClass(el);
        if (category && prefs[category]) why = category;
      }
      if (prefs.ads && ((nav && downloadNames.includes(text)) || ((button || nav) && labels.has(text))))
        why = 'ads';
      if (prefs.navClean && nav && (navNames.includes(text) || /^全明星汇集\d/.test(text))) why = 'navClean';
      if (
        prefs.send &&
        (button || nav) &&
        (giftNames.includes(text) ||
          /^\d{1,3}钻石点亮$/.test(text) ||
          (text === '粉丝团' && el.closest('#HeaderLayout,#room_info_bar')))
      )
        why = 'send';
      if (
        prefs.extras &&
        nav &&
        /^(?:小时榜|人气榜|游戏主播热度|人气日榜|宠粉赛|年度嘉年华|巅峰榜|游戏榜|\d星挑战)(?:第?[0-9+名万.\/]+)?$/.test(
          text
        )
      )
        why = 'extras';
    }
    if (
      !why &&
      prefs.ads &&
      site === 'bilibili' &&
      el.matches('.bili-video-card__stats--text') &&
      /^(广告|推广)$/.test(text)
    )
      why = 'ads';
    mark(el, why);
  }
  // 悬停菜单会复用已有节点，纯类名切换时也复查该菜单。不在弹幕区监听高频样式变化。
  const menuRoots =
    '.bili-dyn-more,.bili-video-card__more,.video-toolbar-right,.palette-button-wrap,.shortcuts-ctnr,.side-toolbar,.public-DropMenu,.semi-dropdown-menu,.v-popover-content,[role="menu"],[role="toolbar"]';
  function refreshMenu(e) {
    if (!prefs.enabled || !(e.target instanceof Element) || e.target.closest(rooms)) return;
    const zone = e.target.closest(menuRoots);
    if (!zone || (e.relatedTarget instanceof Node && zone.contains(e.relatedTarget))) return;
    const scan = () => {
      if (!prefs.enabled || !zone.isConnected) return;
      if (zone.matches(generalSel)) classifyPage(zone);
      zone.querySelectorAll(generalSel).forEach(classifyPage);
    };
    scan();
    requestAnimationFrame(scan);
  }
  if (refine) {
    document.addEventListener('pointerover', refreshMenu, true);
    document.addEventListener('focusin', refreshMenu, true);
  }
  function watch() {
    general?.disconnect();
    for (const ob of classifiedRoots.values()) ob.disconnect();
    classifiedRoots.clear();
    document.querySelectorAll(marked).forEach((el) => el.removeAttribute(marker));
    if (!prefs.enabled) return;
    labels = new Set(
      prefs.labels
        .split(/[,，、\n]/)
        .map(simple)
        .filter(Boolean)
    );
    generalSel = [
      navParts,
      refine ? uiSelector : candidates,
      rules.nav,
      rules.card,
      rules.row,
      site === 'bilibili' && '.bili-video-card__stats--text',
      marked,
    ]
      .filter(Boolean)
      .join(',');
    document.querySelectorAll(generalSel).forEach(classifyPage);
    attachRooms();
    for (const el of temp)
      if (el.isConnected) mark(el, 'pick');
      else temp.delete(el);
    const observeAttrs = site === 'douyin' ? ['id', 'data-e2e'] : ['id'];
    if (refine) observeAttrs.push(...iconAttrs, 'role', 'href');
    const closestCtl = refine ? uiControl + ',:is(' + uiBox + ') a' + (rules.nav ? ',' + rules.nav : '') : '';
    general = new MutationObserver((records) => {
      let roots = false;
      const batch = new Set(),
        added = new Set(),
        seenParents = new Set();
      let removed = false;
      for (const r of records) {
        const parent = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        if (!parent?.isConnected) continue;
        if (r.type === 'attributes' && (r.attributeName === 'id' || r.attributeName === 'data-e2e')) {
          if (parent.matches(rooms) || classifiedRoots.has(parent)) roots = true;
        }
        // 聊天内部的文本和属性交给局部观察器，避免每条消息重复匹配整套导航规则。
        if (parent.closest(rooms)) continue;
        if (prefs.ads && rules.inspectPlaceholderStyle && kind === 'home') {
          if (parent.nodeName === 'STYLE') rules.inspectPlaceholderStyle(parent);
          for (const node of r.addedNodes) if (node.nodeName === 'STYLE') rules.inspectPlaceholderStyle(node);
        }
        if (r.type === 'attributes') {
          if (parent.matches(generalSel)) batch.add(parent);
          if (refine) {
            const control = parent.parentElement?.closest(closestCtl);
            if (control) batch.add(control);
          }
          if (rules.card) {
            const c = parent.closest(rules.card);
            if (c) batch.add(c);
          }
          continue;
        }
        if (r.type === 'childList') {
          if (r.removedNodes.length) removed = true;
          for (const el of r.addedNodes) if (el.nodeType === 1) added.add(el);
          if (seenParents.has(parent)) continue;
          seenParents.add(parent);
        }
        const action = refine && parent.closest(closestCtl);
        if (action) batch.add(action);
        if (
          r.type === 'characterData' &&
          !action &&
          !parent.closest(navBox + ',' + candidates + ',' + marked + (rules.card ? ',' + rules.card : ''))
        )
          continue;
        const near = parent.closest(generalSel);
        if (near) batch.add(near);
        if (rules.card) {
          const c = parent.closest(rules.card);
          if (c) batch.add(c);
        }
        if (parent.closest(navBox)) {
          const c = parent.closest(labelSelector);
          if (c) batch.add(c);
        }
      }
      if (removed && !roots)
        for (const root of classifiedRoots.keys())
          if (!root.isConnected) {
            roots = true;
            break;
          }
      visitBranches(added, (el) => {
        if (!roots && (el.matches(rooms) || (el.childElementCount && el.querySelector(rooms)))) roots = true;
        if (el.matches(rooms)) return;
        if (el.matches(generalSel)) batch.add(el);
        if (el.childElementCount) el.querySelectorAll(generalSel).forEach((x) => batch.add(x));
      });
      if (roots) attachRooms();
      batch.forEach(classifyPage);
    });
    general.observe(document, {
      subtree: true,
      childList: true,
      characterData: refine || !!rules.card,
      attributeFilter: observeAttrs,
    });
  }
  function lateCheck() {
    if (!prefs.enabled) return;
    attachRooms();
    if (rules.inspectPlaceholderStyle && prefs.ads && kind === 'home')
      document.querySelectorAll('style').forEach(rules.inspectPlaceholderStyle);
    if (rules.card) document.querySelectorAll(rules.card).forEach(classifyPage);
    document.querySelectorAll(navParts).forEach(classifyPage);
  }
  document.addEventListener('DOMContentLoaded', lateCheck, { once: true });
  window.addEventListener(
    'load',
    () => {
      lateCheck();
      if (rules.card) setTimeout(lateCheck, 1300);
    },
    { once: true }
  );

  // 纯 CSS 调整不重建消息观察器。跨标签收到其他页面的设置也不触发全页重扫。
  const scanKeys = ['enabled', 'labels', 'ads', 'send', 'gifts', 'quietChat', 'navClean', 'aux', 'extras'];
  const syncKeys = ['enabled', 'ads', 'send', 'effects', 'gifts', 'native'];
  let previous, previousCSS;
  function apply(force = false) {
    const changed = (k) => !previous || previous[k] !== prefs[k];
    if (!prefs.enabled) pickStop?.();
    const css = createCSS();
    if (force || previousCSS !== css) {
      setStyle(css);
      previousCSS = css;
    }
    if (force || scanKeys.some(changed)) watch();
    if (force || syncKeys.some(changed)) rules.onApply?.(prefs);
    previous = prefs;
    refreshPanel?.();
  }
  if (isLiveSite)
    window.addEventListener(
      'click',
      (event) => {
        if (
          !prefs.enabled ||
          !prefs.send ||
          !(event.target instanceof Element) ||
          event.target.closest(protectedContent)
        )
          return;
        const el = event.target;
        const btn = el.closest(candidates);
        if (
          el.closest(
            cleanTitle +
              ',.ToolbarGiftCard,.player-face-gift,[data-e2e="gift-btn"],[data-upgrade-intro="giftSender"],.gift_item_gift_bar'
          ) ||
          (btn && giftNames.includes(simple(btn.textContent)))
        ) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      true
    );
  if (typeof GM_addValueChangeListener === 'function')
    GM_addValueChangeListener(key, (_key, _old, value, remote) => {
      if (remote) {
        db = value || {};
        prefs = current();
        apply();
      }
    });
  let route = location.pathname + location.search;
  function pageChange() {
    const path = location.pathname + location.search;
    if (route === path) return;
    pickStop?.();
    route = path;
    kind = pageKind();
    temp.clear();
    prefs = current();
    apply(true);
  }
  function recover() {
    if (document.hidden || !prefs.enabled) return;
    if ((sheet && !document.adoptedStyleSheets.includes(sheet)) || (backup && !backup.isConnected))
      setStyle(createCSS());
    attachRooms();
    rules.onResume?.(prefs);
  }
  // 站点内部跳转及重新挂载样式表的兜底。后台与往返缓存中的页面不轮询。
  let timer;
  function suspend() {
    clearInterval(timer);
    timer = undefined;
    rules.onSuspend?.();
  }
  function startTimer() {
    if (document.hidden || timer !== undefined) return;
    let tick = 0;
    timer = setInterval(() => {
      pageChange();
      if (++tick % 6 === 0) recover();
    }, 1000);
  }
  function resume() {
    if (document.hidden) return;
    pageChange();
    recover();
    startTimer();
  }
  window.addEventListener('popstate', pageChange);
  window.addEventListener('pagehide', () => {
    pickStop?.();
    suspend();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) resume();
    else pageChange();
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? suspend() : resume()));
  apply();
  startTimer();
  if (!topLevel) return;

  // ── 面板样式 ──

  const panelCSS = `
    :host {all:initial!important;color-scheme:light dark!important}
    * {box-sizing:border-box} button,input {font:inherit}
    dialog {
      --bg:#fff;--fg:#152829;--muted:#536466;--line:#e3eaea;--soft:#f0f7f4;--on:#087664;--off:#9aa6aa;
      background:var(--bg);color:var(--fg);padding:0;border:none;border-radius:20px;
      width:min(490px,94vw);max-width:94vw;max-height:91vh;overflow:auto;overscroll-behavior:contain;
      position:fixed;inset:0;margin:auto;box-shadow:0 18px 80px #061d2640;
      font:14px/1.5 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;text-align:left
    }
    @media(prefers-color-scheme:dark) {dialog{--bg:#172326;--fg:#edf5f4;--muted:#bccaca;
      --soft:#203934;--line:#334446;--on:#219c87;--off:#5d7279}}
    dialog::backdrop{background:#061c2880}
    header,footer,label{display:flex;align-items:center;justify-content:space-between;gap:16px}
    header,footer{padding:16px 22px}header{position:sticky;top:0;background:var(--bg);z-index:1}
    h1{margin:0;font-size:21px;font-weight:700}
    small{font-size:12px;line-height:1.55;display:block;color:var(--muted)}
    .badge{padding:4px 10px;background:var(--soft);font-size:13px;border-radius:8px;margin-right:auto}
    label{margin:0 22px;padding:11px 0;cursor:pointer;border-top:1px solid var(--line)}
    label.main{border:0;padding:12px 14px;background:var(--soft);border-radius:12px;margin-bottom:4px}
    label.main+label{border:0}strong{font-size:14px;font-weight:600;display:block;margin-bottom:2px}
    input[type=checkbox]{cursor:pointer;appearance:none;flex:none;width:38px;height:22px;margin:0;
      background:var(--off);border-radius:16px;padding:3px;border:0}
    input[type=checkbox]::before{content:"";display:block;background:white;width:16px;height:16px;border-radius:50%}
    input:checked{background:var(--on)}input:checked::before{transform:translateX(16px)}
    label:has(:disabled){opacity:.52;cursor:default}input:disabled{cursor:default}
    button,summary{cursor:pointer;color:inherit}button{border:0;border-radius:9px;background:var(--soft);padding:8px 13px}
    button:hover{filter:brightness(.94)}button.done{background:var(--on);color:white;min-width:85px}
    button.close{font-size:22px;padding:0;width:32px;height:32px;line-height:30px}
    :focus-visible{outline:2px solid var(--on);outline-offset:3px}
    details{margin:0 22px;padding:9px 0;border-top:1px solid var(--line);font-size:13px}
    input[type=text]{background:var(--bg);color:inherit;padding:9px 10px;border:1px solid var(--off);
      border-radius:8px;display:block;width:100%;margin:8px 0}
    .tip{margin:5px 22px 0;color:var(--muted)}
    footer{border-top:1px solid var(--line);margin-top:15px}
    @media(max-height:700px){header,footer{padding:10px 18px}label{padding:8px 0}}
    .tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 20px 6px;padding:4px;background:var(--soft);border-radius:12px}
    .tabs button{padding:8px 2px;font-size:13px;background:none;white-space:nowrap}
    button[aria-pressed=true]{color:white;background:var(--on)}
    .note{margin:6px 23px 12px;color:var(--muted);font-size:12px}
    label,details label{margin:0 22px;padding:8px 0;gap:6px}
    details label{margin:0}
    details label:first-of-type{margin-top:8px}
    label strong{margin:0;font-size:13px}
    .tip{margin:9px 0}.badge{font-size:12px}
    .row{display:flex;gap:6px;align-items:center;justify-content:space-between;margin:8px 0;flex-wrap:wrap}
    .row button{font-size:12px;padding:7px 11px}
    .row span{overflow-wrap:anywhere;max-width:76%}
    summary{font-weight:600}
    footer{position:sticky;bottom:0;background:var(--bg);gap:6px;padding:12px 20px;margin-top:8px}
    footer button{padding:8px 11px;font-size:13px}
    .done{margin-left:auto}button:disabled{opacity:.52;cursor:default}
    .diag{font-size:13px;line-height:1.8;white-space:pre-wrap;background:var(--soft);padding:12px;border-radius:8px}
    @media(max-width:405px){.tabs{grid-template-columns:repeat(2,1fr)}footer{padding:10px;flex-wrap:wrap}}
  `;
  function element(parent, tag, text, cls) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    parent.appendChild(e);
    return e;
  }

  // ── 设置面板与点选隐藏 ──

  const features = [
    [
      'ads',
      '隐藏推广',
      site === 'huya'
        ? '海报、推广卡和下载引导，尝试使用片头的免费跳过按钮'
        : '海报、广告占位、下载引导和购物入口',
    ],
    ['send', '隐藏送礼和充值入口', '拦截已识别的送礼按钮点击'],
    ['effects', '隐藏礼物特效', '礼物托盘、动画和连击特效'],
    ['gifts', '隐藏送礼消息', '保留普通观众、主播和房管的发言'],
    ['extras', '精简活动和榜单', '排行榜、宝箱、任务和跨房通知'],
    ['quietChat', '过滤聊天系统消息', '隐藏进场、点赞和关注提示'],
    ['badges', '简化聊天装饰', '减少等级、勋章、彩色背景'],
    ['navClean', '精简导航和封面', '减少活动链接、会员入口和荣誉角标'],
    ...(site === 'huya'
      ? []
      : [
          [
            'aux',
            '精简附加按钮',
            {
              bilibili: isBiliLive ? '侧栏的实验室入口' : '顶部的投稿和创作中心',
              douyu: '鱼吧、排行榜、热门视频、发布动态和高能弹幕入口',
              douyin: '侧栏的 AI 抖音和顶部投稿入口',
            }[site],
          ],
        ]),
    ['allDanmu', '隐藏所有画面弹幕', '包括普通弹幕，侧栏聊天不受影响'],
    ['immersion', '收起侧栏和导航', '沉浸观看时隐藏右侧聊天'],
    [
      'carousel',
      site === 'douyu' ? '隐藏分区轮播图' : '隐藏首页轮播图',
      site === 'douyu' ? '保留首页直播播放器' : '为普通视频卡片腾出空间',
    ],
    ['channels', '精简首页分区', '隐藏首页分类入口'],
    ['liveCards', '隐藏首页直播推荐', '保留普通视频卡片'],
    ['recommend', '隐藏相关推荐', '只在支持的播放页生效'],
    ['wide', '视频宽屏布局', '扩展画面并收起右侧栏'],
    [
      'native',
      '联动抖音播放器',
      '根据上方开关关闭送礼信息、快捷键送礼，并屏蔽礼物特效。抖音会记住设置，暂停脚本不会自动还原。',
    ],
    ['activity', '直播间优先显示播放器', '折叠赛事包装页的大图与装饰'],
  ];
  function actualMode() {
    if (!prefs.enabled) return 'off';
    return (
      Object.keys(presets).find((m) => Object.keys(base).every((k) => prefs[k] === presets[m][k])) || 'custom'
    );
  }
  function button(parent, title, fn, cls) {
    const b = element(parent, 'button', title, cls);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function diag() {
    const lines = [
      '静看' +
        versionLabel +
        '  ·  ' +
        names[site] +
        ' / ' +
        pageNames[kind] +
        '  ·  ' +
        (modes[actualMode()] || '自定义'),
    ];
    if (prefs.enabled)
      for (const [k, title] of features) {
        if (!prefs[k]) continue;
        const selectors = [...activeSelectors(k), '[' + marker + '="' + k + '"]'];
        let count;
        try {
          count = document.querySelectorAll(selectors.join(',')).length;
        } catch {
          const matches = new Set();
          for (const selector of selectors) {
            try {
              document.querySelectorAll(selector).forEach((el) => matches.add(el));
            } catch {}
          }
          count = matches.size;
        }
        if (count) lines.push(title + '  ·  ' + count + ' 个匹配节点');
      }
    lines.push('聊天容器  ·  ' + classifiedRoots.size + ' 个');
    if (rules.report)
      for (const [name, value] of rules.report)
        lines.push((site === 'douyin' ? '抖音播放器  ·  ' : '') + name + '  ' + value);
    return lines.join('\n');
  }
  function show() {
    if (dialog?.open) {
      dialog.close();
      return;
    }
    if (!document.body) return;
    pickStop?.();
    const mount = element(document.body, 'div'),
      root = mount.attachShadow({ mode: 'closed' });
    element(root, 'style', panelCSS);
    const box = element(root, 'dialog');
    dialog = box;
    box.setAttribute('aria-labelledby', 'qv-title');
    const header = element(box, 'header');
    element(header, 'h1', '静看', 'title').id = 'qv-title';
    const badge = element(header, 'span', '', 'badge');
    const close = button(header, '×', () => box.close(), 'close');
    close.setAttribute('aria-label', '关闭');
    const tabs = element(box, 'div', '', 'tabs');
    const buttons = new Map();
    for (const [m, name] of Object.entries(modes)) {
      const b = button(tabs, name, () => save(m === 'off' ? { enabled: false } : presets[m]));
      b.dataset.mode = m;
      buttons.set(m, b);
    }
    const note = element(box, 'p', '', 'note'),
      checks = new Map();
    function details(title) {
      const d = element(box, 'details');
      element(d, 'summary', title);
      return d;
    }
    function check(parent, k, title, detail) {
      const label = element(parent, 'label');
      const body = element(label, 'span');
      element(body, 'strong', title);
      if (detail) element(body, 'small', detail);
      const cb = element(label, 'input');
      cb.type = 'checkbox';
      cb.setAttribute('role', 'switch');
      cb.setAttribute('aria-label', title);
      cb.name = k;
      cb.onchange = () => save({ [k]: cb.checked });
      checks.set(k, cb);
    }
    for (const row of features.slice(0, 5)) check(box, ...row);
    const more = details('聊天、弹幕与页面布局');
    for (const row of features.slice(5)) {
      const k = row[0];
      if (k === 'native' && (host !== 'live.douyin.com' || kind !== 'live')) continue;
      if (
        ['carousel', 'channels', 'liveCards', 'recommend', 'activity', 'wide'].includes(k) &&
        !rules[k] &&
        !rules[k + 'Style'] &&
        !(k === 'wide' && site === 'bilibili' && kind === 'video')
      )
        continue;
      check(more, ...row);
    }
    const custom = details('自定义隐藏与撤销');
    const pick = button(element(custom, 'div', '', 'row'), '点选网页元素  ·  Alt + Shift + X', () => {
      box.close();
      startPick();
    });
    element(custom, 'small', '点击元素后预览范围。可仅隐藏一次，也可以保存到同类页面或整个域名。');
    const items = element(custom, 'div');
    const entry = element(custom, 'input');
    entry.type = 'text';
    entry.maxLength = 240;
    entry.autocomplete = 'off';
    entry.placeholder = '例如  下载客户端，领福利';
    entry.setAttribute('aria-label', '额外隐藏的按钮');
    element(custom, 'small', '用逗号分隔，只匹配按钮和导航完整文字。自定义文字按平台保存。');
    const commit = () => {
      if (entry.value !== prefs.labels) save({ labels: entry.value });
    };
    entry.onchange = commit;
    entry.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        commit();
        entry.blur();
      }
    };
    const diagBox = details('运行诊断与设置范围');
    const data = element(diagBox, 'p', '', 'diag');
    const getDiag = () => {
      data.textContent = diag();
    };
    diagBox.ontoggle = () => {
      if (diagBox.open) getDiag();
    };
    element(
      diagBox,
      'small',
      '显示本页当前能匹配到的节点，不累计已滚出聊天区的消息。嵌入式播放器单独运行。',
      'tip'
    );
    const actions = element(diagBox, 'div', '', 'row');
    button(actions, '刷新统计', getDiag);
    button(actions, '设为本平台默认', () => {
      const d = { ...prefs };
      delete d.labels;
      db.default = d;
      db.paused = false;
      writeDB();
      info.textContent = '已保存。其他已单独设置过的页面类型继续使用自己的配置。';
    });
    button(actions, '跟随平台默认', () => {
      if (db.pages) delete db.pages[kind];
      db.paused = false;
      writeDB();
    });
    const info = element(diagBox, 'small', '开关仅影响当前页面类型。隐藏入口不能限制账户消费。', 'tip');
    const footer = element(box, 'footer');
    button(footer, '恢复默认', () => save(base));
    button(footer, '撤销点选', undo);
    button(footer, '完成', () => box.close(), 'done');
    for (const evt of ['keypress', 'keydown', 'keyup']) box.addEventListener(evt, (e) => e.stopPropagation());
    box.addEventListener(
      'close',
      () => {
        commit();
        mount.remove();
        if (dialog === box) {
          dialog = undefined;
          refreshPanel = undefined;
        }
      },
      { once: true }
    );
    refreshPanel = () => {
      const mode = actualMode();
      badge.textContent = names[site] + ' · ' + pageNames[kind] + (versionLabel ? ' ·' + versionLabel : '');
      for (const [m, b] of buttons) b.setAttribute('aria-pressed', String(m === mode));
      note.textContent = !prefs.enabled
        ? db.paused
          ? '本平台已暂停，选择模式即可恢复。'
          : '此页已还原，选择其他模式重新开启。'
        : (mode === 'custom' ? '自定义 · ' : '') +
          (prefs.allDanmu ? '隐藏画面弹幕' : '保留普通弹幕') +
          '，' +
          (prefs.immersion ? '收起侧栏聊天' : '保留侧栏聊天') +
          '。更改按页面类型保存。';
      for (const [k, c] of checks) {
        c.checked = !!prefs[k];
        c.disabled = !prefs.enabled;
      }
      pick.disabled = !prefs.enabled;
      entry.value = prefs.labels;
      entry.disabled = !prefs.enabled || !prefs.ads;
      items.replaceChildren();
      const list = Array.isArray(db.picks) ? db.picks : [];
      for (const p of list) {
        const row = element(items, 'div', '', 'row');
        element(row, 'span', p.host + ' · ' + (pageNames[p.kind] || '全部') + ' ' + p.selector);
        button(row, '移除', () => {
          db.picks = list.filter((q) => q !== p);
          writeDB();
        });
      }
      if (temp.size)
        button(element(items, 'div', '', 'row'), '清除本次点选 (' + temp.size + ')', () => {
          temp.clear();
          apply(true);
        });
      if (diagBox.open) getDiag();
    };
    refreshPanel();
    box.showModal();
  }
  function undo() {
    if (temp.size) {
      temp.delete([...temp].at(-1));
      apply(true);
      return;
    }
    const picks = db.picks || [];
    for (let i = picks.length - 1; i >= 0; i--) {
      if (picks[i].host === host && (!picks[i].kind || picks[i].kind === kind)) {
        picks.splice(i, 1);
        writeDB();
        break;
      }
    }
  }
  function uniqueSelector(el) {
    const valid = (s) => /^[a-zA-Z_][\w-]{2,65}$/.test(s) && !/[0-9]{6}/.test(s);
    let path = '';
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      let part = '';
      if (valid(n.id)) part = '#' + n.id;
      else if (valid(n.getAttribute('data-e2e') || ''))
        part = '[data-e2e="' + n.getAttribute('data-e2e') + '"]';
      else {
        const classes = [...n.classList]
          .filter((c) => valid(c) && !/^is-|active|hover|selected|hidden|^css-/.test(c))
          .slice(0, 3);
        if (classes.length) part = n.localName + '.' + classes.join('.');
      }
      if (!part && !path) return '';
      path = (part || n.localName) + (path ? ' > ' + path : '');
      if (!safeSelector(path)) break;
      if (part) {
        const found = document.querySelectorAll(path);
        if (found.length === 1 && found[0] === el) return path;
      }
      if (path.split(' > ').length >= 4) break;
    }
    return '';
  }
  function startPick() {
    if (pickStop) {
      pickStop();
      return;
    }
    if (!prefs.enabled || !document.body) {
      show();
      return;
    }
    const mount = element(document.body, 'div');
    const root = mount.attachShadow({ mode: 'closed' });
    element(
      root,
      'style',
      `
      :host{all:initial!important;display:block!important;position:fixed!important;inset:0!important;z-index:2147483647!important;cursor:crosshair!important}
      .shade{position:absolute;inset:0;background:#1234}.rect{position:fixed;outline:3px solid #17d5a1;pointer-events:none;background:#0ba78133}
      .bar{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:12px 14px;position:absolute;left:50%;transform:translateX(-50%);bottom:18px;border-radius:13px;background:#142e31;color:#fff;box-shadow:0 8px 38px #0005;font:14px system-ui;cursor:auto;width:max-content;max-width:92vw}
      button{border:0;border-radius:7px;padding:8px 12px;background:#297564;color:#fff;cursor:pointer;font:inherit}button:disabled{opacity:.42;cursor:default}button:hover{background:#128575}
      span{max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      :host([data-through]){pointer-events:none!important}
    `
    );
    const shade = element(root, 'div', '', 'shade'),
      rect = element(root, 'div', '', 'rect'),
      bar = element(root, 'div', '', 'bar');
    const note = element(bar, 'span', '点击选择，Esc 退出');
    let selected,
      locked = false,
      path = '',
      stack = [];
    const safe = (el) =>
      el instanceof HTMLElement &&
      el.isConnected &&
      el !== mount &&
      el !== document.documentElement &&
      el !== document.body &&
      !el.closest(controls + ',input,textarea,video,main > video,[contenteditable=true]') &&
      !el.matches('canvas,iframe,audio,main') &&
      !el.querySelector(protectedChild + ',' + controls + ',canvas') &&
      withinViewport(el);
    function withinViewport(el) {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.width * rect.height < innerWidth * innerHeight * 0.8;
    }
    const grow = button(bar, '扩大', () => {
      if (safe(selected?.parentElement)) {
        stack.push(selected);
        paint(selected.parentElement);
      }
    });
    const shrink = button(bar, '缩小', () => {
      if (stack.length) paint(stack.pop());
    });
    const once = button(bar, '仅本次', () => {
      if (locked && safe(selected)) {
        temp.add(selected);
        mark(selected, 'pick');
        stop();
      }
    });
    const savePick = (scope) => {
      if (!locked || !safe(selected) || !path || uniqueSelector(selected) !== path) return;
      db.picks = [...(db.picks || []), { selector: path, host, kind: scope === 'page' ? kind : '' }].slice(-60);
      stop();
      writeDB();
    };
    const same = button(bar, '同类页面', () => savePick('page')),
      siteBtn = button(bar, '此域名', () => savePick('site'));
    button(bar, '取消', () => stop());
    function paint(el) {
      selected = el;
      rect.hidden = !el;
      if (el) {
        const b = el.getBoundingClientRect();
        Object.assign(rect.style, {
          left: b.x + 'px',
          top: b.y + 'px',
          width: b.width + 'px',
          height: b.height + 'px',
        });
      }
      path = locked && el ? uniqueSelector(el) : '';
      note.textContent = !locked ? '点击选择，Esc 退出' : path || '没有唯一标识，可扩大范围或仅本次隐藏';
      note.title = path;
      grow.disabled = !locked || !safe(el?.parentElement);
      shrink.disabled = !stack.length;
      once.disabled = !locked;
      same.disabled = siteBtn.disabled = !path;
    }
    function beneath(e) {
      mount.setAttribute('data-through', '');
      let el = document.elementFromPoint(e.clientX, e.clientY);
      mount.removeAttribute('data-through');
      if (el && !(el instanceof HTMLElement)) el = el.closest('button,a,div,span');
      return safe(el) ? el : null;
    }
    let frame, point;
    function stopPreview() {
      if (frame != null) cancelAnimationFrame(frame);
      frame = null;
      point = null;
    }
    shade.onpointermove = (e) => {
      if (locked) return;
      point = e;
      if (frame == null)
        frame = requestAnimationFrame(() => {
          frame = null;
          if (!locked && point) paint(beneath(point));
          point = null;
        });
    };
    shade.onclick = (e) => {
      stopPreview();
      e.preventDefault();
      e.stopPropagation();
      const el = beneath(e);
      stack = [];
      locked = !!el;
      paint(el);
    };
    function escape(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        stop();
      }
    }
    function stop() {
      stopPreview();
      mount.remove();
      window.removeEventListener('keydown', escape, true);
      pickStop = undefined;
    }
    pickStop = stop;
    window.addEventListener('keydown', escape, true);
    paint(null);
  }
  GM_registerMenuCommand('静看 · ' + names[site] + '设置' + versionLabel, show);
  GM_registerMenuCommand('静看 · 暂停 / 恢复本站', () => {
    db.paused = !db.paused;
    writeDB();
  });
  GM_registerMenuCommand('静看 · 点选隐藏', startPick);
  GM_registerMenuCommand('静看 · 撤销点选', undo);
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !['KeyV', 'KeyX'].includes(e.code) ||
        !e.altKey ||
        !e.shiftKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        e.isComposing ||
        e.target?.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) ||
        (dialog?.open && e.code === 'KeyX')
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code === 'KeyV') show();
      else startPick();
    },
    true
  );
})();
