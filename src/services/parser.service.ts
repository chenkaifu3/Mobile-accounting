import type { PlatformRule, PaymentPlatform, ParsedTransaction } from '../types';

// 平台识别规则
export const platformRules: Record<PaymentPlatform, PlatformRule> = {
  alipay: {
    keywords: ['支付宝', '付款成功', '转账成功', 'alipay', '支付成功', '余额宝', '账单管理'],
    amountPattern: /[－-]?\s*[¥￥]?\s*(\d+(?:,\d{3})*(?:\.\d{2}))/,
    datePattern: /(\d{4}\s*[-/年]\s*\d{1,2}\s*[-/月]\s*\d{1,2}\s*[日]?\s*\d{1,2}\s*:\s*\d{1,2}(?::\s*\d{1,2})?)/,
    merchantPattern: /(?:商品|备注|摘要|付款给|收款方|商家)[:：\s]*(.+?)(?:\n|$)/,
  },
  wechat: {
    keywords: ['微信支付', '转账', '收款', '微信转账', '零钱', '财付通', '交易单号'],
    amountPattern: /[－-]?\s*[¥￥]?\s*(\d+(?:,\d{3})*(?:\.\d{2}))/,
    datePattern: /(\d{1,2}\s*月\s*\d{1,2}\s*日\s*\d{1,2}\s*:\s*\d{1,2}|\d{4}\s*[-/年]\s*\d{1,2}\s*[-/月]\s*\d{1,2}\s*[日]?\s*\d{1,2}\s*:\s*\d{1,2}(?::\s*\d{1,2})?)/,
    merchantPattern: /(?:商品|备注|摘要|向|收款方|商户|商家)[:：\s]*(.+?)(?:\n|$)/,
  },
  bank: {
    keywords: ['银行', '交易成功', '消费', '支出', '银联', '交易账号', '币种', '交易流水', '对方账户'],
    amountPattern: /[－-]?\s*[¥￥]?\s*(\d+(?:,\d{3})*(?:\.\d{2}))/,
    datePattern: /(\d{4}\s*[-/年]\s*\d{1,2}\s*[-/月]\s*\d{1,2}\s*[日]?\s*\d{1,2}\s*:\s*\d{1,2}(?::\s*\d{1,2})?)/,
    merchantPattern: /(?:商品|备注|摘要|商户|交易对方|收款方|对方账户)[:：\s]*(.+?)(?:\n|$)/,
  },
  unknown: {
    keywords: [],
    amountPattern: /[－-]?\s*[¥￥]?\s*(\d+(?:,\d{3})*(?:\.\d{2}))/,
    datePattern: /(\d{4}\s*[-/年]\s*\d{1,2}\s*[-/月]\s*\d{1,2}\s*[日]?\s*\d{1,2}\s*:\s*\d{1,2}(?::\s*\d{1,2})?)/,
    merchantPattern: /(.+)/,
  },
};

export class ParserService {
  // 识别支付平台
  detectPlatform(text: string): PaymentPlatform {
    const lowerText = text.toLowerCase();
    const hasAny = (keywords: string[]) =>
      keywords.some((keyword) => lowerText.includes(keyword.toLowerCase()));

    // 优先识别明显特征，避免通用词导致误判
    if (hasAny(['微信支付', '财付通', '零钱', '微信', 'wechat'])) {
      return 'wechat';
    }
    if (hasAny(['支付宝', 'alipay'])) {
      return 'alipay';
    }
    if (hasAny(['银联', '银行卡', '交易账号', '交易流水', '对方账户'])) {
      return 'bank';
    }
    const scores: Record<PaymentPlatform, number> = {
      alipay: 0,
      wechat: 0,
      bank: 0,
      unknown: 0,
    };

    for (const [platform, rule] of Object.entries(platformRules)) {
      for (const keyword of rule.keywords) {
        if (lowerText.includes(keyword.toLowerCase())) {
          scores[platform as PaymentPlatform] += 1;
        }
      }
    }

    let best: PaymentPlatform = 'unknown';
    let maxScore = 0;
    for (const [platform, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        best = platform as PaymentPlatform;
      }
    }

    return best;
  }

  // 提取金额
  extractAmount(text: string, platform: PaymentPlatform): number | undefined {
    const rule = platformRules[platform];
    const match = text.match(rule.amountPattern);

    if (match && match[1]) {
      // 移除千分位逗号并转换为数字
      const amountStr = match[1].replace(/,/g, '');
      const amount = parseFloat(amountStr);
      return isNaN(amount) ? undefined : Math.abs(amount);
    }

    return undefined;
  }

  // 提取日期
  extractDate(text: string, platform: PaymentPlatform): Date | undefined {
    const rule = platformRules[platform];
    const match = text.match(rule.datePattern);

    if (!match || !match[1]) return undefined;

    let dateStr = match[1].replace(/\s+/g, '');

    // 处理中文日期格式
    dateStr = dateStr
      .replace(/年/g, '-')
      .replace(/月/g, '-')
      .replace(/日/g, ' ');

    dateStr = dateStr.replace(
      /^(\d{4}-\d{1,2}-\d{1,2})(\d{1,2}:\d{1,2}(?::\d{1,2})?)$/,
      '$1 $2'
    );

    try {
      const date = new Date(dateStr);
      return isNaN(date.getTime()) ? undefined : date;
    } catch {
      return undefined;
    }
  }

