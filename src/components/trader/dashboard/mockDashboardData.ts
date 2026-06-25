import { 
  EnhancedConsumerData, 
  EnhancedPortfolioAnalytics, 
  ActionAlert,
  FintechConsumerData,
  FintechPortfolioAnalytics,
  ValueGapDataPoint,
  SlotData15Min,
  ProfitAnalytics,
  EarningsBridgeDataPoint,
  ProfitCustomerData,
  ProfitHeatmapSlot,
} from '../types';

// Indian company names for realistic dummy data
const consumerNames = [
  'Aggarwal Steel Industries',
  'Balaji Textiles Pvt Ltd',
  'Chennai Polymers Corporation',
  'Delhi Paper Mills',
  'Eastern Ceramics Ltd',
  'Faridabad Auto Parts',
  'Gujarat Chemicals Pvt Ltd',
  'Hindustan Plastics',
  'Indore Beverages Co.',
  'Jaipur Marble Works',
];

const states = ['UP', 'Gujarat', 'Maharashtra', 'Tamil Nadu', 'Rajasthan'];
const discoms = ['PVVNL', 'UGVCL', 'MSEDCL', 'TNEB', 'JVVNL'];
const categories = ['Industrial', 'Commercial', 'HT Industrial', 'LT Industrial'];

// Generate hourly data for a day
const generateHourlyData = (baseOa: number, baseDiscom: number) => {
  return Array.from({ length: 24 }, (_, i) => {
    const hour = `${String(i).padStart(2, '0')}:00`;
    const timeMultiplier = i >= 6 && i <= 22 ? 1 + Math.sin((i - 6) * Math.PI / 16) * 0.5 : 0.3;
    const oaMultiplier = i >= 8 && i <= 17 ? 1.2 : 0.4; // OA peaks during solar hours
    
    const oa = Math.round(baseOa * oaMultiplier * (0.8 + Math.random() * 0.4));
    const consumed = Math.round((baseOa + baseDiscom) * timeMultiplier * (0.9 + Math.random() * 0.2));
    const discom = Math.max(0, consumed - oa);
    
    return { hour, oa, discom, consumed };
  });
};

// Generate daily data for a month
const generateDailyData = (baseOa: number, baseDiscom: number) => {
  const today = new Date();
  return Array.from({ length: 30 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (29 - i));
    const dateStr = date.toISOString().split('T')[0];
    
    const weekendMultiplier = date.getDay() === 0 || date.getDay() === 6 ? 0.6 : 1;
    const oa = Math.round(baseOa * 24 * weekendMultiplier * (0.85 + Math.random() * 0.3));
    const consumed = Math.round((baseOa + baseDiscom) * 24 * weekendMultiplier * (0.9 + Math.random() * 0.2));
    const discom = Math.max(0, consumed - oa);
    
    return { date: dateStr, oa, discom, consumed };
  });
};

// Generate weekly data for 12 weeks
const generateWeeklyData = (baseOa: number, baseDiscom: number) => {
  return Array.from({ length: 12 }, (_, i) => {
    const week = `W${52 - 11 + i}`;
    const oa = Math.round(baseOa * 24 * 7 * (0.8 + Math.random() * 0.4));
    const consumed = Math.round((baseOa + baseDiscom) * 24 * 7 * (0.85 + Math.random() * 0.3));
    const discom = Math.max(0, consumed - oa);
    
    return { week, oa, discom, consumed };
  });
};

// Generate monthly data for 12 months
const generateMonthlyData = (baseOa: number, baseDiscom: number) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months.map((month, i) => {
    const seasonMultiplier = (i >= 3 && i <= 8) ? 1.2 : 0.9; // Higher in summer
    const oa = Math.round(baseOa * 24 * 30 * seasonMultiplier * (0.75 + Math.random() * 0.5));
    const consumed = Math.round((baseOa + baseDiscom) * 24 * 30 * seasonMultiplier * (0.85 + Math.random() * 0.3));
    const discom = Math.max(0, consumed - oa);
    
    return { month, oa, discom, consumed };
  });
};

