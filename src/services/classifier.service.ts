import type { Category } from '../types';

// 类别关键词映射
export const categoryKeywords: Record<Category, string[]> = {
  餐饮: [
    '美团', '饿了么', '餐厅', '咖啡', '奶茶', '外卖', '肯德基', 'KFC', '麦当劳',
    '星巴克', '海底捞', '必胜客', '食堂', '快餐', '火锅', '烧烤', '小吃',
    '饮品', '甜品', '蛋糕', '面包', '水果', '零食'
  ],
  交通: [
    '滴滴', '出租车', '地铁', '公交', '加油', '停车', '高德', '打车',
    '油费', '过路费', '洗车', '维修', '保养', '共享单车', '摩拜', '哈啰',
    '12306', '火车票', '机票', '携程', '去哪儿', '飞猪'
  ],
  购物: [
    '淘宝', '京东', '拼多多', '超市', '便利店', '天猫', '苏宁', '唯品会',
    '商场', '服装', '鞋子', '化妆品', '护肤', '家居', '电器', '数码',
    '手机', '电脑', '耳机', '图书', '文具', '衣', '裙', '裤', '外套',
    '上衣', 'T恤', '衬衫', '大衣', '棉衣', '羽绒服', '风衣', '夹克',
    '牛仔裤', '裤子', '短裤', '长裤', '半身裙', '连衣裙', '短裙',
    '运动服', '内衣', '袜子', '帽子', '围巾', '手套', '包包', '皮鞋',
    '运动鞋', '凉鞋', '靴子', '拖鞋', '高跟鞋', '布鞋'
  ],
  娱乐: [
    '电影', '游戏', '健身', 'KTV', '景点', '旅游', '酒店', '民宿',
    '网吧', '台球', '保龄球', '游乐场', '主题公园', '演唱会', '话剧',
    '音乐', '视频会员', '爱奇艺', '腾讯视频', '优酷', 'Netflix', 'Steam'
  ],
  生活: [
    '水电', '话费', '房租', '物业', '快递', '外卖', '洗衣', '理发',
    '美容', '美甲', '家政', '维修', '充值', '缴费', '宽带', '燃气',
    '垃圾费', '取暖费', '空调清洗'
  ],
  医疗: [
    '医院', '药店', '诊所', '体检', '挂号', '药品', '医药', '看病',
    '牙科', '眼科', '中医', '按摩', '理疗', '康复', '疫苗', '保健品'
  ],
  转账: [
    '转账', '红包', '提现', '充值', '还款', '借款', '代付', '代收',
    '微信转账', '支付宝转账', '银行转账', '朋友', '家人', '亲友'
  ],
  其他: []
};

export class ClassifierService {
  // 根据商户名称和OCR文本智能分类
  classifyTransaction(merchant: string = '', ocrText: string = ''): Category {
    const combinedText = `${merchant} ${ocrText}`.toLowerCase();

    // 遍历所有类别，计算匹配分数
    const scores: Record<Category, number> = {
      餐饮: 0,
      交通: 0,
      购物: 0,
      娱乐: 0,
      生活: 0,
      医疗: 0,
      转账: 0,
      其他: 0
    };

    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      for (const keyword of keywords) {
        if (combinedText.includes(keyword.toLowerCase())) {
          scores[category as Category] += 1;
        }
      }
    }

    // 找到得分最高的类别
    let maxScore = 0;
    let bestCategory: Category = '其他';

    for (const [category, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        bestCategory = category as Category;
      }
    }

    return bestCategory;
  }

  // 批量分类
  classifyBatch(transactions: Array<{ merchant?: string; ocrText?: string }>): Category[] {
    return transactions.map(t =>
      this.classifyTransaction(t.merchant, t.ocrText)
    );
  }

  // 获取类别建议（返回前3个可能的类别）
  getSuggestedCategories(merchant: string = '', ocrText: string = ''): Category[] {
    const combinedText = `${merchant} ${ocrText}`.toLowerCase();

    const scores: Array<{ category: Category; score: number }> = [];

    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      let score = 0;
      for (const keyword of keywords) {
        if (combinedText.includes(keyword.toLowerCase())) {
          score += 1;
        }
      }
      if (score > 0) {
        scores.push({ category: category as Category, score });
      }
    }

    // 按分数降序排序
    scores.sort((a, b) => b.score - a.score);

    // 返回前3个，如果不足3个则补充"其他"
    const suggestions = scores.slice(0, 3).map(s => s.category);

    if (suggestions.length === 0) {
      return ['其他'];
    }

    return suggestions;
  }

  // 获取命中的关键词（用于备注填充）
  getMatchedKeyword(merchant: string = '', ocrText: string = ''): string | undefined {
    const combinedText = `${merchant} ${ocrText}`.toLowerCase();

    for (const keywords of Object.values(categoryKeywords)) {
      for (const keyword of keywords) {
        if (combinedText.includes(keyword.toLowerCase())) {
          return keyword;
        }
      }
    }

    return undefined;
  }

  // 获取指定类别命中的关键词（优先更具体的长词）
  getMatchedKeywordForCategory(category: Category, merchant: string = '', ocrText: string = ''): string | undefined {
    const keywords = categoryKeywords[category] || [];
    const combinedText = `${merchant} ${ocrText}`.toLowerCase();
    const sortedKeywords = [...keywords].sort((a, b) => b.length - a.length);

    for (const keyword of sortedKeywords) {
      if (combinedText.includes(keyword.toLowerCase())) {
        return keyword;
      }
    }

    return undefined;
  }

  // 获取指定类别命中的所有关键词（按长度排序，去重，排除子串）
  getAllMatchedKeywordsForCategory(category: Category, merchant: string = '', ocrText: string = ''): string[] {
    const keywords = categoryKeywords[category] || [];
    const combinedText = `${merchant} ${ocrText}`.toLowerCase();
    const matched: string[] = [];

    // 按长度降序排序，优先匹配更具体的关键词
    const sortedKeywords = [...keywords].sort((a, b) => b.length - a.length);

    for (const keyword of sortedKeywords) {
      if (combinedText.includes(keyword.toLowerCase())) {
        // 检查这个关键词是否已经被某个更长的关键词包含
        const isSubstringOfMatched = matched.some(existingKeyword =>
          existingKeyword.toLowerCase().includes(keyword.toLowerCase())
        );

        if (!isSubstringOfMatched) {
          matched.push(keyword);
        }
      }
    }

    return matched;
  }

  // 添加自定义关键词
  addCustomKeyword(category: Category, keyword: string): void {
    if (!categoryKeywords[category].includes(keyword)) {
      categoryKeywords[category].push(keyword);
    }
  }

  // 获取所有类别
  getAllCategories(): Category[] {
    return Object.keys(categoryKeywords) as Category[];
  }
}

// 导出单例
export const classifierService = new ClassifierService();
