export interface StockDataPoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  signals?: number; // 1 for Buy, -1 for Sell, 0 for Hold
  ATR?: number;     // Will be calculated
}

export class BacktestingEngine {
  private capital_initial: number;
  private capital: number;
  private data: StockDataPoint[];
  private quantity: number;
  private quantity_for_trade: number[];
  
  private current: number; // 0 flat, 1 long, -1 short
  private number_of_trades: number;
  
  private entry: number[];
  private exit: number[];
  
  private current_maxima: number;
  private portfolio_value: number[];
  private pl: number[];
  private duration: number[];
  private type_of_trade: string[];
  private close: number[];
  
  private drawdown: number;
  private maximum_drawdown_for_trade: number;
  private drawdown_for_all_trades: number[];
  private dip: number[];
  
  private bitmask: number;
  private maxima_for_risk: number;
  private minima_for_risk: number;
  
  private normal_sl: number;
  private trailing_sl_percent: number;
  private trailing_sl: number;
  private atr_sl_multiplier: number;
  private atr_sl: number;
  
  private normal_tp: number;
  private trailing_tp_percent: number;
  private trailing_tp: number;
  private atr_tp_multiplier: number;
  private atr_tp: number;
  
  private tnx_close: number[]; // Risk free rate proxies
  private dates: string[];

  constructor(
    bitmask: number,
    data: StockDataPoint[],
    normal_sl: number,
    normal_tp: number,
    trailing_sl_percent: number,
    trailing_tp_percent: number,
    atr_sl_multiplier: number,
    atr_tp_multiplier: number,
    tnx: StockDataPoint[]
  ) {
    this.capital_initial = 1000000;
    this.capital = 1000000;
    this.data = data;
    this.quantity = 0;
    this.quantity_for_trade = [];
    
    this.current = 0;
    this.number_of_trades = 0;
    
    this.entry = [];
    this.exit = [];
    
    this.current_maxima = 0;
    this.portfolio_value = [];
    this.pl = [];
    this.duration = [];
    this.type_of_trade = [];
    this.close = data.map(d => d.close);
    
    this.drawdown = 0;
    this.maximum_drawdown_for_trade = 0;
    this.drawdown_for_all_trades = [];
    this.dip = [];
    
    this.bitmask = bitmask;
    this.maxima_for_risk = 0;
    this.minima_for_risk = 0;
    
    this.normal_sl = this.capital_initial * (1 - normal_sl);
    this.trailing_sl_percent = trailing_sl_percent;
    this.trailing_sl = 0;
    this.atr_sl_multiplier = atr_sl_multiplier;
    this.atr_sl = 0;
    
    this.normal_tp = this.capital_initial * (1 + normal_tp);
    this.trailing_tp_percent = trailing_tp_percent;
    this.trailing_tp = 0;
    this.atr_tp_multiplier = atr_tp_multiplier;
    this.atr_tp = 0;
    
    this.tnx_close = tnx.map(t => t.close);
    this.dates = data.map(d => d.date);

    // ATR Calculation
    if (this.atr_sl_multiplier !== 0 || this.atr_tp_multiplier !== 0) {
      const TR: number[] = [];
      for (let i = 0; i < data.length; i++) {
        if (i === 0) {
          TR.push(data[i].high - data[i].low);
        } else {
          const hl = data[i].high - data[i].low;
          const hpc = Math.abs(data[i].high - data[i - 1].close);
          const lpc = Math.abs(data[i].low - data[i - 1].close);
          TR.push(Math.max(hl, hpc, lpc));
        }
      }
      
      // 14-period SMA of TR
      for (let i = 0; i < data.length; i++) {
        if (i < 13) {
          this.data[i].ATR = 0; // or null, but we'll use 0 for simplicity if not enough data
        } else {
          let sum = 0;
          for (let j = i - 13; j <= i; j++) {
            sum += TR[j];
          }
          this.data[i].ATR = sum / 14;
        }
      }
    }
  }

  private update_drawdown(i: number) {
    if (this.close[i] > this.current_maxima) {
      this.current_maxima = this.close[i];
    }
    if (this.current_maxima > 0) {
      this.drawdown = ((this.current_maxima - this.close[i]) / this.current_maxima) * 100;
    } else {
      this.drawdown = 0;
    }

    if (this.drawdown > this.maximum_drawdown_for_trade) {
      this.maximum_drawdown_for_trade = this.drawdown;
    }
  }

  private update_dip(i: number) {
    const entryIdx = this.entry[this.entry.length - 1];
    const exitIdx = this.exit[this.exit.length - 1];
    this.portfolio_value[entryIdx];
    
    const initial_value = this.portfolio_value[entryIdx];
    
    // min of portfolio_value[entryIdx...exitIdx+1]
    let min_value = this.portfolio_value[entryIdx];
    for(let j = entryIdx; j <= exitIdx; j++) {
      if(this.portfolio_value[j] < min_value) {
        min_value = this.portfolio_value[j];
      }
    }
    
    this.dip.push(100 * (initial_value - min_value) / initial_value);
  }