// Generate a single consumer with all data
const generateConsumer = (index: number): EnhancedConsumerData => {
  const name = consumerNames[index];
  const stateIdx = index % states.length;
  const state = states[stateIdx];
  const discom = discoms[stateIdx];
  const category = categories[index % categories.length];
  
  const connectedLoadMw = 0.5 + Math.random() * 4.5; // 0.5 to 5 MW
  const sanctionedLoadMw = connectedLoadMw * (0.9 + Math.random() * 0.2);
  const peakDemandKw = connectedLoadMw * 1000 * (0.6 + Math.random() * 0.35);
  const demandUtilizationPercent = (peakDemandKw / (sanctionedLoadMw * 1000)) * 100;
  
  const demandLimitRisk: 'safe' | 'warning' | 'critical' = 
    demandUtilizationPercent > 95 ? 'critical' : 
    demandUtilizationPercent > 85 ? 'warning' : 'safe';
  
  const monthlyConsumptionMwh = connectedLoadMw * 24 * 30 * (0.3 + Math.random() * 0.4); // 30-70% capacity factor
  const dailyConsumptionKwh = monthlyConsumptionMwh * 1000 / 30;
  const weeklyConsumptionMwh = monthlyConsumptionMwh / 4;
  const lifetimeConsumptionMwh = monthlyConsumptionMwh * (24 + Math.random() * 60); // 2-7 years of data
  
  const effectiveTariff = 5.5 + Math.random() * 3; // ₹5.5 to ₹8.5/kWh
  const monthlySpend = monthlyConsumptionMwh * 1000 * effectiveTariff;
  const optimizedTariff = effectiveTariff * (0.82 + Math.random() * 0.08); // 10-18% optimization possible
  const optimizedSpend = monthlyConsumptionMwh * 1000 * optimizedTariff;
  const savingsOpportunity = monthlySpend - optimizedSpend;
  const savingsPercent = (savingsOpportunity / monthlySpend) * 100;
  
  const oaEnabled = Math.random() > 0.2; // 80% have OA enabled
  const oaUtilized = oaEnabled && Math.random() > 0.3; // 70% of OA-enabled actually utilize
  const oaEnergyMwh = oaUtilized ? monthlyConsumptionMwh * (0.15 + Math.random() * 0.35) : 0;
  const oaPenetrationPercent = (oaEnergyMwh / monthlyConsumptionMwh) * 100;
  
  const peakHourSharePercent = 25 + Math.random() * 20; // 25-45% peak hour consumption
  const offPeakUtilizationPercent = 30 + Math.random() * 30; // 30-60% off-peak utilization
  const highCostTodSpend = monthlySpend * (peakHourSharePercent / 100) * 1.3; // 30% premium on peak
  
  const missingBills = Math.random() < 0.1; // 10% have missing bills
  const missingOaData = oaEnabled && Math.random() < 0.15; // 15% of OA-enabled missing data
  const arrearsAmount = Math.random() < 0.2 ? monthlySpend * (0.5 + Math.random() * 1.5) : 0; // 20% have arrears
  const estimatedPenalty = demandLimitRisk !== 'safe' ? peakDemandKw * 100 * (demandUtilizationPercent - 85) / 15 : 0;
  
  const riskFlag: 'low' | 'medium' | 'high' = 
    (demandLimitRisk === 'critical' || arrearsAmount > monthlySpend) ? 'high' :
    (demandLimitRisk === 'warning' || missingBills || arrearsAmount > 0) ? 'medium' : 'low';
  
  const statusOptions: ('online' | 'offline' | 'alarm')[] = ['online', 'online', 'online', 'offline', 'alarm'];
  const status = statusOptions[Math.floor(Math.random() * statusOptions.length)];
  
  const baseOaKw = oaEnergyMwh * 1000 / (24 * 30);
  const baseDiscomKw = (monthlyConsumptionMwh - oaEnergyMwh) * 1000 / (24 * 30);
  
  return {
    id: `C${String(index + 1).padStart(3, '0')}`,
    name,
    state,
    discom,
    category,
    status,
    connectedLoadMw: Math.round(connectedLoadMw * 100) / 100,
    sanctionedLoadMw: Math.round(sanctionedLoadMw * 100) / 100,
    peakDemandKw: Math.round(peakDemandKw),
    demandUtilizationPercent: Math.round(demandUtilizationPercent),
    demandLimitRisk,
    monthlyConsumptionMwh: Math.round(monthlyConsumptionMwh),
    dailyConsumptionKwh: Math.round(dailyConsumptionKwh),
    weeklyConsumptionMwh: Math.round(weeklyConsumptionMwh),
    lifetimeConsumptionMwh: Math.round(lifetimeConsumptionMwh),
    monthlySpend: Math.round(monthlySpend),
    effectiveTariff: Math.round(effectiveTariff * 100) / 100,
    optimizedSpend: Math.round(optimizedSpend),
    savingsOpportunity: Math.round(savingsOpportunity),
    savingsPercent: Math.round(savingsPercent * 10) / 10,
    oaEnabled,
    oaUtilized,
    oaEnergyMwh: Math.round(oaEnergyMwh),
    oaPenetrationPercent: Math.round(oaPenetrationPercent),
    peakHourSharePercent: Math.round(peakHourSharePercent),
    offPeakUtilizationPercent: Math.round(offPeakUtilizationPercent),
    highCostTodSpend: Math.round(highCostTodSpend),
    missingBills,
    missingOaData,
    arrearsAmount: Math.round(arrearsAmount),
    estimatedPenalty: Math.round(estimatedPenalty),
    riskFlag,
    hourlyData: generateHourlyData(baseOaKw, baseDiscomKw),
    dailyData: generateDailyData(baseOaKw, baseDiscomKw),
    weeklyData: generateWeeklyData(baseOaKw, baseDiscomKw),
    monthlyData: generateMonthlyData(baseOaKw, baseDiscomKw),
  };
};

