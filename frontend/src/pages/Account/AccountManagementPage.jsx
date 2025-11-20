import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Table, Tag, Space, Alert, message, Modal, Statistic, Row, Col } from 'antd';
import { accountApi } from '../../api/accountApi';
import { DollarOutlined, SafetyOutlined, WarningOutlined } from '@ant-design/icons';

const AccountManagementPage = () => {
  const [form] = Form.useForm();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [liveAccountModalVisible, setLiveAccountModalVisible] = useState(false);

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      const res = await accountApi.getAccounts();
      setAccounts(res.data || []);
    } catch (error) {
      console.error('Error loading accounts:', error);
      message.error('Không thể tải danh sách tài khoản');
    }
  };

  const handleConnectLiveAccount = async (values) => {
    setLoading(true);
    try {
      const res = await accountApi.connectLiveAccount(values.apiKey, values.apiSecret);
      
      if (res.data.warning) {
        Modal.warning({
          title: 'CẢNH BÁO',
          content: res.data.warning,
          okText: 'Tôi hiểu rủi ro',
        });
      }
      
      message.success('Đã kết nối tài khoản Binance LIVE thành công');
      setLiveAccountModalVisible(false);
      form.resetFields();
      loadAccounts();
    } catch (error) {
      console.error('Error connecting LIVE account:', error);
      message.error(error.response?.data?.message || 'Không thể kết nối tài khoản LIVE');
    } finally {
      setLoading(false);
    }
  };

  const handleInitDemo = async () => {
    setLoading(true);
    try {
      await accountApi.initDemoAccount();
      message.success('Đã khởi tạo tài khoản DEMO với $10,000');
      loadAccounts();
    } catch (error) {
      console.error('Error initializing demo account:', error);
      message.error('Không thể khởi tạo tài khoản DEMO');
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (id) => {
    try {
      await accountApi.activateAccount(id);
      message.success('Đã kích hoạt tài khoản');
      loadAccounts();
    } catch (error) {
      message.error('Không thể kích hoạt tài khoản');
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await accountApi.deactivateAccount(id);
      message.success('Đã vô hiệu hóa tài khoản');
      loadAccounts();
    } catch (error) {
      message.error('Không thể vô hiệu hóa tài khoản');
    }
  };

  const demoAccount = accounts.find(a => a.type === 'DEMO');
  const liveAccount = accounts.find(a => a.type === 'LIVE');

  const columns = [
    {
      title: 'Loại',
      dataIndex: 'type',
      key: 'type',
      render: (type) => (
        <Tag color={type === 'DEMO' ? 'blue' : 'red'}>
          {type === 'DEMO' ? 'DEMO' : 'LIVE (Tiền thật)'}
        </Tag>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive) => (
        <Tag color={isActive ? 'green' : 'default'}>
          {isActive ? 'Đang hoạt động' : 'Vô hiệu hóa'}
        </Tag>
      ),
    },
    {
      title: 'Số dư',
      key: 'balance',
      render: (_, record) => {
        if (record.type === 'DEMO') {
          return (
            <Statistic
              value={record.balanceDemo || 0}
              precision={2}
              prefix="$"
              valueStyle={{ fontSize: '16px' }}
            />
          );
        } else {
          return (
            <Tag color="orange">
              {record.apiKey ? 'Đã kết nối' : 'Chưa kết nối'}
            </Tag>
          );
        }
      },
    },
    {
      title: 'API Key',
      dataIndex: 'apiKey',
      key: 'apiKey',
      render: (key) => key ? `${key.substring(0, 8)}...` : '-',
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_, record) => (
        <Space>
          {record.isActive ? (
            <Button size="small" onClick={() => handleDeactivate(record._id)}>
              Vô hiệu hóa
            </Button>
          ) : (
            <Button size="small" type="primary" onClick={() => handleActivate(record._id)}>
              Kích hoạt
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '16px' }}>
      <h1>Quản Lý Tài Khoản</h1>

      {/* Cảnh báo LIVE account */}
      {liveAccount && liveAccount.isActive && (
        <Alert
          message="CẢNH BÁO: Tài khoản LIVE đang hoạt động"
          description="Bạn đang sử dụng tài khoản Binance LIVE với tiền thật. Rủi ro mất vốn rất cao! Hãy cẩn thận khi đặt lệnh."
          type="error"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 24 }}
        />
      )}

      {/* Thống kê tài khoản */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card>
            <Statistic
              title="Tài khoản DEMO"
              value={demoAccount?.balanceDemo || 0}
              precision={2}
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#1890ff', fontSize: '24px' }}
              formatter={(value) => `$${value}`}
            />
            {!demoAccount && (
              <Button 
                type="primary" 
                style={{ marginTop: 16 }}
                onClick={handleInitDemo}
                loading={loading}
              >
                Khởi tạo tài khoản DEMO ($10,000)
              </Button>
            )}
          </Card>
        </Col>
        <Col span={12}>
          <Card>
            <Statistic
              title="Tài khoản LIVE"
              value={liveAccount?.apiKey ? 'Đã kết nối' : 'Chưa kết nối'}
              prefix={<SafetyOutlined />}
              valueStyle={{ color: liveAccount?.apiKey ? '#52c41a' : '#ff4d4f', fontSize: '20px' }}
            />
            <Button 
              type={liveAccount?.apiKey ? 'default' : 'primary'}
              danger={liveAccount?.apiKey}
              style={{ marginTop: 16 }}
              onClick={() => setLiveAccountModalVisible(true)}
            >
              {liveAccount?.apiKey ? 'Cập nhật API Key' : 'Kết nối tài khoản LIVE'}
            </Button>
          </Card>
        </Col>
      </Row>

      {/* Bảng tài khoản */}
      <Card title="Danh sách tài khoản">
        <Table
          dataSource={accounts}
          columns={columns}
          rowKey="_id"
          pagination={false}
        />
      </Card>

      {/* Modal kết nối LIVE account */}
      <Modal
        title="Kết nối tài khoản Binance LIVE"
        open={liveAccountModalVisible}
        onCancel={() => {
          setLiveAccountModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Alert
          message="CẢNH BÁO: Tài khoản LIVE dùng tiền thật"
          description="Khi kết nối tài khoản LIVE, hệ thống sẽ sử dụng API key/secret của bạn để đặt lệnh thực tế trên Binance. Rủi ro mất vốn rất cao! Hãy đảm bảo bạn hiểu rõ rủi ro trước khi tiếp tục."
          type="error"
          showIcon
          style={{ marginBottom: 24 }}
        />

        <Form
          form={form}
          onFinish={handleConnectLiveAccount}
          layout="vertical"
        >
          <Form.Item
            name="apiKey"
            label="Binance API Key"
            rules={[
              { required: true, message: 'Vui lòng nhập API Key' },
              { min: 10, message: 'API Key không hợp lệ' },
            ]}
          >
            <Input.Password
              placeholder="Nhập Binance API Key"
              autoComplete="off"
            />
          </Form.Item>

          <Form.Item
            name="apiSecret"
            label="Binance API Secret"
            rules={[
              { required: true, message: 'Vui lòng nhập API Secret' },
              { min: 10, message: 'API Secret không hợp lệ' },
            ]}
          >
            <Input.Password
              placeholder="Nhập Binance API Secret"
              autoComplete="off"
            />
          </Form.Item>

          <Alert
            message="Lưu ý về quyền API Key"
            description="API Key của bạn cần có quyền: Enable Futures, Enable Reading, Enable Trading. KHÔNG bật Enable Withdrawals để bảo mật."
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading} danger>
                Kết nối (Tôi hiểu rủi ro)
              </Button>
              <Button onClick={() => {
                setLiveAccountModalVisible(false);
                form.resetFields();
              }}>
                Hủy
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AccountManagementPage;