  private start_long_position(i: number) {
    this.quantity = Math.floor(this.capital / this.close[i]);
    this.quantity_for_trade.push(this.quantity);
    this.portfolio_value.push(this.capital);
    this.entry.push(i);
    this.capital = this.capital - this.quantity * this.close[i];
    this.type_of_trade.push('long');
    this.number_of_trades += 1;
    this.current = 1;

    this.update_drawdown(i);
  }

  private start_short_position(i: number) {
    this.quantity = Math.floor(this.capital / this.close[i]);
    this.quantity_for_trade.push(this.quantity);
    this.portfolio_value.push(this.capital);
    this.entry.push(i);
    this.capital = this.capital + this.quantity * this.close[i];
    this.type_of_trade.push('short');
    this.number_of_trades += 1;
    this.current = -1;

    this.update_drawdown(i);
  }

  private end_long_position(i: number) {
    this.exit.push(i);
    this.capital = this.capital + this.quantity * this.close[i];
    this.portfolio_value.push(this.capital);
    this.current = 0;

    this.update_drawdown(i);
    this.drawdown_for_all_trades.push(this.maximum_drawdown_for_trade);
    this.maximum_drawdown_for_trade = 0;
    this.current_maxima = 0;
    
    this.update_dip(i);

    const lastExit = this.exit[this.exit.length - 1];
    const lastEntry = this.entry[this.entry.length - 1];
    this.duration.push(lastExit - lastEntry);
    this.pl.push(this.portfolio_value[lastExit] - this.portfolio_value[lastEntry]);
  }

  private end_short_position(i: number) {
    this.exit.push(i);
    this.capital = this.capital - this.quantity * this.close[i];
    this.portfolio_value.push(this.capital);
    this.current = 0;

    this.update_drawdown(i);
    this.drawdown_for_all_trades.push(this.maximum_drawdown_for_trade);
    this.maximum_drawdown_for_trade = 0;
    this.current_maxima = 0;

    this.update_dip(i);

    const lastExit = this.exit[this.exit.length - 1];
    const lastEntry = this.entry[this.entry.length - 1];
    this.duration.push(lastExit - lastEntry);
    this.pl.push(this.portfolio_value[lastExit] - this.portfolio_value[lastEntry]);
  }

  private update_long_trade(i: number) {
    this.portfolio_value.push(this.capital + this.quantity * this.close[i]);
    this.update_drawdown(i);
  }

  private update_short_trade(i: number) {
    this.portfolio_value.push(this.capital - this.quantity * this.close[i]);
    this.update_drawdown(i);
  }

  private set_sl(i: number) {
    if ((this.bitmask & (1 << 3)) !== 0) {
      this.trailing_sl = (1 - this.trailing_sl_percent) * this.portfolio_value[i];
      this.maxima_for_risk = this.portfolio_value[i];
    }

    if ((this.bitmask & (1 << 5)) !== 0) {
      if (this.current === 1) {
        this.atr_sl = this.close[i] - this.atr_sl_multiplier * (this.data[i].ATR || 0);
      } else if (this.current === -1) {
        this.atr_sl = this.close[i] + this.atr_sl_multiplier * (this.data[i].ATR || 0);
      }
    }
  }

  private set_tp(i: number) {
    if ((this.bitmask & (1 << 4)) !== 0) {
      this.trailing_tp = (1 + this.trailing_tp_percent) * this.portfolio_value[i];
      this.minima_for_risk = this.portfolio_value[i];
    }

    if ((this.bitmask & (1 << 6)) !== 0) {
      if (this.current === 1) {
        this.atr_tp = this.close[i] + this.atr_tp_multiplier * (this.data[i].ATR || 0);
      } else if (this.current === -1) {
        this.atr_tp = this.close[i] - this.atr_tp_multiplier * (this.data[i].ATR || 0);
      }
    }
  }

  private update_sl(i: number) {
    if ((this.bitmask & (1 << 3)) !== 0) {
      if (this.portfolio_value[i] > this.maxima_for_risk) {
        this.trailing_sl = (1 - this.trailing_sl_percent) * this.portfolio_value[i];
        this.maxima_for_risk = this.portfolio_value[i];
      }
    }

    if ((this.bitmask & (1 << 5)) !== 0) {
      if (this.current === 1) {
        this.atr_sl = this.close[i] - this.atr_sl_multiplier * (this.data[i].ATR || 0);
      } else if (this.current === -1) {
        this.atr_sl = this.close[i] + this.atr_sl_multiplier * (this.data[i].ATR || 0);
      }
    }
  }