// Generate trends for 6 months
const generateTrends = (baseValue: number, variance: number, trend: 'up' | 'down' | 'stable') => {
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const trendMultiplier = trend === 'up' ? 0.03 : trend === 'down' ? -0.03 : 0;
  
  return months.map((month, i) => ({
    month,
    value: Math.round(baseValue * (1 + trendMultiplier * i) * (1 + (Math.random() - 0.5) * variance)),
  }));
};

// Generate action alerts
export const generateActionAlerts = (consumers: EnhancedConsumerData[]): ActionAlert[] => {
  const alerts: ActionAlert[] = [];
  
  // Demand risk alerts
  const demandRiskConsumers = consumers.filter(c => c.demandLimitRisk !== 'safe');
  if (demandRiskConsumers.length > 0) {
    alerts.push({
      id: 'alert-demand',
      type: 'demand_risk',
      severity: demandRiskConsumers.some(c => c.demandLimitRisk === 'critical') ? 'critical' : 'warning',
      title: `${demandRiskConsumers.length} consumers near demand limit`,
      description: `Consumers approaching or exceeding sanctioned load. Estimated penalty exposure: ₹${Math.round(demandRiskConsumers.reduce((sum, c) => sum + c.estimatedPenalty, 0) / 100000)}L`,
      affectedConsumers: demandRiskConsumers.map(c => c.name),
    });
  }
  
  // OA optimization alerts
  const oaOpportunity = consumers.filter(c => c.oaEnabled && c.oaPenetrationPercent < 30);
  if (oaOpportunity.length > 0) {
    alerts.push({
      id: 'alert-oa',
      type: 'oa_optimization',
      severity: 'warning',
      title: `${oaOpportunity.length} consumers underutilizing OA`,
      description: 'These consumers have OA enabled but are using less than 30% OA share. Increasing OA can reduce costs significantly.',
      affectedConsumers: oaOpportunity.map(c => c.name),
    });
  }
  
  // Missing data alerts
  const missingData = consumers.filter(c => c.missingBills || c.missingOaData);
  if (missingData.length > 0) {
    alerts.push({
      id: 'alert-missing',
      type: 'missing_data',
      severity: 'warning',
      title: `${missingData.length} consumers with incomplete data`,
      description: 'Missing bills or OA data affects accuracy of savings calculations. Please upload missing documents.',
      affectedConsumers: missingData.map(c => c.name),
    });
  }
  
  // Arrears alerts
  const withArrears = consumers.filter(c => c.arrearsAmount > 0);
  if (withArrears.length > 0) {
    alerts.push({
      id: 'alert-arrears',
      type: 'arrears',
      severity: withArrears.some(c => c.arrearsAmount > c.monthlySpend) ? 'critical' : 'warning',
      title: `₹${Math.round(withArrears.reduce((sum, c) => sum + c.arrearsAmount, 0) / 100000)}L arrears exposure`,
      description: `${withArrears.length} consumers have outstanding arrears affecting cash flow.`,
      affectedConsumers: withArrears.map(c => c.name),
    });
  }
  
  return alerts;
};

