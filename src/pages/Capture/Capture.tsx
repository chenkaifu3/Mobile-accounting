import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Toast, ProgressBar, Button, NavBar } from 'antd-mobile';
import { ImageUploader } from '../../components/ImageUploader';
import { TransactionEditor } from '../../components/TransactionEditor';
import { ocrService } from '../../services/ocr.service';
import { parserService } from '../../services/parser.service';
import { classifierService } from '../../services/classifier.service';
import { dbService } from '../../services/db.service';
import type { Transaction, Category } from '../../types';
import './Capture.css';

type Step = 'upload' | 'processing' | 'edit';

export const Capture: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('upload');
  const [progress, setProgress] = useState(0);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<Partial<Transaction>>({});
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const shortcutHandledRef = useRef(false);

  useEffect(() => {
    return () => {
      ocrService.terminate().catch((error) => {
        console.warn('释放OCR资源失败:', error);
      });
    };
  }, []);

  const dataUrlToFile = (dataUrl: string, filename: string): File => {
    const [header, base64] = dataUrl.split(',');
    const match = header.match(/data:(.*);base64/);
    const mime = match ? match[1] : 'image/png';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    return new File([bytes], filename, { type: mime });
  };

  const mergeMerchant = (merchant: string, keywords: string[]): string => {
    const base = merchant.trim();
    if (keywords.length === 0) {
      return base;
    }

    const normalizedBase = base.toLowerCase();
    const uniqueKeywords = keywords.filter(keyword => {
      const normalizedKeyword = keyword.toLowerCase();
      // 只添加不在备注中的关键词
      return !normalizedBase.includes(normalizedKeyword);
    });

    if (uniqueKeywords.length === 0) {
      return base;
    }

    if (!base) {
      return uniqueKeywords.join(' ');
    }

    return `${base} ${uniqueKeywords.join(' ')}`;
  };

  const buildMerchant = (merchant: string, category: Category, ocrText: string): string => {
    const matchedKeywords = classifierService.getAllMatchedKeywordsForCategory(
      category || '其他',
      merchant,
      ocrText
    );
    return mergeMerchant(merchant, matchedKeywords);
  };

  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(selectedImage);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedImage]);

  // 处理图片选择
  const handleImageSelect = useCallback(async (file: File) => {
    setSelectedImage(file);
    setStep('processing');
    setProgress(0);

    try {
      // 初始化OCR
      Toast.show({
        icon: 'loading',
        content: '正在初始化识别引擎...',
        duration: 0,
      });
      await ocrService.initialize();

      // 识别图片
      Toast.show({
        icon: 'loading',
        content: '正在识别文字...',
        duration: 0,
      });
      const ocrResult = await ocrService.recognizeImage(file, (percent) => {
        setProgress(percent);
      });
      Toast.clear();

      // 解析交易信息
      const parsed = parserService.parseTransaction(ocrResult.text);

      // 智能分类
      const category = classifierService.classifyTransaction(
        parsed.merchant || '',
        ocrResult.text
      );
      const merchant = buildMerchant(parsed.merchant || '', category, ocrResult.text);

      // 将图片转换为Base64存储
      const imageUrl = await fileToBase64(file);

      // 设置解析后的数据
      setParsedData({
        amount: parsed.amount || 0,
        platform: parsed.platform || 'unknown',
        merchant,
        category: category,
        date: parsed.date,
        imageUrl,
        ocrText: ocrResult.text,
        isManualEdited: false,
      });
      setEditorKey((value) => value + 1);

      setStep('edit');

      // 显示识别结果提示
      if (parsed.confidence < 50) {
        Toast.show({
          icon: 'fail',
          content: '识别置信度较低，请仔细检查并修改',
        });
      } else {
        Toast.show({
          icon: 'success',
          content: '识别完成，请确认信息',
        });
      }
    } catch (error) {
      console.error('识别失败:', error);
      Toast.show({
        icon: 'fail',
        content: '识别失败，请重试',
      });
      setStep('upload');
    }
  }, []);

  const applyClipboardText = (text: string) => {
    const cleanedText = parserService.cleanText(text);
    const parsed = parserService.parseTransaction(cleanedText);
    const category = classifierService.classifyTransaction(
      parsed.merchant || '',
      cleanedText
    );
    const merchant = buildMerchant(parsed.merchant || '', category, cleanedText);
    setSelectedImage(null);
    setParsedData({
      amount: parsed.amount || 0,
      platform: parsed.platform || 'unknown',
      merchant,
      category,
      date: parsed.date,
      ocrText: cleanedText,
      isManualEdited: false,
    });
    setEditorKey((value) => value + 1);
    setStep('edit');

    if (parsed.confidence < 50) {
      Toast.show({
        icon: 'fail',
        content: '识别置信度较低，请仔细检查并修改',
      });
    } else {
      Toast.show({
        icon: 'success',
        content: '识别完成，请确认信息',
      });
    }
  };

  const handleClipboardImport = async () => {
    try {
      // 显示加载提示
      Toast.show({
        icon: 'loading',
        content: '正在读取剪贴板...',
        duration: 0,
      });

      // 优先尝试读取文本
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          Toast.clear();
          applyClipboardText(text);
          return;
        }
      }

      // 如果没有文本，尝试读取图片
      if (navigator.clipboard?.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imageType = item.types.find((type) => type.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const file = new File([blob], `clipboard-${Date.now()}.png`, { type: imageType });
            Toast.clear();
            await handleImageSelect(file);
            return;
          }
        }
      }

      Toast.show({
        icon: 'fail',
        content: '剪贴板里没有可识别的文字或图片，请先运行快捷指令',
      });
    } catch (error) {
      console.error('读取剪贴板失败:', error);
      Toast.show({
        icon: 'fail',
        content: '无法读取剪贴板，请在Safari设置中允许访问剪贴板',
      });
    }
  };

  useEffect(() => {
    const encoded = new URLSearchParams(window.location.search).get('image');
    if (!encoded || shortcutHandledRef.current) {
      return;
    }
    shortcutHandledRef.current = true;

    let decoded = encoded;
    try {
      decoded = decodeURIComponent(encoded);
    } catch {
      decoded = encoded;
    }

    const dataUrl = decoded.startsWith('data:')
      ? decoded
      : `data:image/png;base64,${decoded}`;
    const file = dataUrlToFile(dataUrl, `shortcut-${Date.now()}.png`);
    handleImageSelect(file);
    navigate('/capture', { replace: true });
  }, [handleImageSelect, navigate]);

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            handleImageSelect(file);
          }
          return;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleImageSelect]);

  // File转Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // 保存交易记录
  const handleSave = async (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      Toast.show({
        icon: 'loading',
        content: '正在保存...',
        duration: 0,
      });

      await dbService.addTransaction(data);

      Toast.show({
        icon: 'success',
        content: '保存成功',
      });

      navigate('/');
    } catch (error) {
      console.error('保存失败:', error);
      Toast.show({
        icon: 'fail',
        content: '保存失败，请重试',
      });
    }
  };

  // 取消并返回
  const handleCancel = () => {
    navigate('/');
  };

  return (
    <div className="capture-page">
      <NavBar onBack={handleCancel}>
        {step === 'upload' && '添加记录'}
        {step === 'processing' && '识别中'}
        {step === 'edit' && '确认信息'}
      </NavBar>

      {step === 'upload' && (
        <div className="upload-section">
          <div className="upload-tip">
            <h2>拍摄或上传消费记录截图</h2>
            <p>支持识别支付宝、微信、银行卡等支付记录</p>
          </div>
          <ImageUploader onImageSelect={handleImageSelect} />
          <div className="clipboard-entry">
            <Button block fill="outline" onClick={handleClipboardImport}>
              从剪贴板识别
            </Button>
            <div className="clipboard-hint">
              运行快捷指令后返回本页，点击按钮并在弹窗中选择"粘贴"即可自动识别
            </div>
          </div>
          <div className="manual-entry">
            <Button
              block
              fill="outline"
              onClick={() => {
                setStep('edit');
                setParsedData({
                  amount: 0,
                  platform: 'unknown',
                  merchant: '',
                  category: '其他',
                  date: new Date(),
                  isManualEdited: true,
                });
              }}
            >
              手动添加
            </Button>
          </div>
        </div>
      )}

      {step === 'processing' && (
        <div className="processing-section">
          <div className="processing-icon">🔍</div>
          <h3>正在识别图片...</h3>
          <p>请稍候，这可能需要几秒钟</p>
          <ProgressBar percent={progress} />
        </div>
      )}

      {step === 'edit' && (
        <div className="edit-section">
          {previewUrl && (
            <div className="preview-image">
              <img src={previewUrl} alt="Preview" />
            </div>
          )}
          <TransactionEditor
            key={editorKey}
            initialData={parsedData}
            onSave={handleSave}
            onCancel={handleCancel}
          />
        </div>
      )}
    </div>
  );
};
