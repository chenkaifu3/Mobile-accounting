import React, { useEffect, useRef, useState } from 'react';
import { ImageUploader as AntImageUploader } from 'antd-mobile';
import type { ImageUploadItem } from 'antd-mobile/es/components/image-uploader';
import './ImageUploader.css';

interface ImageUploaderProps {
  onImageSelect: (file: File) => void;
  onImagePreprocessed?: (dataUrl: string) => void;
  maxCount?: number;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  onImageSelect,
  onImagePreprocessed,
  maxCount = 1,
}) => {
  const [fileList, setFileList] = useState<ImageUploadItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  // 处理图片上传
  const handleUpload = async (file: File): Promise<ImageUploadItem> => {
    // 调用父组件的回调
    onImageSelect(file);

    // 预处理图片
    if (onImagePreprocessed) {
      const preprocessed = await preprocessImage(file);
      onImagePreprocessed(preprocessed);
    }

    const url = URL.createObjectURL(file);
    objectUrlsRef.current.add(url);

    return { url };
  };

  // 图片预处理（灰度化+二值化）
  const preprocessImage = (file: File): Promise<string> => {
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
          ctx.drawImage(img, 0, 0);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;

          // 灰度化和对比度增强
          for (let i = 0; i < data.length; i += 4) {
            const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
            // 增强对比度
            const enhanced = gray > 128 ? Math.min(255, gray * 1.2) : Math.max(0, gray * 0.8);
            data[i] = enhanced;
            data[i + 1] = enhanced;
            data[i + 2] = enhanced;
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
  };

  // 处理相机拍照
  const handleCameraCapture = () => {
    if (inputRef.current) {
      inputRef.current.click();
    }
  };

  const handleFileListChange = (nextList: ImageUploadItem[]) => {
    const nextUrls = new Set(nextList.map((item) => item.url).filter(Boolean) as string[]);

    for (const url of objectUrlsRef.current) {
      if (!nextUrls.has(url)) {
        URL.revokeObjectURL(url);
        objectUrlsRef.current.delete(url);
      }
    }

    setFileList(nextList);
  };

  useEffect(() => {
    return () => {
      for (const url of objectUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      objectUrlsRef.current.clear();
    };
  }, []);

  return (
    <div className="image-uploader-container">
      <AntImageUploader
        value={fileList}
        onChange={handleFileListChange}
        upload={handleUpload}
        maxCount={maxCount}
        onCountExceed={(exceed) => {
          console.warn(`最多只能上传 ${maxCount} 张图片，当前选择了 ${exceed} 张`);
        }}
      >
        <div className="upload-button">
          <span className="upload-icon">📷</span>
          <span className="upload-text">选择图片</span>
        </div>
      </AntImageUploader>

      {/* 隐藏的文件输入，用于调用相机 */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleUpload(file).then((item) => {
              setFileList([item]);
            });
          }
        }}
      />

      <button className="camera-button" onClick={handleCameraCapture}>
        拍照
      </button>
    </div>
  );
};
