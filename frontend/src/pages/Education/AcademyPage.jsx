import { Card, Typography } from 'antd';

const { Title, Paragraph } = Typography;

const AcademyPage = () => {
  return (
    <div>
      <h1>Education Academy</h1>
      
      <Card title="Futures Trading Basics" style={{ marginBottom: 16 }}>
        <Title level={3}>What are Futures?</Title>
        <Paragraph>
          Futures contracts are agreements to buy or sell an asset at a predetermined price at a specific time in the future.
          In crypto futures, you can trade with leverage, meaning you can control a larger position with less capital.
        </Paragraph>
      </Card>

      <Card title="Leverage and Risk" style={{ marginBottom: 16 }}>
        <Title level={3}>Understanding Leverage</Title>
        <Paragraph>
          Leverage allows you to amplify your trading position. For example, with 10x leverage, a $100 investment
          controls $1,000 worth of assets. However, leverage also amplifies losses. Always use proper risk management.
        </Paragraph>
        <Paragraph>
          <strong>Warning:</strong> High leverage can lead to significant losses. Never risk more than you can afford to lose.
        </Paragraph>
      </Card>

      <Card title="Compound Interest Strategy" style={{ marginBottom: 16 }}>
        <Title level={3}>Eat Small, Eat Often</Title>
        <Paragraph>
          Our strategy focuses on making many small profitable trades rather than a few large ones. This approach:
        </Paragraph>
        <ul>
          <li>Reduces risk per trade</li>
          <li>Allows for compound growth</li>
          <li>Provides more learning opportunities</li>
        </ul>
        <Paragraph>
          After each winning trade, your capital increases, allowing you to trade larger positions (compound effect).
        </Paragraph>
      </Card>

      <Card title="AI in Trading" style={{ marginBottom: 16 }}>
        <Title level={3}>AI as a Tool, Not a Guarantee</Title>
        <Paragraph>
          Our AI system provides signals and suggestions based on technical analysis and historical patterns.
          However, AI is not perfect:
        </Paragraph>
        <ul>
          <li>AI predictions have error rates</li>
          <li>Market conditions can change rapidly</li>
          <li>Past performance doesn't guarantee future results</li>
          <li>Always use proper risk management</li>
        </ul>
        <Paragraph>
          <strong>Remember:</strong> You are ultimately responsible for your trading decisions. AI is a tool to assist,
          not replace, your judgment.
        </Paragraph>
      </Card>

      <Card title="Risk Management" style={{ marginBottom: 16 }}>
        <Title level={3}>Protect Your Capital</Title>
        <Paragraph>
          Key principles:
        </Paragraph>
        <ul>
          <li>Never risk more than 2-5% of your capital per trade</li>
          <li>Always use stop-loss orders</li>
          <li>Diversify your trades</li>
          <li>Don't trade with money you can't afford to lose</li>
          <li>Keep learning and improving your strategy</li>
        </ul>
      </Card>

      <Card title="DEMO vs LIVE Trading" style={{ marginBottom: 16 }}>
        <Title level={3}>Start with DEMO</Title>
        <Paragraph>
          <strong>DEMO Mode:</strong> Practice trading with virtual money. Perfect for learning without risk.
        </Paragraph>
        <Paragraph>
          <strong>LIVE Mode:</strong> Real trading with real money. 
          <strong style={{ color: 'red' }}> CẢNH BÁO: Rủi ro mất vốn rất cao!</strong>
          Only use LIVE mode when you fully understand the risks and have tested your strategy in DEMO mode.
        </Paragraph>
      </Card>
    </div>
  );
};

export default AcademyPage;

