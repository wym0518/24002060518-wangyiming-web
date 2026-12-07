/**
 * 中国农业银行主题网站 - 关于页面脚本
 * 姓名：王一鸣    学号：24002060518    时间：2026-12-04
 * 功能：FAQ 手风琴、锚点定位
 */
'use strict';

(function () {
  const faq = document.getElementById('wangFaq');
  if (!faq) return;

  function setHeight(item) {
    const answer = item.querySelector('.wang-faq__a');
    answer.style.maxHeight = item.classList.contains('is-open') ? answer.scrollHeight + 'px' : '0px';
  }

  faq.querySelectorAll('.wang-faq__item').forEach((item) => {
    setHeight(item);
    item.querySelector('.wang-faq__q').addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      faq.querySelectorAll('.wang-faq__item').forEach((other) => {
        other.classList.remove('is-open');
        setHeight(other);
      });
      if (willOpen) {
        item.classList.add('is-open');
        setHeight(item);
      }
    });
  });

  window.addEventListener('resize', () => {
    faq.querySelectorAll('.wang-faq__item.is-open').forEach(setHeight);
  });
})();
