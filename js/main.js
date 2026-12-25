/* ============================================================
   小米商城首页 - 交互脚本
   1. 主视觉轮播
   2. 商品搜索（定位 + 高亮）
   3. 回到顶部
   4. 购物车提示
   5. 图片懒加载
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 小工具：全局提示条 ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-show');
    }, 2200);
  }

  /* ============================================================
     1. 主视觉轮播：自动播放 + 左右按钮 + 圆点 + 悬停暂停
     ============================================================ */
  (function initSlider() {
    var slider = document.getElementById('slider');
    var track = document.getElementById('sliderTrack');
    var dotsBox = document.getElementById('sliderDots');
    var btnPrev = document.getElementById('btnPrev');
    var btnNext = document.getElementById('btnNext');
    if (!slider || !track || !dotsBox) return;

    var total = track.children.length;
    var index = 0;
    var timer = null;
    var INTERVAL = 5000;

    // 生成圆点
    for (var i = 0; i < total; i++) {
      var dot = document.createElement('i');
      dot.dataset.i = String(i);
      dot.setAttribute('title', '第 ' + (i + 1) + ' 张');
      if (i === 0) dot.className = 'is-active';
      dotsBox.appendChild(dot);
    }

    function render() {
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      for (var j = 0; j < dotsBox.children.length; j++) {
        dotsBox.children[j].className = (j === index) ? 'is-active' : '';
      }
    }

    function go(step) {
      index = (index + step + total) % total;
      render();
    }

    function play() {
      stop();
      timer = setInterval(function () { go(1); }, INTERVAL);
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    if (btnPrev) btnPrev.addEventListener('click', function () { go(-1); play(); });
    if (btnNext) btnNext.addEventListener('click', function () { go(1); play(); });

    dotsBox.addEventListener('click', function (e) {
      if (e.target.tagName !== 'I') return;
      index = Number(e.target.dataset.i) || 0;
      render();
      play();
    });

    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', play);

    // 键盘左右方向键翻页（聚焦轮播区域时）
    slider.setAttribute('tabindex', '0');
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(-1); play(); }
      if (e.key === 'ArrowRight') { go(1); play(); }
    });

    // 页面切到后台时暂停，回来再继续
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); } else { play(); }
    });

    render();
    play();
  })();

  /* ============================================================
     2. 商品搜索：在楼层中查找并定位、高亮
     ============================================================ */
  (function initSearch() {
    var form = document.getElementById('searchForm');
    var input = document.getElementById('searchInput');
    if (!form || !input) return;

    var cards = Array.prototype.slice.call(document.querySelectorAll('.goods-card'));
    var floors = Array.prototype.slice.call(document.querySelectorAll('.floor'));

    function clearHits() {
      cards.forEach(function (c) { c.classList.remove('is-hit'); });
      floors.forEach(function (f) { f.classList.remove('is-hit'); });
    }

    function doSearch() {
      var q = input.value.trim();
      clearHits();

      if (!q) {
        form.classList.add('is-empty');
        setTimeout(function () { form.classList.remove('is-empty'); }, 320);
        toast('请输入要搜索的商品名称');
        return;
      }

      var key = q.toLowerCase();
      var hits = cards.filter(function (card) {
        var name = (card.dataset.name || '') + ' ' + (card.querySelector('.goods-name') || {}).textContent + ' ' + (card.querySelector('.goods-desc') || {}).textContent;
        return name.toLowerCase().indexOf(key) > -1;
      });

      if (!hits.length) {
        toast('没有找到与「' + q + '」相关的商品，换个关键词试试');
        return;
      }

      hits.forEach(function (card) {
        card.classList.add('is-hit');
        var floor = card.closest('.floor');
        if (floor) floor.classList.add('is-hit');
      });

      hits[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('找到 ' + hits.length + ' 件与「' + q + '」相关的商品');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      doSearch();
    });

    // 输入框清空时移除高亮
    input.addEventListener('input', function () {
      if (!input.value.trim()) clearHits();
    });

    // Esc 清空搜索
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        input.value = '';
        clearHits();
      }
    });
  })();

  /* ============================================================
     3. 回到顶部：滚动超过一屏后出现
     ============================================================ */
  (function initToTop() {
    var btn = document.getElementById('toTop');
    if (!btn) return;

    var ticking = false;

    function update() {
      var show = window.pageYOffset > 600;
      btn.classList.toggle('is-show', show);
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    update();
  })();

  /* ============================================================
     4. 购物车：数量展示与点击提示（静态演示，无后端）
     ============================================================ */
  (function initCart() {
    var count = 0;
    var badge = document.getElementById('cartCount');
    var topCart = document.getElementById('topCart');
    var dockCart = document.getElementById('dockCart');

    function showCart() {
      if (count === 0) {
        toast('购物车还是空的，先去挑一台吧');
      } else {
        toast('购物车里有 ' + count + ' 件商品');
      }
    }

    if (badge) badge.textContent = String(count);
    if (topCart) topCart.addEventListener('click', function (e) { e.preventDefault(); showCart(); });
    if (dockCart) dockCart.addEventListener('click', function (e) { e.preventDefault(); showCart(); });
  })();

  /* ============================================================
     5. 图片懒加载：首屏主视觉立即加载，其余延迟加载
     ============================================================ */
  (function initLazy() {
    var imgs = document.querySelectorAll('img');
    Array.prototype.forEach.call(imgs, function (img, i) {
      if (!img.closest('.slider') && i > 0) {
        img.setAttribute('loading', 'lazy');
      }
      img.addEventListener('error', function () {
        img.style.background = '#f7f7f7';
      });
    });
  })();

})();