// Main function to generate all dashboard data
export const generateMockDashboardData = (): EnhancedPortfolioAnalytics => {
  const consumers = Array.from({ length: 10 }, (_, i) => generateConsumer(i));
  
  const totalConsumers = consumers.length;
  const activeConsumersThisMonth = consumers.filter(c => c.status !== 'offline').length;
  const totalConnectedLoadMw = consumers.reduce((sum, c) => sum + c.connectedLoadMw, 0);
  const totalMonthlyConsumptionMwh = consumers.reduce((sum, c) => sum + c.monthlyConsumptionMwh, 0);
  
  // Calculate daily and weekly power delivered
  const totalDailyPowerDeliveredKwh = consumers.reduce((sum, c) => sum + c.dailyConsumptionKwh, 0);
  const totalWeeklyPowerDeliveredMwh = consumers.reduce((sum, c) => sum + c.weeklyConsumptionMwh, 0);
  const totalMonthlyPowerDeliveredMwh = totalMonthlyConsumptionMwh;
  const totalPortfolioSpend = consumers.reduce((sum, c) => sum + c.monthlySpend, 0);
  const optimizedSpend = consumers.reduce((sum, c) => sum + c.optimizedSpend, 0);
  const savingsOpportunity = totalPortfolioSpend - optimizedSpend;
  
  // Calculate money spent KPIs
  const dailySpend = totalPortfolioSpend / 30;
  const weeklySpend = totalPortfolioSpend / 4;
  const savingsPercent = (savingsOpportunity / totalPortfolioSpend) * 100;
  
  const tariffs = consumers.map(c => ({ consumer: c.name, tariff: c.effectiveTariff }));
  const sortedTariffs = [...tariffs].sort((a, b) => b.tariff - a.tariff);
  const avgEffectiveTariff = consumers.reduce((sum, c) => sum + c.effectiveTariff, 0) / totalConsumers;
  
  const totalOaEnergyMwh = consumers.reduce((sum, c) => sum + c.oaEnergyMwh, 0);
  const oaPenetrationPercent = (totalOaEnergyMwh / totalMonthlyConsumptionMwh) * 100;
  const consumersWithOaEnabled = consumers.filter(c => c.oaEnabled).length;
  const consumersUnderutilizingOa = consumers.filter(c => c.oaEnabled && c.oaPenetrationPercent < 30).length;
  
  const portfolioPeakDemandMw = consumers.reduce((sum, c) => sum + c.peakDemandKw, 0) / 1000;
  const avgDemandUtilization = consumers.reduce((sum, c) => sum + c.demandUtilizationPercent, 0) / totalConsumers;
  const consumersNearDemandLimit = consumers.filter(c => c.demandLimitRisk !== 'safe').length;
  const estimatedPenaltyExposure = consumers.reduce((sum, c) => sum + c.estimatedPenalty, 0);
  
  const totalArrearsExposure = consumers.reduce((sum, c) => sum + c.arrearsAmount, 0);
  const consumersMissingBills = consumers.filter(c => c.missingBills).length;
  const consumersMissingOaData = consumers.filter(c => c.missingOaData).length;
  
  const peakHourEnergySharePercent = consumers.reduce((sum, c) => sum + c.peakHourSharePercent * c.monthlyConsumptionMwh, 0) / totalMonthlyConsumptionMwh;
  const offPeakUtilizationPercent = consumers.reduce((sum, c) => sum + c.offPeakUtilizationPercent * c.monthlyConsumptionMwh, 0) / totalMonthlyConsumptionMwh;
  const highCostTodSpend = consumers.reduce((sum, c) => sum + c.highCostTodSpend, 0);
  
  // Calculate efficiency score (0-100)
  const savingsScore = Math.min(30, savingsPercent * 2); // Max 30 points for savings
  const oaScore = Math.min(25, oaPenetrationPercent * 0.5); // Max 25 points for OA usage
  const demandScore = Math.max(0, 25 - consumersNearDemandLimit * 5); // Max 25 points for demand management
  const dataScore = Math.max(0, 20 - (consumersMissingBills + consumersMissingOaData) * 3); // Max 20 points for data quality
  const traderEfficiencyScore = Math.round(savingsScore + oaScore + demandScore + dataScore);
  
  return {
    totalConsumers,
    activeConsumersThisMonth,
    totalDailyPowerDeliveredKwh: Math.round(totalDailyPowerDeliveredKwh),
    totalWeeklyPowerDeliveredMwh: Math.round(totalWeeklyPowerDeliveredMwh),
    totalMonthlyPowerDeliveredMwh: Math.round(totalMonthlyPowerDeliveredMwh),
    dailySpend: Math.round(dailySpend),
    weeklySpend: Math.round(weeklySpend),
    monthlySpend: Math.round(totalPortfolioSpend),
    monthlySavingsOpportunity: Math.round(savingsOpportunity),
    monthlySavingsPercent: Math.round(savingsPercent * 10) / 10,
    totalConnectedLoadMw: Math.round(totalConnectedLoadMw * 100) / 100,
    totalMonthlyConsumptionMwh: Math.round(totalMonthlyConsumptionMwh),
    totalPortfolioSpend: Math.round(totalPortfolioSpend),
    optimizedSpend: Math.round(optimizedSpend),
    savingsOpportunity: Math.round(savingsOpportunity),
    savingsPercent: Math.round(savingsPercent * 10) / 10,
    avgEffectiveTariff: Math.round(avgEffectiveTariff * 100) / 100,
    highestTariff: sortedTariffs[0],
    lowestTariff: sortedTariffs[sortedTariffs.length - 1],
    oaPenetrationPercent: Math.round(oaPenetrationPercent),
    consumersWithOaEnabled,
    consumersUnderutilizingOa,
    totalOaEnergyMwh: Math.round(totalOaEnergyMwh),
    portfolioPeakDemandMw: Math.round(portfolioPeakDemandMw * 100) / 100,
    avgDemandUtilization: Math.round(avgDemandUtilization),
    consumersNearDemandLimit,
    estimatedPenaltyExposure: Math.round(estimatedPenaltyExposure),
    totalArrearsExposure: Math.round(totalArrearsExposure),
    consumersMissingBills,
    consumersMissingOaData,
    peakHourEnergySharePercent: Math.round(peakHourEnergySharePercent),
    offPeakUtilizationPercent: Math.round(offPeakUtilizationPercent),
    highCostTodSpend: Math.round(highCostTodSpend),
    spendTrend: generateTrends(totalPortfolioSpend, 0.15, 'stable'),
    demandTrend: generateTrends(portfolioPeakDemandMw * 1000, 0.1, 'up'),
    oaTrend: generateTrends(oaPenetrationPercent, 0.2, 'up'),
    savingsTrend: generateTrends(savingsOpportunity, 0.2, 'up'),
    traderEfficiencyScore,
    consumers,
  };
};

