import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { NavBar, Toast, ImageViewer, Button } from 'antd-mobile';
import { DeleteOutline } from 'antd-mobile-icons';
import { TransactionEditor } from '../../components/TransactionEditor';
import type { Transaction } from '../../types';
import { dbService } from '../../services/db.service';
import './Detail.css';

export const Detail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageVisible, setImageVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  // 加载交易详情
  useEffect(() => {
    const loadTransaction = async () => {
      if (!id) {
        Toast.show({ icon: 'fail', content: '无效的记录ID' });
        navigate('/');
        return;
      }

      try {
        const data = await dbService.getTransactionById(id);
        if (data) {
          setTransaction(data);
        } else {
          Toast.show({ icon: 'fail', content: '记录不存在' });
          navigate('/');
        }
      } catch (error) {
        console.error('加载记录失败:', error);
        Toast.show({ icon: 'fail', content: '加载失败' });
      } finally {
        setLoading(false);
      }
    };

    loadTransaction();
  }, [id, navigate]);

  // 更新交易记录
  const handleSave = async (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!id) return;

    try {
      Toast.show({
        icon: 'loading',
        content: '正在保存...',
        duration: 0,
      });

      await dbService.updateTransaction(id, data);

      Toast.show({
        icon: 'success',
        content: '更新成功',
      });

      navigate('/');
    } catch (error) {
      console.error('更新失败:', error);
      Toast.show({
        icon: 'fail',
        content: '更新失败，请重试',
      });
    }
  };

  // 删除交易记录
  const handleDelete = () => {
    setConfirmVisible(true);
  };

  const confirmDelete = async () => {
    setConfirmVisible(false);
    if (!id) return;

    try {
      Toast.show({
        icon: 'loading',
        content: '正在删除...',
        duration: 0,
      });

      await dbService.deleteTransaction(id);

      Toast.show({
        icon: 'success',
        content: '删除成功',
      });

      navigate('/');
    } catch (error) {
      console.error('删除失败:', error);
      Toast.show({
        icon: 'fail',
        content: '删除失败，请重试',
      });
    }
  };

  const handleBack = () => {
    navigate('/');
  };

  if (loading) {
    return (
      <div className="detail-page">
        <NavBar onBack={handleBack}>加载中...</NavBar>
      </div>
    );
  }

  if (!transaction) {
    return null;
  }

  return (
    <div className="detail-page">
      <NavBar
        onBack={handleBack}
        right={
          <Button
            className="detail-delete"
            color="danger"
            fill="none"
            onClick={(event) => {
              event.stopPropagation();
              handleDelete();
            }}
            aria-label="删除记录"
          >
            <DeleteOutline fontSize={24} />
          </Button>
        }
      >
        编辑记录
      </NavBar>

      {confirmVisible && (
        <div className="confirm-mask" onClick={() => setConfirmVisible(false)}>
          <div className="confirm-dialog" onClick={(event) => event.stopPropagation()}>
            <div className="confirm-title">删除记录</div>
            <div className="confirm-content">确定要删除这条记录吗？</div>
            <div className="confirm-actions">
              <Button onClick={() => setConfirmVisible(false)}>取消</Button>
              <Button color="danger" onClick={confirmDelete}>
                删除
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 图片预览 */}
      {transaction.imageUrl && (
        <div className="detail-image" onClick={() => setImageVisible(true)}>
          <img src={transaction.imageUrl} alt="Transaction" />
          <div className="image-overlay">点击查看大图</div>
        </div>
      )}

      {/* 编辑表单 */}
      <TransactionEditor
        initialData={transaction}
        onSave={handleSave}
        onCancel={handleBack}
      />

      {/* 图片查看器 */}
      <ImageViewer
        image={transaction.imageUrl || ''}
        visible={imageVisible}
        onClose={() => setImageVisible(false)}
      />
    </div>
  );
};
