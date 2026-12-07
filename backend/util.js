/**
 * 中国农业银行主题网站 - 通用工具函数
 * 姓名：王一鸣    学号：24002060518    时间：2026-11-20
 */
'use strict';

const crypto = require('node:crypto');

/** 统一响应结构：{ code, message, data } */
function wangSend(res, code, message, data, httpStatus) {
  const body = JSON.stringify({ code, message, data: data === undefined ? null : data });
  res.writeHead(httpStatus || 200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
  });
  res.end(body);
}

function wangOk(res, data, message) {
  wangSend(res, 0, message || 'ok', data === undefined ? null : data, 200);
}

function wangFail(res, code, message, httpStatus) {
  wangSend(res, code, message, null, httpStatus || 200);
}

/** 解析时间：统一使用 YYYY-MM-DD HH:mm:ss */
function wangNow() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function wangDateOffset(days) {
  const d = new Date(Date.now() + days * 86400000);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** scrypt 加盐哈希，数据库中不保存明文密码 */
function wangHashPassword(password, salt) {
  const realSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), realSalt, 64).toString('hex');
  return { salt: realSalt, hash };
}

function wangVerifyPassword(password, salt, hash) {
  const calc = crypto.scryptSync(String(password), salt, 64).toString('hex');
  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function wangToken() {
  return crypto.randomBytes(24).toString('hex');
}

/** 读取请求体 JSON（限制 1MB） */
function wangReadBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('请求体过大'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('JSON 格式错误'));
      }
    });
    req.on('error', reject);
  });
}

/** 从请求头解析 token */
function wangGetToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return '';
}

function wangEscapeHtml(str) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(str).replace(/[&<>"']/g, (c) => map[c]);
}

module.exports = {
  wangSend,
  wangOk,
  wangFail,
  wangNow,
  wangDateOffset,
  wangHashPassword,
  wangVerifyPassword,
  wangToken,
  wangReadBody,
  wangGetToken,
  wangEscapeHtml
};