// ==========================================
// FINTECH DASHBOARD DATA GENERATORS
// ==========================================

const voltageLevels = ['11 kV', '33 kV', '66 kV', '132 kV', '220 kV'];
const riskStatuses: ('Stable' | 'Volatile' | 'Tariff Risk')[] = ['Stable', 'Stable', 'Stable', 'Volatile', 'Tariff Risk'];

// Generate 15-minute slot data for 24 hours
const generate15MinSlotData = (): SlotData15Min[] => {
  const slots: SlotData15Min[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let quarter = 0; quarter < 4; quarter++) {
      const time = `${String(hour).padStart(2, '0')}:${String(quarter * 15).padStart(2, '0')}`;
      // Peak hours: 6-10 AM and 6-10 PM
      const isPeak = (hour >= 6 && hour < 10) || (hour >= 18 && hour < 22);
      // Base consumption varies by time of day
      const baseConsumption = isPeak ? 800 + Math.random() * 400 : 400 + Math.random() * 300;
      slots.push({
        time,
        consumption: Math.round(baseConsumption),
        isPeak,
      });
    }
  }
  return slots;
};

// Generate value gap data for a month
const generateValueGapData = (): ValueGapDataPoint[] => {
  return Array.from({ length: 30 }, (_, i) => {
    const day = i + 1;
    const baseDiscom = 150000 + Math.random() * 50000;
    const savings = 0.08 + Math.random() * 0.08; // 8-16% savings
    return {
      day,
      discomCost: Math.round(baseDiscom),
      proltCost: Math.round(baseDiscom * (1 - savings)),
    };
  });
};

