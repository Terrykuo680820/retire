import React, { useState, useMemo, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Wallet, Home, Car, TrendingUp, ShieldCheck, AlertCircle, ChevronRight, Settings2, Heart, Wrench, TrendingDown, Users, Download, Copy, Trash2, Plus } from 'lucide-react';

/**
 * Design Philosophy: Warm Rationalism
 * - Deep Wood Brown (#78350f) + Amber Gold (#d97706) color scheme
 * - Non-symmetric layout: 2/3 charts + 1/3 sidebar
 * - Time narrative from age 22 to 100 (full life cycle)
 * - Warm, professional, trustworthy aesthetic
 */

interface PlanParams {
  startAge: number;
  annualSavings: number;
  savingsReturnRate: number;
  currentAge: number;
  stockInitial: number;
  cashInitial: number;
  savingsInsurance: number;
  houseLoanMonthly: number;
  oldHouseRent: number;
  earlyRetirementSpend: number;
  peakSpend: number;
  lateSpend: number;
  carBudget: number;
  carAge: number;
  returnRate: number;
  moveAge: number;
  laborPension: number;
  laborMonthly: number;
  medicalBudget: number;
  medicalAge: number;
  medicalEnabled: boolean;
  renovationBudget: number;
  renovationInterval: number;
  renovationEnabled: boolean;
  inflationRate: number;
  medicalInflationRate: number;
  inflationEnabled: boolean;
  childrenSupportBudget: number;
  childrenSupportAge: number;
  childrenSupportEnabled: boolean;
  name?: string;
}

interface TimelineDataPoint {
  age: number;
  stock: number;
  cash: number;
  savings: number;
  total: number;
  spend: number;
  phase: string;
  isWarning: boolean;
}

const SCENARIO_PRESETS = {
  conservative: {
    name: '保守方案',
    description: '低風險投資策略',
    returnRate: 0.04,
    inflationRate: 0.025,
    medicalInflationRate: 0.035,
  },
  moderate: {
    name: '中等方案',
    description: '平衡風險與收益',
    returnRate: 0.06,
    inflationRate: 0.02,
    medicalInflationRate: 0.03,
  },
  optimistic: {
    name: '樂觀方案',
    description: '積極投資策略',
    returnRate: 0.08,
    inflationRate: 0.015,
    medicalInflationRate: 0.025,
  },
};

const DEFAULT_PARAMS: PlanParams = {
  startAge: 22,
  annualSavings: 30,
  savingsReturnRate: 0.04,
  currentAge: 47,
  stockInitial: 1200,
  cashInitial: 182,
  savingsInsurance: 160,
  houseLoanMonthly: 3.2,
  oldHouseRent: 1.0,
  earlyRetirementSpend: 9,
  peakSpend: 14,
  lateSpend: 10,
  carBudget: 150,
  carAge: 55,
  returnRate: 0.06,
  moveAge: 57,
  laborPension: 200,
  laborMonthly: 3,
  medicalBudget: 100,
  medicalAge: 65,
  medicalEnabled: true,
  renovationBudget: 40,
  renovationInterval: 10,
  renovationEnabled: true,
  inflationRate: 0.02,
  medicalInflationRate: 0.03,
  inflationEnabled: true,
  childrenSupportBudget: 200,
  childrenSupportAge: 50,
  childrenSupportEnabled: false,
  name: '預設方案',
};

