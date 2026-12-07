/**
 * 中国农业银行主题网站 - 首页脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-11-29
 * 功能：首页轮播图、Canvas 背景粒子、产品选项卡、数据统计、资讯渲染、利率卡片
 */
'use strict';

(function () {
  const ui = window.wangUi;
  const api = window.wangApi;

  /* ------------------------------ 轮播图 ------------------------------ */
  const slides = [
    {
      eyebrow: '服务乡村振兴',
      title: '金融活水<br><em>润泽沃野</em>',
      desc: '从田间地头到城市街巷，以稳健的金融服务连接产业与生活，让每一份托付都有回响。',
      link: 'list.html?category=rural',
      cta: '探索惠农产品'
    },
    {
      eyebrow: '财富管理',
      title: '稳健配置<br><em>与您同行</em>',
      desc: '覆盖现金管理、固收增强到多元配置的产品体系，按您的期限与风险偏好量身选择。',
      link: 'list.html?category=wealth',
      cta: '查看理财产品'
    },
    {
      eyebrow: '数字金融',
      title: '数字农行<br><em>智启未来</em>',
      desc: '手机银行、智能客服与线上信贷协同服务，让金融触手可及，随时随地响应所需。',
      link: 'ai.html',
      cta: '咨询智能客服'
    }
  ];

  const hero = document.getElementById('wangHero');
  if (hero) {
    const slideEls = hero.querySelectorAll('.wang-hero__slide');
    const dots = hero.querySelectorAll('.wang-hero__dot');
    const titleEl = document.getElementById('wangHeroTitle');
    const eyebrowEl = document.getElementById('wangHeroEyebrow');
    const descEl = document.getElementById('wangHeroDesc');
    const linkEl = document.getElementById('wangHeroLink');
    const contentEl = document.getElementById('wangHeroContent');
    let index = 0;
    let timer = null;
    let running = true;

    function goTo(next) {
      index = (next + slides.length) % slides.length;
      slideEls.forEach((el, i) => el.classList.toggle('is-active', i === index));
      dots.forEach((el, i) => {
        el.classList.remove('is-active');
        if (i === index) {
          void el.offsetWidth;
          el.classList.add('is-active');
        }
      });
      const data = slides[index];
      contentEl.style.opacity = '0';
      contentEl.style.transform = 'translateY(12px)';
      setTimeout(() => {
        eyebrowEl.textContent = data.eyebrow;
        titleEl.innerHTML = data.title;
        descEl.textContent = data.desc;
        linkEl.href = data.link;
        linkEl.innerHTML = data.cta + ' <i class="wang-icon icon-arrow-right"></i>';
        contentEl.style.transition = 'opacity .6s ease, transform .6s ease';
        contentEl.style.opacity = '1';
        contentEl.style.transform = 'translateY(0)';
      }, 220);
    }

    function play() {
      stop();
      timer = setInterval(() => {
        if (running && !document.hidden) goTo(index + 1);
      }, 6000);
    }
    function stop() {
      if (timer) clearInterval(timer);
      timer = null;
    }

    dots.forEach((dot) => dot.addEventListener('click', () => {
      goTo(Number(dot.dataset.slide));
      play();
    }));
    hero.querySelectorAll('[data-dir]').forEach((btn) => btn.addEventListener('click', () => {
      goTo(index + Number(btn.dataset.dir));
      play();
    }));
    hero.addEventListener('mouseenter', () => { running = false; });
    hero.addEventListener('mouseleave', () => { running = true; });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else play();
    });
    play();
  }

  /* ------------------------------ Canvas 背景粒子 ------------------------------ */
  const canvas = document.getElementById('wangHeroCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let width = 0;
    let height = 0;
    let particles = [];
    let raf = null;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(64, Math.round(width / 22));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.7 + 0.7,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        a: Math.random() * 0.45 + 0.15
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(232, 214, 173, ${p.a})`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 132) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(198, 164, 94, ${(1 - dist / 132) * 0.13})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      });
      raf = requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener('resize', ui.debounce(resize, 200));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
      } else {
        raf = requestAnimationFrame(draw);
      }
    });
  }

  /* ------------------------------ 利率卡片 ------------------------------ */
  const rateDate = document.getElementById('wangRateDate');
  if (rateDate) {
    api.rates().then((data) => {
      rateDate.textContent = data.updatedAt;
      const deposit = data.deposit || [];
      const loan = data.loan || [];
      const one = deposit.find((r) => r.term === '一年');
      const three = deposit.find((r) => r.term === '三年');
      const house = loan.find((r) => r.name.indexOf('住房') >= 0);
      const setRate = (id, value) => {
        const el = document.getElementById(id);
        if (el && value !== undefined) el.innerHTML = Number(value).toFixed(2) + '<small>%</small>';
      };
      setRate('wangRateOne', one && one.rate);
      setRate('wangRateThree', three && three.rate);
      setRate('wangRateLoan', house && house.rate);
    }).catch(() => {});
  }

  /* ------------------------------ 首页产品选项卡 ------------------------------ */
  const tabs = document.getElementById('wangHomeTabs');
  const grid = document.getElementById('wangHomeProducts');
  if (tabs && grid) {
    let current = 'all';

    function loadProducts(category) {
      grid.innerHTML = '<div class="wang-skeleton"><div class="wang-skeleton__media"></div><div class="wang-skeleton__body"><div class="wang-skeleton__line" style="width:60%"></div><div class="wang-skeleton__line" style="width:85%"></div><div class="wang-skeleton__line" style="width:45%"></div></div></div><div class="wang-skeleton"><div class="wang-skeleton__media"></div><div class="wang-skeleton__body"><div class="wang-skeleton__line" style="width:55%"></div><div class="wang-skeleton__line" style="width:80%"></div><div class="wang-skeleton__line" style="width:50%"></div></div></div><div class="wang-skeleton"><div class="wang-skeleton__media"></div><div class="wang-skeleton__body"><div class="wang-skeleton__line" style="width:65%"></div><div class="wang-skeleton__line" style="width:75%"></div><div class="wang-skeleton__line" style="width:40%"></div></div></div>';
      api.products({ page: 1, size: 3, category: category === 'all' ? 'all' : category, sort: 'sales' })
        .then((data) => {
          if (!data.list.length) {
            grid.innerHTML = '<div class="wang-empty" style="grid-column:1/-1"><i class="wang-icon icon-search"></i><p>该分类暂无在售产品</p></div>';
            return;
          }
          grid.innerHTML = data.list.map(ui.productCard).join('');
        })
        .catch((err) => {
          grid.innerHTML = '<div class="wang-empty" style="grid-column:1/-1"><p>' + ui.escape(err.message) + '</p></div>';
        });
    }

    tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn || btn.dataset.cat === current) return;
      current = btn.dataset.cat;
      tabs.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('is-active', b === btn));
      loadProducts(current);
    });
    loadProducts('all');
  }

  /* ------------------------------ 数据统计 ------------------------------ */
  const statsWrap = document.getElementById('wangHomeStats');
  if (statsWrap) {
    api.stats().then((data) => {
      const values = [data.productCount, data.branchCount, data.cityCount, data.messageCount];
      const spans = statsWrap.querySelectorAll('[data-count]');
      spans.forEach((el, i) => { el.dataset.count = values[i] || 0; });
      animateCounters();
    }).catch(() => animateCounters());

    function animateCounters() {
      const items = statsWrap.querySelectorAll('[data-count]');
      const start = (el) => {
        const target = Number(el.dataset.count) || 0;
        const duration = 1200;
        const begin = performance.now();
        const tick = (now) => {
          const progress = Math.min(1, (now - begin) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(target * eased).toLocaleString('zh-CN');
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              items.forEach(start);
              io.disconnect();
            }
          });
        }, { threshold: 0.3 });
        io.observe(statsWrap);
      } else {
        items.forEach(start);
      }
    }
  }

  /* ------------------------------ 资讯 ------------------------------ */
  const newsWrap = document.getElementById('wangHomeNews');
  if (newsWrap) {
    api.news({ page: 1, size: 3 }).then((data) => {
      newsWrap.innerHTML = data.list.map((item) => `
        <article class="wang-news__card">
          <a class="wang-news__media" href="search.html?kw=${encodeURIComponent(item.category)}">
            <img src="${ui.escape(item.image || 'images/news-rural.jpg')}" alt="${ui.escape(item.title)}" loading="lazy">
            <span class="wang-news__date">${ui.escape(item.published_at)}</span>
          </a>
          <div class="wang-news__body">
            <p class="wang-news__cat">${ui.escape(item.category)}</p>
            <h3 class="wang-news__title">${ui.escape(item.title)}</h3>
            <p class="wang-news__desc">${ui.escape(item.summary)}</p>
            <div class="wang-news__foot"><span>阅读 ${ui.formatNumber(item.views)}</span><a class="wang-textlink" href="search.html?kw=${encodeURIComponent(item.category)}">查看相关 <i class="wang-icon icon-arrow-right"></i></a></div>
          </div>
        </article>`).join('');
    }).catch(() => {
      newsWrap.innerHTML = '<div class="wang-empty" style="grid-column:1/-1"><p>资讯加载失败，请刷新重试</p></div>';
    });
  }
})();