// Convert EnhancedConsumerData to FintechConsumerData
const enhanceToFintechConsumer = (consumer: EnhancedConsumerData, index: number): FintechConsumerData => {
  const realizedSavings = consumer.savingsOpportunity * (0.6 + Math.random() * 0.3); // 60-90% of opportunity realized
  
  // Credit rating based on various factors
  const getCreditRating = (): 'A' | 'B' | 'C' | 'D' => {
    if (consumer.arrearsAmount === 0 && !consumer.missingBills && consumer.riskFlag === 'low') return 'A';
    if (consumer.arrearsAmount < consumer.monthlySpend * 0.5 && consumer.riskFlag !== 'high') return 'B';
    if (consumer.arrearsAmount < consumer.monthlySpend && consumer.riskFlag !== 'high') return 'C';
    return 'D';
  };
  
  return {
    ...consumer,
    voltageLevel: voltageLevels[index % voltageLevels.length],
    bidEfficiencyScore: 70 + Math.floor(Math.random() * 30), // 70-100
    riskStatus: riskStatuses[index % riskStatuses.length],
    realizedSavings: Math.round(realizedSavings),
    realizedSavingsPercent: Math.round((realizedSavings / consumer.monthlySpend) * 100 * 10) / 10,
    slotData15min: generate15MinSlotData(),
    creditRating: getCreditRating(),
  };
};

// Main function to generate Fintech dashboard data
export const generateFintechDashboardData = (): FintechPortfolioAnalytics => {
  const baseData = generateMockDashboardData();
  const fintechConsumers = baseData.consumers.map((consumer, index) => 
    enhanceToFintechConsumer(consumer, index)
  );
  
  // UNIFIED COMMISSION MODEL: ₹0.07/kWh on OA energy traded
  // This ensures consistency between TraderDashboard and ProfitDashboard
  const commissionRatePerKwh = 0.07;
  const totalOaEnergyKwh = fintechConsumers.reduce((sum, c) => sum + c.oaEnergyMwh * 1000, 0);
  const traderEarnings = Math.round(totalOaEnergyKwh * commissionRatePerKwh);
  
  // Calculate total energy traded in GWh
  const totalEnergyTradedGwh = fintechConsumers.reduce((sum, c) => sum + c.oaEnergyMwh, 0) / 1000;
  
  // Bid success/failure rates
  const avgBidEfficiency = fintechConsumers.reduce((sum, c) => sum + c.bidEfficiencyScore, 0) / fintechConsumers.length;
  const bidSuccessRate = Math.round(avgBidEfficiency);
  const bidFailureRate = 100 - bidSuccessRate;
  
  // New KPIs: Energy scheduled vs traded vs deviation
  const energyScheduledMwh = fintechConsumers.reduce((sum, c) => sum + c.oaEnergyMwh * 1.15, 0); // Scheduled is slightly higher
  const energySuccessfullyTradedMwh = fintechConsumers.reduce((sum, c) => sum + c.oaEnergyMwh, 0);
  const deviationObservedMwh = energyScheduledMwh - energySuccessfullyTradedMwh;
  const deviationPercent = (deviationObservedMwh / energyScheduledMwh) * 100;
  
  // Top customer and sector
  const sortedByVolume = [...fintechConsumers].sort((a, b) => b.oaEnergyMwh - a.oaEnergyMwh);
  const topCustomer = sortedByVolume[0];
  
  // Group by category to find top sector
  const sectorVolumes = fintechConsumers.reduce((acc, c) => {
    acc[c.category] = (acc[c.category] || 0) + c.oaEnergyMwh;
    return acc;
  }, {} as Record<string, number>);
  const topSector = Object.entries(sectorVolumes).sort((a, b) => b[1] - a[1])[0];
  
  return {
    ...baseData,
    traderEarnings,
    totalEnergyTradedGwh: Math.round(totalEnergyTradedGwh * 10) / 10,
    bidSuccessRate,
    bidFailureRate,
    valueGapData: generateValueGapData(),
    fintechConsumers,
    energyScheduledMwh: Math.round(energyScheduledMwh),
    energySuccessfullyTradedMwh: Math.round(energySuccessfullyTradedMwh),
    deviationObservedMwh: Math.round(deviationObservedMwh),
    deviationPercent: Math.round(deviationPercent * 10) / 10,
    topCustomerName: topCustomer?.name || 'N/A',
    topCustomerVolume: topCustomer ? Math.round(topCustomer.oaEnergyMwh) : 0,
    topSectorTradedIn: topSector?.[0] || 'Industrial',
    topSectorVolume: topSector ? Math.round(topSector[1]) : 0,
  };
};

