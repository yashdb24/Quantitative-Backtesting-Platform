import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const strategy = await prisma.strategy.create({
    data: {
      name: 'Moving Average Crossover',
      isGlobal: true,
      code: `
function hello(data) {
  // Simple 50-day and 200-day SMA crossover
  const shortWindow = 50;
  const longWindow = 200;
  
  let shortSum = 0;
  let longSum = 0;
  
  for (let i = 0; i < data.length; i++) {
    shortSum += data[i].close;
    longSum += data[i].close;
    
    if (i >= shortWindow) {
      shortSum -= data[i - shortWindow].close;
    }
    if (i >= longWindow) {
      longSum -= data[i - longWindow].close;
    }
    
    const shortSMA = shortSum / Math.min(i + 1, shortWindow);
    const longSMA = longSum / Math.min(i + 1, longWindow);
    
    if (i < longWindow) {
      data[i].signals = 0;
    } else if (shortSMA > longSMA) {
      data[i].signals = 1; // Buy
    } else if (shortSMA < longSMA) {
      data[i].signals = -1; // Sell
    } else {
      data[i].signals = 0;
    }
  }
  
  return data;
}
`
    }
  });

  console.log('Seeded default strategy:', strategy.name);
}

main()
  .catch((e) => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