  private update_tp(i: number) {
    if ((this.bitmask & (1 << 4)) !== 0) {
      if (this.portfolio_value[i] < this.minima_for_risk) {
        this.trailing_tp = (1 + this.trailing_tp_percent) * this.portfolio_value[i];
        this.minima_for_risk = this.portfolio_value[i];
      }
    }

    if ((this.bitmask & (1 << 6)) !== 0) {
      if (this.current === 1) {
        this.atr_tp = this.close[i] + this.atr_tp_multiplier * (this.data[i].ATR || 0);
      } else if (this.current === -1) {
        this.atr_tp = this.close[i] - this.atr_tp_multiplier * (this.data[i].ATR || 0);
      }
    }
  }

  private check_sl_tp(): number {
    const pv = this.portfolio_value[this.portfolio_value.length - 1];
    if ((this.bitmask & (1 << 1)) !== 0 && pv <= this.normal_sl) return 1;
    if ((this.bitmask & (1 << 2)) !== 0 && pv >= this.normal_tp) return 1;
    if ((this.bitmask & (1 << 3)) !== 0 && pv <= this.trailing_sl) return 1;
    if ((this.bitmask & (1 << 4)) !== 0 && pv >= this.trailing_tp) return 1;
    if ((this.bitmask & (1 << 5)) !== 0 && pv <= this.atr_sl) return 1;
    if ((this.bitmask & (1 << 6)) !== 0 && pv >= this.atr_tp) return 1;
    return 0;
  }

  public start_backtest() {
    for (let i = 0; i < this.data.length - 1; i++) {
      const sig = this.data[i].signals || 0;
      
      if (this.current === 0) {
        if (sig === 1) {
          this.start_long_position(i);
          this.set_sl(i);
          this.set_tp(i);
        } else if (sig === -1) {
          this.start_short_position(i);
          this.set_sl(i);
          this.set_tp(i);
        } else {
          if (this.portfolio_value.length === 0) {
            this.portfolio_value.push(this.capital_initial);
          } else {
            this.portfolio_value.push(this.portfolio_value[this.portfolio_value.length - 1]);
          }
        }
      } else if (this.current === 1) {
        if (sig === 0 || sig === 1) {
          if (this.check_sl_tp() === 1) {
            this.end_long_position(i);
          } else {
            this.update_long_trade(i);
            this.update_sl(i);
            this.update_tp(i);
          }
        } else if (sig === -1) {
          this.end_long_position(i);
        }
      } else if (this.current === -1) {
        if (sig === 0 || sig === -1) {
          if (this.check_sl_tp() === 1) {
            this.end_short_position(i);
          } else {
            this.update_short_trade(i);
            this.update_sl(i);
            this.update_tp(i);
          }
        } else if (sig === 1) {
          this.end_short_position(i);
        }
      }
    }

    if (this.current === 1) {
      this.end_long_position(this.data.length - 1);
    } else if (this.current === -1) {
      this.end_short_position(this.data.length - 1);
    } else {
      this.portfolio_value.push(this.portfolio_value[this.portfolio_value.length - 1]);
    }

    const pl_sum = this.pl.reduce((a, b) => a + b, 0);
    const returns_percent = (pl_sum / this.capital_initial) * 100;
    const benchmark = (this.close[this.close.length - 1] - this.close[0]) * Math.floor(this.capital_initial / this.close[0]);

    const returns_for_sharpe: number[] = [];
    for (let i = 0; i < this.entry.length; i++) {
      const entry_index = this.entry[i];
      const exit_index = this.exit[i];
      const tnxc = this.tnx_close[exit_index] || 0; // fallback if TNX data is missing
      const val = (100 * this.pl[i] / this.portfolio_value[entry_index]) - (tnxc / Math.sqrt(252));
      returns_for_sharpe.push(val);
    }

    const mean = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const max = (arr: number[]) => arr.length ? Math.max(...arr) : 0;
    const std = (arr: number[]) => {
      if (arr.length <= 1) return 0;
      const m = mean(arr);
      return Math.sqrt(arr.reduce((sq, n) => sq + Math.pow(n - m, 2), 0) / arr.length);
    };

    const sharpeStd = std(returns_for_sharpe);
    const sharpe = sharpeStd !== 0 ? Math.sqrt(252) * (mean(returns_for_sharpe) / sharpeStd) : 0;

    return {
      returnsPercent: returns_percent,
      benchmarkReturn: benchmark,
      numTrades: this.number_of_trades,
      maxHoldingTime: max(this.duration),
      avgHoldingTime: mean(this.duration),
      grossProfit: pl_sum,
      netProfit: pl_sum - (20 * this.number_of_trades),
      maxDrawdown: max(this.drawdown_for_all_trades),
      avgDrawdown: mean(this.drawdown_for_all_trades),
      maxDip: max(this.dip),
      avgDip: mean(this.dip),
      sharpeRatio: sharpe,
      portfolioData: this.portfolio_value,
      dates: this.dates
    };
  }
}