// ==========================================
// PROFIT DASHBOARD DATA GENERATORS
// ==========================================

const generateEarningsBridgeData = (): EarningsBridgeDataPoint[] => {
  return Array.from({ length: 30 }, (_, i) => {
    const day = i + 1;
    const baseEarnings = 25000 + Math.random() * 15000;
    const potentialMultiplier = 1.15 + Math.random() * 0.25;
    return {
      day,
      actualEarnings: Math.round(baseEarnings),
      potentialEarnings: Math.round(baseEarnings * potentialMultiplier),
    };
  });
};

const generateProfitHeatmapData = (): ProfitHeatmapSlot[] => {
  const slots: ProfitHeatmapSlot[] = [];
  for (let day = 1; day <= 30; day++) {
    for (let hour = 0; hour < 24; hour++) {
      for (let quarter = 0; quarter < 4; quarter++) {
        const timeSlot = `${String(hour).padStart(2, '0')}:${String(quarter * 15).padStart(2, '0')}`;
        const isPeak = (hour >= 6 && hour < 10) || (hour >= 18 && hour < 22);
        const baseComm = isPeak ? 150 + Math.random() * 100 : 50 + Math.random() * 80;
        const missedChance = Math.random();
        slots.push({
          day,
          timeSlot,
          commissionEarned: missedChance > 0.3 ? Math.round(baseComm) : 0,
          commissionMissed: missedChance <= 0.3 ? Math.round(baseComm * (0.5 + Math.random() * 0.5)) : 0,
        });
      }
    }
  }
  return slots;
};

const adviceOptions = [
  "High Gap: Needs Bid Price Adjustment",
  "Stable: Maintain Strategy",
  "Moderate Gap: Consider ToD Shift",
  "Risk Alert: Payment Pending",
  "Stable: Top Performer",
];

export const generateProfitDashboardData = (fintechData: FintechPortfolioAnalytics): ProfitAnalytics => {
  const commissionRate = 0.07;
  const totalEnergyKwh = fintechData.totalEnergyTradedGwh * 1000000;
  const totalCommission = totalEnergyKwh * commissionRate;
  
  const profitCustomers: ProfitCustomerData[] = fintechData.fintechConsumers.map((c, i) => {
    const energyTraded = c.oaEnergyMwh * 1000;
    const earnings = energyTraded * commissionRate;
    const untappedGap = (c.monthlyConsumptionMwh * 1000 - energyTraded) * commissionRate * 0.4;
    return {
      id: c.id,
      name: c.name,
      energyTradedKwh: energyTraded,
      yourEarnings: Math.round(earnings),
      earningsSharePercent: (earnings / totalCommission) * 100,
      untappedProfitGap: Math.round(untappedGap),
      actionableAdvice: adviceOptions[i % adviceOptions.length],
    };
  });

  const sortedByEarnings = [...profitCustomers].sort((a, b) => b.yourEarnings - a.yourEarnings);
  const mvc = sortedByEarnings[0];
  const earningsBridgeData = generateEarningsBridgeData();
  const totalActual = earningsBridgeData.reduce((s, d) => s + d.actualEarnings, 0);
  const totalPotential = earningsBridgeData.reduce((s, d) => s + d.potentialEarnings, 0);

  return {
    totalCommissionEarned: Math.round(totalCommission),
    commissionRatePerKwh: commissionRate,
    commissionGrowthPercent: 12.5 + Math.random() * 8,
    profitGap: Math.round(totalPotential - totalActual),
    profitGapChangePercent: -5 + Math.random() * 10,
    portfolioBidSuccessRate: fintechData.bidSuccessRate,
    successfulBidsCount: Math.round(fintechData.bidSuccessRate * 2.4),
    totalBidsPlaced: 240,
    bidSuccessChangePercent: 2.3 + Math.random() * 3,
    mvcName: mvc.name,
    mvcEarningsShare: mvc.earningsSharePercent,
    earningsBridgeData,
    profitCustomers,
    heatmapData: generateProfitHeatmapData(),
  };
};
