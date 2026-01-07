import Tesseract from 'tesseract.js';
import type { OCRResult } from '../types';

export class OCRService {
  private worker: Tesseract.Worker | null = null;
  private progressHandler?: (progress: number) => void;

  // 初始化OCR Worker
  async initialize(): Promise<void> {
    if (this.worker) return;

    this.worker = await Tesseract.createWorker('chi_sim', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          const percent = Math.round(m.progress * 100);
          console.log(`OCR进度: ${percent}%`);
          this.progressHandler?.(percent);
        }
      },
    });
  }

  // 识别图片文字
  async recognizeImage(
    imageFile: File | Blob | string,
    onProgress?: (progress: number) => void
  ): Promise<OCRResult> {
    if (!this.worker) {
      await this.initialize();
    }
    this.progressHandler = onProgress;
    this.progressHandler?.(0);

    try {
      const result = await this.worker!.recognize(imageFile);

      return {
        text: result.data.text,
        confidence: result.data.confidence,
      };
    } catch (error) {
      console.error('OCR识别失败:', error);
      throw new Error('图片识别失败，请重试');
    } finally {
      this.progressHandler = undefined;
    }
  }

  // 预处理图片（提高识别准确率）
  async preprocessImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            reject(new Error('无法创建Canvas上下文'));
            return;
          }

          canvas.width = img.width;
          canvas.height = img.height;

          // 绘制原图
          ctx.drawImage(img, 0, 0);

          // 获取图像数据
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;

          // 灰度化和二值化处理
          for (let i = 0; i < data.length; i += 4) {
            const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
            const binary = gray > 128 ? 255 : 0;
            data[i] = binary;
            data[i + 1] = binary;
            data[i + 2] = binary;
          }

          ctx.putImageData(imageData, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        };

        img.onerror = () => reject(new Error('图片加载失败'));
        img.src = e.target?.result as string;
      };

      reader.onerror = () => reject(new Error('文件读取失败'));
      reader.readAsDataURL(file);
    });
  }

  // 批量识别图片
  async recognizeBatch(files: File[]): Promise<OCRResult[]> {
    const results: OCRResult[] = [];

    for (const file of files) {
      try {
        const result = await this.recognizeImage(file);
        results.push(result);
      } catch (error) {
        console.error(`识别文件 ${file.name} 失败:`, error);
        results.push({
          text: '',
          confidence: 0,
        });
      }
    }

    return results;
  }

  // 销毁Worker释放资源
  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
    }
  }
}

// 导出单例
export const ocrService = new OCRService();