  // 提取备注/商品信息
  extractMerchant(text: string, platform: PaymentPlatform): string | undefined {
    const stopWords = [
      '支付成功', '交易成功', '当前状态', '支付时间', '交易时间', '商品', '收单机构',
      '支付方式', '交易单号', '商户单号', '账单管理', '账单分类', '标签和备注',
      '计入收支', '联系商家', '余额', '对方账户', '摘要', '交易类型', '交易账号',
      '币种', '交易流水', '复制该单号', '立即领取', '记录', '往来', '添加',
      '交易服务', '订单有疑惑', '在此商户的交易', '发起群收款', '本服务由财付通提供',
      '支付奖励', '订单号', '商家订单号', '闪购', '淘宝闪购', '商品说明', '单号', '说明',
    ];
    const lines = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 1);
    const amountLine = /[¥￥]?\s*-?\d+(?:,\d{3})*(?:\.\d{2})/;
    const dateLine = /\d{4}[-/年]\d{1,2}[-/月]\d{1,2}[日]?\s*\d{1,2}:\d{1,2}/;
    const idLine = /\d{10,}/;
    const isValidCandidate = (line: string) => {
      if (stopWords.some((word) => line.includes(word))) return false;
      if (amountLine.test(line)) return false;
      if (dateLine.test(line)) return false;
      if (idLine.test(line)) return false;
      if (/^[②③④⑤⑥⑦⑧⑨⑩]/.test(line)) return false;
      if (line.length > 30) return false;
      return true;
    };

    const labelPriority = platform === 'bank'
      ? [
          '摘要',
          '商品说明',
          '商品',
          '备注',
          '商户全称',
          '商户',
          '商家',
          '收款方',
          '付款给',
          '交易对方',
          '对方账户',
        ]
      : [
          '商品说明',
          '商品',
          '摘要',
          '备注',
          '商户全称',
          '商户',
          '商家',
          '收款方',
          '付款给',
          '交易对方',
          '对方账户',
        ];
    for (const label of labelPriority) {
      const labelPattern = new RegExp(`^${label}[:：\\s]*(.*)$`);
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        if (!labelPattern.test(line)) continue;
        if (line.includes('单号') || line.includes('订单号')) continue;

        const inlineValue = line.replace(labelPattern, '$1').trim();
        if (inlineValue && isValidCandidate(inlineValue)) {
          return inlineValue;
        }

        for (let j = i + 1; j < lines.length; j += 1) {
          const nextLine = lines[j];
          if (labelPriority.some((l) => new RegExp(`^${l}[:：\\s]*`).test(nextLine))) {
            break;
          }
          if (isValidCandidate(nextLine)) return nextLine;
        }
      }
    }

    const filtered = lines.filter((line) => {
      if (stopWords.some((word) => line.includes(word))) return false;
      if (amountLine.test(line)) return false;
      if (dateLine.test(line)) return false;
      if (idLine.test(line)) return false;
      if (/^[②③④⑤⑥⑦⑧⑨⑩]/.test(line)) return false;
      if (line.length > 30) return false;
      return true;
    });
    const preferred = filtered.find((line) => /订单|店|专卖|外卖|闪购/.test(line));
    return preferred || undefined;
  }

  // 解析OCR文本
  parseTransaction(ocrText: string): ParsedTransaction {
    const cleanedText = this.cleanText(ocrText);
    const platform = this.detectPlatform(cleanedText);
    const amount = this.extractAmount(cleanedText, platform);
    const date = this.extractDate(cleanedText, platform);
    const merchant = this.extractMerchant(cleanedText, platform);

    // 计算置信度
    let confidence = 0;
    if (platform !== 'unknown') confidence += 25;
    if (amount !== undefined) confidence += 35;
    if (date !== undefined) confidence += 20;
    if (merchant !== undefined) confidence += 20;

    return {
      platform,
      amount,
      date,
      merchant,
      confidence,
    };
  }

  // 清理文本（移除特殊字符和多余空格）
  cleanText(text: string): string {
    return text
      .replace(/[－—–]/g, '-')
      .replace(/\r/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{2,}/g, '\n')
      .replace(/(\d)[#ＦF](\d)/g, '$1-$2')
      .replace(/(\d)[ＥE]\s+(\d)/g, '$1 $2')
      .replace(/(\d)[ＥE](\d)/g, '$1 $2')
      .replace(/(\d)[ \t]+([年月日:])/g, '$1$2')
      .replace(/([年月日:])[ \t]+(\d)/g, '$1$2')
      .replace(/(\d)[ \t]+(\d)/g, '$1$2')
      .replace(/([\u4e00-\u9fff]) ([\u4e00-\u9fff])/g, '$1$2')
      .trim();
  }

  // 验证解析结果
  validateParsedTransaction(parsed: ParsedTransaction): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!parsed.amount || parsed.amount <= 0) {
      errors.push('未能识别有效金额');
    }

    if (!parsed.platform || parsed.platform === 'unknown') {
      errors.push('未能识别支付平台');
    }

    if (!parsed.date) {
      errors.push('未能识别交易日期');
    }

    if (parsed.confidence < 50) {
      errors.push('识别置信度过低');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

// 导出单例
export const parserService = new ParserService();