const RetirementPlanner = () => {
  const [params, setParams] = useState<PlanParams>(DEFAULT_PARAMS);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [savedPlans, setSavedPlans] = useState<PlanParams[]>([]);
  const [comparePlans, setComparePlans] = useState<PlanParams[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [planName, setPlanName] = useState('我的方案');

  // Load saved plans from localStorage
  React.useEffect(() => {
    const saved = localStorage.getItem('retirementPlans');
    if (saved) {
      try {
        setSavedPlans(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load saved plans', e);
      }
    }
  }, []);

  // Save plans to localStorage
  const savePlan = useCallback(() => {
    const newPlan = { ...params, name: planName };
    const updated = [...savedPlans, newPlan];
    setSavedPlans(updated);
    localStorage.setItem('retirementPlans', JSON.stringify(updated));
    alert(`方案「${planName}」已保存！`);
    setPlanName('我的方案');
  }, [params, planName, savedPlans]);

  const deletePlan = useCallback((index: number) => {
    const updated = savedPlans.filter((_, i) => i !== index);
    setSavedPlans(updated);
    localStorage.setItem('retirementPlans', JSON.stringify(updated));
  }, [savedPlans]);

  const loadPlan = useCallback((plan: PlanParams) => {
    setParams(plan);
    setShowComparison(false);
  }, []);

  const toggleComparePlan = useCallback((plan: PlanParams) => {
    setComparePlans(prev => {
      const exists = prev.some(p => p.name === plan.name);
      if (exists) {
        return prev.filter(p => p.name !== plan.name);
      } else {
        return [...prev, plan];
      }
    });
  }, []);

  const applyScenario = useCallback((scenario: keyof typeof SCENARIO_PRESETS) => {
    const preset = SCENARIO_PRESETS[scenario];
    setParams(prev => ({
      ...prev,
      returnRate: preset.returnRate,
      inflationRate: preset.inflationRate,
      medicalInflationRate: preset.medicalInflationRate,
    }));
  }, []);

  // --- 核心邏輯計算 ---
  const calculateTimeline = useCallback((planParams: PlanParams): TimelineDataPoint[] => {
    let data: TimelineDataPoint[] = [];
    let stock = planParams.stockInitial;
    let cash = planParams.cashInitial;
    let savings = planParams.savingsInsurance;
    let bufferFund = 0;
    let cumulativeAssets = 0;

    // 22-47 歲累積階段
    for (let age = planParams.startAge; age < planParams.currentAge; age++) {
      cumulativeAssets += planParams.annualSavings;
      cumulativeAssets = cumulativeAssets * (1 + planParams.savingsReturnRate);
      
      data.push({
        age,
        stock: 0,
        cash: 0,
        savings: Math.round(cumulativeAssets),
        total: Math.round(cumulativeAssets),
        spend: 0,
        phase: 'accumulation',
        isWarning: false
      });
    }

    // 47-100 歲退休階段
    for (let age = planParams.currentAge; age <= 100; age++) {
      let annualSpend = 0;
      let annualIncome = 0;
      let monthlySpend = 0;
      
      // 1. 定義各階段支出
      if (age <= 48) monthlySpend = planParams.earlyRetirementSpend;
      else if (age >= 49 && age <= 53) {
        const schoolSpends: Record<number, number> = { 49: 9, 50: 11, 51: 11, 52: 12, 53: 12 };
        monthlySpend = schoolSpends[age] || planParams.peakSpend;
      }
      else if (age >= 54 && age <= 75) monthlySpend = planParams.peakSpend;
      else monthlySpend = planParams.lateSpend;

      // 應用通膨調整
      if (planParams.inflationEnabled && age > planParams.currentAge) {
        const yearsPassed = age - planParams.currentAge;
        monthlySpend = monthlySpend * Math.pow(1 + planParams.inflationRate, yearsPassed);
      }

      // 2. 房貸與房租邏輯
      let monthlyLoan = (age < 70) ? planParams.houseLoanMonthly : 0;
      let monthlyRentIncome = 0;
      
      if (age < planParams.moveAge) {
        monthlyRentIncome = 2.8; 
      } else {
        monthlyRentIncome = planParams.oldHouseRent;
      }

      const netHousingCost = Math.max(0, monthlyLoan - monthlyRentIncome);
      annualSpend = (monthlySpend + netHousingCost) * 12;

      // 3. 特殊事件
      let specialIncome = 0;
      if (age === 60) specialIncome += planParams.laborPension;
      if (age >= 60) annualIncome += planParams.laborMonthly * 12;

      if (age === planParams.carAge) annualSpend += planParams.carBudget;

      // 4. 醫療與長照費用
      if (planParams.medicalEnabled && age === planParams.medicalAge) {
        annualSpend += planParams.medicalBudget;
      }

      // 5. 房屋修繕費用
      if (planParams.renovationEnabled) {
        const yearsSinceStart = age - planParams.currentAge;
        if (yearsSinceStart > 0 && yearsSinceStart % planParams.renovationInterval === 0) {
          annualSpend += planParams.renovationBudget;
        }
      }

      // 6. 子女突發性支援
      if (planParams.childrenSupportEnabled && age === planParams.childrenSupportAge) {
        annualSpend += planParams.childrenSupportBudget;
      }

      // 7. 現金與股市流向
      if (age === 49) {
        const totalBufferNeeded = (9 + 11*3 + 12) * 12 + (0.4 * 12 * 5);
        const withdraw = Math.min(stock, totalBufferNeeded);
        stock -= withdraw;
        bufferFund = withdraw;
      }

      // 提領邏輯
      let drawFromStock = 0;
      if (age <= 48) {
        if (cash >= annualSpend) {
          cash -= annualSpend;
        } else {
          drawFromStock = annualSpend - cash;
          cash = 0;
        }
      } else if (age >= 49 && age <= 53) {
        if (bufferFund >= annualSpend) {
          bufferFund -= annualSpend;
        } else {
          drawFromStock = annualSpend - bufferFund;
          bufferFund = 0;
        }
      } else {
        drawFromStock = Math.max(0, annualSpend - annualIncome);
      }

      stock = (stock - drawFromStock + specialIncome) * (1 + planParams.returnRate);
      if (stock < 0) stock = 0;

      const savingsGrowthRate = planParams.inflationEnabled ? 1.02 * Math.pow(1 + planParams.medicalInflationRate, 0.01) : 1.02;
      savings = savings * savingsGrowthRate;

      data.push({
        age,
        stock: Math.round(stock),
        cash: Math.round(cash + bufferFund),
        savings: Math.round(savings),
        total: Math.round(stock + cash + bufferFund + savings),
        spend: Math.round(monthlySpend),
        phase: 'retirement',
        isWarning: (stock / (annualSpend / 12) < 50) && age < 75
      });
    }
    return data;
  }, []);

  const timelineData = useMemo(() => calculateTimeline(params), [params, calculateTimeline]);
  const currentData = useMemo(() => {
    if (!timelineData || timelineData.length === 0) return null;
    return timelineData[timelineData.length - 1];
  }, [timelineData]);
  const retirementStartData = useMemo(() => {
    if (!timelineData || timelineData.length === 0) return null;
    return timelineData.find(d => d.age === params.currentAge);
  }, [timelineData, params.currentAge]);

  // Generate PDF report
  const generatePDFReport = useCallback(() => {
    const reportContent = `
退休理財規劃報告
木質時光 - 個人理財顧問系統

方案名稱: ${params.name || '預設方案'}
生成時間: ${new Date().toLocaleDateString('zh-TW')}

========== 基本設定 ==========
規劃年齡範圍: ${params.startAge} - 100 歲
退休年齡: ${params.currentAge} 歲
每年儲蓄: ${params.annualSavings} 萬
儲蓄回報率: ${(params.savingsReturnRate * 100).toFixed(2)}%

========== 47 歲初始資產 ==========
股市資產: ${params.stockInitial} 萬
增貸現金: ${params.cashInitial} 萬
儲蓄險: ${params.savingsInsurance} 萬

========== 支出規劃 ==========
47-48 歲月支出: ${params.earlyRetirementSpend} 萬
54-75 歲月支出: ${params.peakSpend} 萬
76 歲後月支出: ${params.lateSpend} 萬

========== 風險因素 ==========
重大醫療與長照: ${params.medicalEnabled ? `${params.medicalAge} 歲，${params.medicalBudget} 萬` : '未啟用'}
房屋修繕費用: ${params.renovationEnabled ? `每 ${params.renovationInterval} 年，${params.renovationBudget} 萬` : '未啟用'}
通膨調整: ${params.inflationEnabled ? `一般 ${(params.inflationRate * 100).toFixed(2)}%，醫療 ${(params.medicalInflationRate * 100).toFixed(2)}%` : '未啟用'}
子女支援: ${params.childrenSupportEnabled ? `${params.childrenSupportAge} 歲，${params.childrenSupportBudget} 萬` : '未啟用'}

========== 投資與回報 ==========
股市預期回報率: ${(params.returnRate * 100).toFixed(2)}%

========== 規劃結果 ==========
47 歲資產總值: ${retirementStartData?.total} 萬
100 歲預計遺產: ${currentData?.total} 萬

========== 建議 ==========
1. 定期檢視規劃，建議每年 1 月 1 日重新盤點資產與規則
2. 根據實際投資回報調整預期，保持策略靈活性
3. 關注醫療與長照成本，適時調整儲蓄險額度
4. 考慮通膨影響，定期調整支出預算

本報告由木質時光系統自動生成，僅供參考。
建議諮詢專業理財顧問進行深入分析。
    `;

    // Create and download text file as PDF-like format
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(reportContent));
    element.setAttribute('download', `退休規劃報告_${params.name || '方案'}_${new Date().toISOString().split('T')[0]}.txt`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }, [params, currentData, retirementStartData]);

  const milestones = [
    { age: "47-48", desc: "靜候複利，完全消耗現金桶", icon: <Wallet size={14}/> },
    { age: "49-53", desc: "切出 650萬 緩衝金專款專用", icon: <ShieldCheck size={14}/> },
    { age: "55", desc: "換車計畫 (150萬預算)", icon: <Car size={14}/> },
    { age: "57", desc: "搬回自住，舊公寓出租 1萬", icon: <Home size={14}/> },
    { age: "60", desc: "勞退 200萬補血，勞保啟動", icon: <TrendingUp size={14}/> },
    { age: "70", desc: "3.2萬房貸繳清，現金流反轉", icon: <ShieldCheck size={14}/> }
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-stone-900 flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-800 rounded-sm flex items-center justify-center">
                <span className="text-white text-lg font-bold">木</span>
              </div>
              木質時光
            </h1>
            <p className="text-stone-500 mt-2 text-sm md:text-base">退休理財全景規劃 | {params.startAge} 歲至 100 歲的資產、支出與生活品質平衡</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => generatePDFReport()}
              className="flex items-center gap-2 bg-green-700 text-white px-4 py-2 rounded-lg hover:bg-green-800 transition-all duration-200 whitespace-nowrap"
            >
              <Download size={18} /> 
              <span className="hidden sm:inline">下載報告</span>
            </button>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center gap-2 bg-amber-800 text-white px-4 py-2 rounded-lg hover:bg-amber-900 transition-all duration-200 whitespace-nowrap"
            >
              <Settings2 size={18} /> 
              <span className="hidden sm:inline">調整參數</span>
              <span className="sm:hidden">設定</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        
        {/* Scenario Selector */}
        <div className="mb-8 bg-white p-6 rounded-xl shadow-sm border border-stone-200">
          <h3 className="font-serif font-bold mb-4 text-amber-900">📊 快速情景分析</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(SCENARIO_PRESETS).map(([key, preset]) => {
              const isActive = params.returnRate === preset.returnRate && params.inflationRate === preset.inflationRate;
              return (
                <button
                  key={key}
                  onClick={() => applyScenario(key as keyof typeof SCENARIO_PRESETS)}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    isActive
                      ? 'border-amber-600 bg-amber-50 ring-2 ring-amber-400 shadow-md'
                      : 'border-stone-200 hover:border-amber-600 hover:bg-amber-50'
                  }`}
                >
                  <h4 className="font-bold text-stone-900">{preset.name}</h4>
                  <p className="text-sm text-stone-600 mb-2">{preset.description}</p>
                  <div className="text-xs text-stone-500">
                    <p>股市回報: {(preset.returnRate * 100).toFixed(1)}%</p>
                    <p>通膨率: {(preset.inflationRate * 100).toFixed(1)}%</p>
                  </div>
                  {isActive && <p className="text-xs text-amber-700 font-bold mt-2">✓ 已套用</p>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="mb-8 bg-white p-6 rounded-xl shadow-sm border border-stone-200 animate-in fade-in slide-in-from-top-4">
            {/* Tab Navigation */}
            <div className="flex flex-wrap gap-2 mb-6 border-b border-stone-200 pb-4">
              <button
                onClick={() => setActiveTab('basic')}
                className={`px-4 py-2 rounded-lg font-serif font-bold transition-all ${
                  activeTab === 'basic'
                    ? 'bg-amber-800 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                基礎設定
              </button>
              <button
                onClick={() => setActiveTab('medical')}
                className={`px-4 py-2 rounded-lg font-serif font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'medical'
                    ? 'bg-amber-800 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Heart size={16} /> 醫療與長照
              </button>
              <button
                onClick={() => setActiveTab('renovation')}
                className={`px-4 py-2 rounded-lg font-serif font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'renovation'
                    ? 'bg-amber-800 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Wrench size={16} /> 房屋修繕
              </button>
              <button
                onClick={() => setActiveTab('inflation')}
                className={`px-4 py-2 rounded-lg font-serif font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'inflation'
                    ? 'bg-amber-800 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                <TrendingDown size={16} /> 通膨調整
              </button>
              <button
                onClick={() => setActiveTab('children')}
                className={`px-4 py-2 rounded-lg font-serif font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'children'
                    ? 'bg-amber-800 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Users size={16} /> 子女支援
              </button>
            </div>

            {/* Tab Content */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Basic Settings */}
              {activeTab === 'basic' && (
                <>
                  <section>
                    <h3 className="font-serif font-bold mb-4 flex items-center gap-2 text-amber-900"><Wallet size={16}/> 22-47 歲累積階段</h3>
                    <div className="space-y-4">
                      <label className="block text-sm">
                        <span className="text-stone-600">開始年齡:</span>
                        <input type="number" value={params.startAge} onChange={e => setParams({...params, startAge: Number(e.target.value)})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                      <label className="block text-sm">
                        <span className="text-stone-600">每年儲蓄 (萬):</span>
                        <input type="number" value={params.annualSavings} onChange={e => setParams({...params, annualSavings: Number(e.target.value)})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                      <label className="block text-sm">
                        <span className="text-stone-600">儲蓄回報率 (%):</span>
                        <input type="number" step="0.01" value={params.savingsReturnRate * 100} onChange={e => setParams({...params, savingsReturnRate: Number(e.target.value) / 100})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                    </div>
                  </section>
                  <section>
                    <h3 className="font-serif font-bold mb-4 flex items-center gap-2 text-amber-900"><Wallet size={16}/> 47 歲初始資產</h3>
                    <div className="space-y-4">
                      <label className="block text-sm">
                        <span className="text-stone-600">初始股市 (萬):</span>
                        <input type="number" value={params.stockInitial} onChange={e => setParams({...params, stockInitial: Number(e.target.value)})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                      <label className="block text-sm">
                        <span className="text-stone-600">增貸現金 (萬):</span>
                        <input type="number" value={params.cashInitial} onChange={e => setParams({...params, cashInitial: Number(e.target.value)})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                      <label className="block text-sm">
                        <span className="text-stone-600">儲蓄險 (萬):</span>
                        <input type="number" value={params.savingsInsurance} onChange={e => setParams({...params, savingsInsurance: Number(e.target.value)})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                    </div>
                  </section>
                  <section>
                    <h3 className="font-serif font-bold mb-4 flex items-center gap-2 text-amber-900"><TrendingUp size={16}/> 階段支出 (月)</h3>
                    <div className="space-y-4">
                      <label className="block text-sm">
                        <span className="text-stone-600">47-48歲 (萬):</span>
                        <input type="number" value={params.earlyRetirementSpend} onChange={e => setParams({...params, earlyRetirementSpend: Number(e.target.value)})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                      <label className="block text-sm">
                        <span className="text-stone-600">54-75歲 (萬):</span>
                        <input type="number" value={params.peakSpend} onChange={e => setParams({...params, peakSpend: Number(e.target.value)})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                      <label className="block text-sm">
                        <span className="text-stone-600">76歲後 (萬):</span>
                        <input type="number" value={params.lateSpend} onChange={e => setParams({...params, lateSpend: Number(e.target.value)})} className="float-right w-24 border border-stone-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                      </label>
                    </div>
                  </section>
                </>
              )}

              {/* Medical Settings */}
              {activeTab === 'medical' && (
                <section className="md:col-span-3">
                  <div className="flex items-center gap-3 mb-6">
                    <input
                      type="checkbox"
                      checked={params.medicalEnabled}
                      onChange={e => setParams({...params, medicalEnabled: e.target.checked})}
                      className="w-5 h-5 cursor-pointer"
                    />
                    <h3 className="font-serif font-bold text-amber-900 flex items-center gap-2"><Heart size={18}/> 啟用重大醫療與長照費用</h3>
                  </div>
                  {params.medicalEnabled && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-stone-50 p-6 rounded-lg">
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">醫療預算 (萬):</span>
                        </label>
                        <input type="number" value={params.medicalBudget} onChange={e => setParams({...params, medicalBudget: Number(e.target.value)})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">建議：100-200 萬，用於重大手術、住院、長期照護</p>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">發生年齡:</span>
                        </label>
                        <input type="number" value={params.medicalAge} onChange={e => setParams({...params, medicalAge: Number(e.target.value)})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">預估重大醫療發生的年齡</p>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">儲蓄險備用:</span>
                        </label>
                        <div className="text-2xl font-bold text-amber-800">{params.savingsInsurance} 萬</div>
                        <p className="text-xs text-stone-500 mt-2">當前儲蓄險額度可作為醫療費用緩衝</p>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Renovation Settings */}
              {activeTab === 'renovation' && (
                <section className="md:col-span-3">
                  <div className="flex items-center gap-3 mb-6">
                    <input
                      type="checkbox"
                      checked={params.renovationEnabled}
                      onChange={e => setParams({...params, renovationEnabled: e.target.checked})}
                      className="w-5 h-5 cursor-pointer"
                    />
                    <h3 className="font-serif font-bold text-amber-900 flex items-center gap-2"><Wrench size={18}/> 啟用房屋修繕費用</h3>
                  </div>
                  {params.renovationEnabled && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-stone-50 p-6 rounded-lg">
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">修繕預算 (萬):</span>
                        </label>
                        <input type="number" value={params.renovationBudget} onChange={e => setParams({...params, renovationBudget: Number(e.target.value)})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">每次修繕預算，含水電、防水、裝修</p>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">修繕週期 (年):</span>
                        </label>
                        <input type="number" value={params.renovationInterval} onChange={e => setParams({...params, renovationInterval: Number(e.target.value)})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">每隔多少年進行一次修繕</p>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">預計修繕次數:</span>
                        </label>
                        <div className="text-2xl font-bold text-amber-800">{Math.floor((100 - params.currentAge) / params.renovationInterval)} 次</div>
                        <p className="text-xs text-stone-500 mt-2">從 {params.currentAge} 歲到 100 歲</p>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Inflation Settings */}
              {activeTab === 'inflation' && (
                <section className="md:col-span-3">
                  <div className="flex items-center gap-3 mb-6">
                    <input
                      type="checkbox"
                      checked={params.inflationEnabled}
                      onChange={e => setParams({...params, inflationEnabled: e.target.checked})}
                      className="w-5 h-5 cursor-pointer"
                    />
                    <h3 className="font-serif font-bold text-amber-900 flex items-center gap-2"><TrendingDown size={18}/> 啟用通膨調整</h3>
                  </div>
                  {params.inflationEnabled && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-stone-50 p-6 rounded-lg">
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">一般通膨率 (%):</span>
                        </label>
                        <input type="number" step="0.01" value={params.inflationRate * 100} onChange={e => setParams({...params, inflationRate: Number(e.target.value) / 100})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">應用於日常支出，建議 2-3%</p>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">醫療通膨率 (%):</span>
                        </label>
                        <input type="number" step="0.01" value={params.medicalInflationRate * 100} onChange={e => setParams({...params, medicalInflationRate: Number(e.target.value) / 100})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">醫療物價漲幅較快，建議 3-4%</p>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">股市回報率 (%):</span>
                        </label>
                        <input type="number" step="0.01" value={params.returnRate * 100} onChange={e => setParams({...params, returnRate: Number(e.target.value) / 100})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">長期股市回報，建議 5-7%</p>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Children Support Settings */}
              {activeTab === 'children' && (
                <section className="md:col-span-3">
                  <div className="flex items-center gap-3 mb-6">
                    <input
                      type="checkbox"
                      checked={params.childrenSupportEnabled}
                      onChange={e => setParams({...params, childrenSupportEnabled: e.target.checked})}
                      className="w-5 h-5 cursor-pointer"
                    />
                    <h3 className="font-serif font-bold text-amber-900 flex items-center gap-2"><Users size={18}/> 啟用子女突發性支援</h3>
                  </div>
                  {params.childrenSupportEnabled && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-stone-50 p-6 rounded-lg">
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">支援預算 (萬):</span>
                        </label>
                        <input type="number" value={params.childrenSupportBudget} onChange={e => setParams({...params, childrenSupportBudget: Number(e.target.value)})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">用於留學、創業、購屋贊助等</p>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">支援年齡:</span>
                        </label>
                        <input type="number" value={params.childrenSupportAge} onChange={e => setParams({...params, childrenSupportAge: Number(e.target.value)})} className="w-full border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"/>
                        <p className="text-xs text-stone-500 mt-2">預估需要支援子女的年齡</p>
                      </div>
                      <div>
                        <label className="block text-sm mb-2">
                          <span className="text-stone-600 font-bold">說明:</span>
                        </label>
                        <p className="text-sm text-stone-600">此項支援為一次性費用，可根據實際需求調整金額和年齡。</p>
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>

            {/* Save Plan Section */}
            <div className="mt-8 pt-6 border-t border-stone-200">
              <h3 className="font-serif font-bold mb-4 text-amber-900">💾 保存方案</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={planName}
                  onChange={e => setPlanName(e.target.value)}
                  placeholder="輸入方案名稱"
                  className="flex-1 border border-stone-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600"
                />
                <button
                  onClick={savePlan}
                  className="flex items-center gap-2 bg-amber-800 text-white px-4 py-2 rounded-lg hover:bg-amber-900 transition-all"
                >
                  <Plus size={18} /> 保存
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Saved Plans & Comparison */}
        {savedPlans.length > 0 && (
          <div className="mb-8 bg-white p-6 rounded-xl shadow-sm border border-stone-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif font-bold text-amber-900">📁 已保存的方案</h3>
              <button
                onClick={() => setShowComparison(!showComparison)}
                className="text-sm bg-amber-100 text-amber-900 px-3 py-1 rounded hover:bg-amber-200 transition-all"
              >
                {showComparison ? '關閉比較' : '開啟比較'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedPlans.map((plan, idx) => (
                <div key={idx} className="p-4 border border-stone-200 rounded-lg hover:border-amber-600 transition-all">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-stone-900">{plan.name}</h4>
                    <button
                      onClick={() => deletePlan(idx)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <p className="text-xs text-stone-500 mb-3">股市回報: {(plan.returnRate * 100).toFixed(1)}%</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => loadPlan(plan)}
                      className="flex-1 text-sm bg-amber-800 text-white px-3 py-1 rounded hover:bg-amber-900 transition-all"
                    >
                      載入
                    </button>
                    {showComparison && (
                      <button
                        onClick={() => toggleComparePlan(plan)}
                        className={`flex-1 text-sm px-3 py-1 rounded transition-all ${
                          comparePlans.some(p => p.name === plan.name)
                            ? 'bg-blue-600 text-white'
                            : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                        }`}
                      >
                        {comparePlans.some(p => p.name === plan.name) ? '✓ 選中' : '選擇'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Charts Section - 2/3 width */}
          <div className="lg:col-span-2 space-y-6">
            {/* Asset Trend Chart */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-stone-200">
              <h3 className="text-lg font-serif font-bold mb-6 text-stone-900">資產趨勢模擬 (萬) - {params.startAge} 歲至 100 歲</h3>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timelineData}>
                    <defs>
                      <linearGradient id="colorStock" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#92400e" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#92400e" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorCash" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#d97706" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#d97706" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
                    <XAxis dataKey="age" label={{ value: '年齡', position: 'insideBottomRight', offset: -5 }} />
                    <YAxis />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', backgroundColor: '#faf8f3', color: '#292524' }}
                      formatter={(value) => [`${value} 萬`]}
                    />
                    <Legend />
                    <Area type="monotone" dataKey="stock" name="股市資產" stroke="#92400e" fillOpacity={1} fill="url(#colorStock)" strokeWidth={2} />
                    <Area type="monotone" dataKey="savings" name="儲蓄險" stroke="#78716c" fill="#e7e5e4" fillOpacity={0.3} />
                    <Area type="monotone" dataKey="cash" name="現金/緩衝金" stroke="#d97706" fill="url(#colorCash)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-amber-900 to-amber-800 text-white p-6 rounded-xl shadow-lg">
                <p className="text-amber-100 text-sm mb-2">100 歲預計遺產總值</p>
                <h4 className="text-4xl font-serif font-bold">{currentData?.total ?? 0} <span className="text-xl font-normal">萬</span></h4>
                <div className="mt-4 pt-4 border-t border-amber-700 flex justify-between text-sm">
                  <span>含房產市值 1,000+ 萬</span>
                  <span className="flex items-center gap-1"><ShieldCheck size={14}/> 財務穩健</span>
                </div>
              </div>
              <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm flex flex-col justify-center">
                <p className="text-stone-400 text-sm mb-2">47 歲退休時資產總值</p>
                <h4 className="text-3xl font-bold text-stone-900">{retirementStartData?.total ?? 0} <span className="text-lg font-normal text-stone-600">萬</span></h4>
                <p className="text-xs text-stone-400 mt-2">包含股市、現金、儲蓄險</p>
              </div>
            </div>
          </div>

          {/* Sidebar - 1/3 width */}
          <div className="space-y-6">
            {/* Milestones */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-stone-200">
              <h3 className="font-serif font-bold mb-4 flex items-center gap-2 text-stone-900">
                <AlertCircle size={18} className="text-amber-600"/> 重要里程碑盤點
              </h3>
              <div className="space-y-4">
                {milestones.map((item, idx) => (
                  <div key={idx} className="flex gap-3 items-start group">
                    <div className="mt-1 w-6 h-6 rounded-full bg-stone-100 flex items-center justify-center text-stone-500 text-[10px] group-hover:bg-amber-100 group-hover:text-amber-700 transition-all duration-150">
                      {item.icon}
                    </div>
                    <div>
                      <p className="text-sm font-serif font-bold text-stone-800">{item.age} 歲</p>
                      <p className="text-xs text-stone-500 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Features Summary */}
            <div className="bg-amber-50 border border-amber-200 p-6 rounded-xl">
              <h3 className="text-white font-serif font-bold mb-3 text-sm bg-amber-800 -m-6 p-3 px-6 rounded-t-xl">已啟用的風險因素</h3>
              <div className="space-y-2 mt-4 text-sm">
                {params.medicalEnabled && (
                  <div className="flex items-center gap-2 text-amber-900">
                    <Heart size={14} className="text-red-600" />
                    <span>醫療與長照：{params.medicalAge} 歲，{params.medicalBudget} 萬</span>
                  </div>
                )}
                {params.renovationEnabled && (
                  <div className="flex items-center gap-2 text-amber-900">
                    <Wrench size={14} className="text-orange-600" />
                    <span>房屋修繕：每 {params.renovationInterval} 年，{params.renovationBudget} 萬</span>
                  </div>
                )}
                {params.inflationEnabled && (
                  <div className="flex items-center gap-2 text-amber-900">
                    <TrendingDown size={14} className="text-amber-600" />
                    <span>通膨調整：{(params.inflationRate * 100).toFixed(1)}% / 醫療 {(params.medicalInflationRate * 100).toFixed(1)}%</span>
                  </div>
                )}
                {params.childrenSupportEnabled && (
                  <div className="flex items-center gap-2 text-amber-900">
                    <Users size={14} className="text-blue-600" />
                    <span>子女支援：{params.childrenSupportAge} 歲，{params.childrenSupportBudget} 萬</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 md:px-8 mt-16 text-center text-stone-400 text-sm border-t border-stone-200 pt-8 pb-12">
        <p>© 木質時光 個人理財顧問系統 | 建議每年 1/1 重新盤點資產與規則</p>
      </footer>
    </div>
  );
};

export default RetirementPlanner;
