/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  FileText, 
  Activity, 
  ShieldCheck, 
  CreditCard, 
  ChevronRight,
  TrendingUp,
  Calendar,
  ArrowUpRight,
  Database,
  ChevronDown,
  ArrowLeft,
  Building2,
  Hash,
  Factory,
  BadgeCheck,
  AlertTriangle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface MedicalDevice {
  id: number;
  name: string;
  company: string;
  permitNo: string;
  grade: string;
  date: string;
  hira: string;
  price: string;
  category: string;
}

interface MedicalDeviceDetail {
  name: string;
  company: string;
  permitNo: string;
  permitType: string;
  permitDate: string;
  manufacturer: string;
  itemSerialNo: string;
  trackingManaged: string;
  cancellationType: string;
  cancellationDate: string;
  changedDate: string;
}

interface DashboardSummary {
  total: number;
  topCategory: string;
  highRisk: number;
  insuranceRate: number;
}

interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

type DrugRecallCategory = 'medicine' | 'etc';
type DrugClassificationFilter = 'all' | 'prescription' | 'otc' | 'unclassified';

interface DrugRecall {
  id: number;
  detailPage: number;
  category: string;
  name: string;
  company: string;
  reason: string;
  enforced: string;
  recallCommandDate: string;
  itemSeq: string;
  businessNo: string;
  standardCode: string;
  classification: string;
}

interface DrugRecallDetail extends DrugRecall {
  companyAddress: string;
  companyPhone: string;
  manufactureNo: string;
  manufactureDate: string;
  expiry: string;
  packageUnit: string;
  recallStartDate: string;
  openEndDate: string;
  remark: string;
}

interface DrugRecallSummary {
  total: number;
  latestDate: string;
  enforced: number;
  category: string;
  filteredDate: string;
}

type AppView = 'menu' | 'medical-devices' | 'drug-recalls';

function getPermitNoFromPath() {
  if (typeof window === 'undefined') {
    return null;
  }

  const match = window.location.pathname.match(/^\/device\/(.+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function getDrugRecallDetailFromPath(): { category: DrugRecallCategory; detailPage: number } | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const match = window.location.pathname.match(/^\/drug-recalls\/(medicine|etc)\/(\d+)$/);
  if (!match) {
    return null;
  }

  return {
    category: match[1] as DrugRecallCategory,
    detailPage: Number(match[2]),
  };
}

function getViewFromPath(): AppView {
  if (typeof window === 'undefined') {
    return 'menu';
  }

  if (window.location.pathname === '/medical-devices') {
    return 'medical-devices';
  }

  if (window.location.pathname === '/drug-recalls' || window.location.pathname.startsWith('/drug-recalls/')) {
    return 'drug-recalls';
  }

  return 'menu';
}

export default function App() {
  const today = new Date();
  const currentYear = today.getFullYear();
  const monthCount = today.getMonth() + 1;
  const currentMonth = String(today.getMonth() + 1).padStart(2, '0');
  const [data, setData] = useState<MedicalDevice[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(`${currentYear}-${currentMonth}`);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    pageSize: 100,
    total: 0,
    totalPages: 1,
  });
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [view, setView] = useState<AppView>(() => getViewFromPath());
  const [detailPermitNo, setDetailPermitNo] = useState<string | null>(() => getPermitNoFromPath());
  const [drugRecallCategory, setDrugRecallCategory] = useState<DrugRecallCategory>('medicine');
  const [drugRecallDate, setDrugRecallDate] = useState('');
  const [drugRecallPage, setDrugRecallPage] = useState(1);
  const [drugRecallData, setDrugRecallData] = useState<DrugRecall[]>([]);
  const [drugRecallSummary, setDrugRecallSummary] = useState<DrugRecallSummary | null>(null);
  const [drugRecallPagination, setDrugRecallPagination] = useState<PaginationInfo>({
    page: 1,
    pageSize: 100,
    total: 0,
    totalPages: 1,
  });
  const [drugRecallLoading, setDrugRecallLoading] = useState(false);
  const [drugRecallDetailRef, setDrugRecallDetailRef] = useState<{
    category: DrugRecallCategory;
    detailPage: number;
  } | null>(() => getDrugRecallDetailFromPath());

  const months = useMemo(
    () =>
      Array.from({ length: monthCount }, (_, index) => {
        const month = String(index + 1).padStart(2, '0');
        return {
          label: `${currentYear}년 ${month}월`,
          value: `${currentYear}-${month}`,
        };
      }).reverse(),
    [currentYear, monthCount]
  );

  useEffect(() => {
    const handlePopState = () => {
      setDetailPermitNo(getPermitNoFromPath());
      const recallDetail = getDrugRecallDetailFromPath();
      setDrugRecallDetailRef(recallDetail);
      if (recallDetail) {
        setDrugRecallCategory(recallDetail.category);
      }
      setView(getViewFromPath());
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const openDetail = (permitNo: string) => {
    if (!permitNo) {
      return;
    }

    window.history.pushState({}, '', `/device/${encodeURIComponent(permitNo)}`);
    setDetailPermitNo(permitNo);
  };

  const openDrugRecallDetail = (category: DrugRecallCategory, detailPage: number) => {
    window.history.pushState({}, '', `/drug-recalls/${category}/${detailPage}`);
    setDrugRecallCategory(category);
    setDrugRecallDetailRef({ category, detailPage });
    setView('drug-recalls');
  };

  const closeDrugRecallDetail = () => {
    window.history.pushState({}, '', '/drug-recalls');
    setDrugRecallDetailRef(null);
    setView('drug-recalls');
  };

  const closeDetail = () => {
    window.history.pushState({}, '', '/medical-devices');
    setDetailPermitNo(null);
    setView('medical-devices');
  };

  const goHome = () => {
    window.history.pushState({}, '', '/');
    setDetailPermitNo(null);
    setDrugRecallDetailRef(null);
    setView('menu');
  };

  const openMedicalDevices = () => {
    window.history.pushState({}, '', '/medical-devices');
    setDetailPermitNo(null);
    setDrugRecallDetailRef(null);
    setView('medical-devices');
  };

  const openDrugRecalls = () => {
    window.history.pushState({}, '', '/drug-recalls');
    setDetailPermitNo(null);
    setDrugRecallDetailRef(null);
    setView('drug-recalls');
  };

  useEffect(() => {
    if (view !== 'medical-devices') {
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/v1/monthly-report?month=${selectedMonth}&page=${currentPage}`);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const json = await response.json();
        
        if (json && json.status === 'success') {
          setData(json.data || []);
          setSummary(json.summary || null);
          setPagination(json.pagination || {
            page: currentPage,
            pageSize: 100,
            total: json.summary?.total || 0,
            totalPages: 1,
          });
        } else {
          console.error('Invalid API response format:', json);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedMonth, currentPage, view]);

  useEffect(() => {
    if (view !== 'drug-recalls' || drugRecallDetailRef) {
      return;
    }

    const fetchDrugRecalls = async () => {
      setDrugRecallLoading(true);

      try {
        const query = new URLSearchParams({
          category: drugRecallCategory,
          page: String(drugRecallPage),
        });
        if (drugRecallDate) {
          query.set('date', drugRecallDate);
        }

        const response = await fetch(`/api/v1/drug-recalls?${query.toString()}`);
        const json = await response.json();

        if (!response.ok || json.status !== 'success') {
          throw new Error(json.message || `HTTP error! status: ${response.status}`);
        }

        setDrugRecallData(json.data || []);
        setDrugRecallSummary(json.summary || null);
        setDrugRecallPagination(json.pagination || {
          page: drugRecallPage,
          pageSize: 100,
          total: json.summary?.total || 0,
          totalPages: 1,
        });
      } catch (error) {
        console.error('Failed to fetch drug recall data:', error);
        setDrugRecallData([]);
        setDrugRecallSummary(null);
        setDrugRecallPagination({
          page: drugRecallPage,
          pageSize: 100,
          total: 0,
          totalPages: 1,
        });
      } finally {
        setDrugRecallLoading(false);
      }
    };

    fetchDrugRecalls();
  }, [drugRecallCategory, drugRecallDate, drugRecallPage, drugRecallDetailRef, view]);

  const filteredData = useMemo(() => {
    return data.filter(item => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.company.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  const firstVisibleItem = data.length > 0 ? (pagination.page - 1) * pagination.pageSize + 1 : 0;
  const lastVisibleItem = data.length > 0 ? firstVisibleItem + data.length - 1 : 0;
  const canGoPrev = pagination.page > 1 && !loading;
  const canGoNext = pagination.page < pagination.totalPages && !loading;

  if (detailPermitNo) {
    return (
      <DeviceDetailPage
        permitNo={detailPermitNo}
        onBack={closeDetail}
        onHome={goHome}
        onOpenMedicalDevices={openMedicalDevices}
        onOpenDrugRecalls={openDrugRecalls}
      />
    );
  }

  if (view === 'menu') {
    return <MainMenuPage onOpenMedicalDevices={openMedicalDevices} onOpenDrugRecalls={openDrugRecalls} />;
  }

  if (view === 'drug-recalls') {
    if (drugRecallDetailRef) {
      return (
        <DrugRecallDetailPage
          category={drugRecallDetailRef.category}
          detailPage={drugRecallDetailRef.detailPage}
          onBack={closeDrugRecallDetail}
          onHome={goHome}
          onOpenMedicalDevices={openMedicalDevices}
          onOpenDrugRecalls={openDrugRecalls}
        />
      );
    }

    return (
      <DrugRecallsPage
        onBack={goHome}
        onOpenMedicalDevices={openMedicalDevices}
        onOpenDrugRecalls={openDrugRecalls}
        category={drugRecallCategory}
        onCategoryChange={(category) => {
          setDrugRecallCategory(category);
          setDrugRecallPage(1);
        }}
        selectedDate={drugRecallDate}
        onDateChange={(date) => {
          setDrugRecallDate(date);
          setDrugRecallPage(1);
        }}
        recalls={drugRecallData}
        summary={drugRecallSummary}
        pagination={drugRecallPagination}
        loading={drugRecallLoading}
        onPageChange={setDrugRecallPage}
        onOpenDetail={openDrugRecallDetail}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20 selection:bg-blue-100 selection:text-blue-900">
      {/* Navigation - Geometric Balance Style */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <button onClick={goHome} className="flex items-center space-x-3 group cursor-pointer">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-100 group-hover:rotate-12 transition-transform duration-300">
              <Activity size={18} strokeWidth={2.5} />
            </div>
            <span className="font-black text-xl tracking-tighter text-slate-900">MediReport</span>
          </button>
          <TopNavActions
            active="medical-devices"
            onOpenMedicalDevices={openMedicalDevices}
            onOpenDrugRecalls={openDrugRecalls}
          />
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10 lg:py-14 animate-in fade-in duration-700">
        {/* Header Section */}
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-slate-200 pb-10">
          <div className="space-y-3">
            <button
              onClick={goHome}
              className="inline-flex items-center gap-2 text-sm font-black text-slate-400 hover:text-blue-600 transition-colors mb-3"
            >
              <ArrowLeft size={18} />
              Menu
            </button>
            <div className="flex items-center gap-3">
              <span className="bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded tracking-widest uppercase">System MVP</span>
              <div className="h-px bg-slate-200 flex-1 min-w-[40px] md:hidden" />
            </div>
            <h1 className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tighter leading-none">
              월간 의료기기 <br className="sm:hidden" /> 허가 리포트
            </h1>
            <p className="text-slate-500 font-medium text-base max-w-xl">
              식품의약품안전처 & 건강보험심사평가원의 데이터를 실시간으로 연계하여 <br className="hidden lg:block" /> 
              보험 급여 현황과 인허가 트렌드를 분석하는 통합 대시보드입니다.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <button 
                onClick={() => setIsMonthPickerOpen(!isMonthPickerOpen)}
                className="bg-white px-5 py-3 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center hover:border-blue-400 transition-all cursor-pointer group w-full sm:w-[220px]"
              >
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Calendar size={10} /> Select Period</span>
                  <ChevronDown size={12} className={cn("transition-transform", isMonthPickerOpen && "rotate-180")} />
                </span>
                <span className="font-black text-blue-600 text-lg tracking-tight tabular-nums flex items-center justify-between">
                  {months.find(m => m.value === selectedMonth)?.label}
                </span>
              </button>

              <AnimatePresence>
                {isMonthPickerOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-20"
                  >
                    {months.map((m) => (
                      <button
                        key={m.value}
                        onClick={() => {
                          setSelectedMonth(m.value);
                          setCurrentPage(1);
                          setIsMonthPickerOpen(false);
                        }}
                        className={cn(
                          "w-full text-left px-5 py-3 text-sm font-bold transition-colors hover:bg-slate-50",
                          selectedMonth === m.value ? "text-blue-600 bg-blue-50/50" : "text-slate-600"
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Stats Grid - Celebrated Structure */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <StatCard 
            icon={<FileText size={22}/>} 
            label="신규 허가 건수" 
            value={summary?.total ? summary.total + "건" : "-"} 
            trend="+12.4%"
            isPositive
            color="text-blue-600"
            bgColor="bg-blue-50"
          />
          <StatCard 
            icon={<TrendingUp size={22}/>} 
            label="최다 허가 분야" 
            value={summary?.topCategory || "-"} 
            trend="Softwares"
            color="text-emerald-600"
            bgColor="bg-emerald-50"
          />
          <StatCard 
            icon={<ShieldCheck size={22}/>} 
            label="허가구분 4" 
            value={summary?.highRisk ? summary.highRisk + "건" : "-"} 
            trend="MFDS CODE"
            isPositive={false}
            color="text-rose-600"
            bgColor="bg-rose-50"
          />
          <StatCard 
            icon={<CreditCard size={22}/>} 
            label="보험 등재율" 
            value={summary?.insuranceRate ? summary.insuranceRate + "%" : "미연계"} 
            trend="HIRA"
            isPositive
            color="text-purple-600"
            bgColor="bg-purple-50"
          />
        </div>

        {/* Table Section - The core data-grid */}
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <Database className="text-blue-600" size={24} />
                {months.find(m => m.value === selectedMonth)?.label} 상세 허가 품목 리스트
              </h2>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest pl-9">
                Latest MFDS & HIRA Integrated Records
              </p>
            </div>

            <div className="flex items-center space-x-3 w-full lg:w-auto">
              <div className="relative flex-1 lg:w-80 group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} />
                <input 
                  type="text" 
                  placeholder="품목명 또는 업체명으로 필터링..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-400 placeholder:text-slate-300 transition-all shadow-sm"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[32px] shadow-2xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">Medical Product & Manufacturer</th>
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">Benefit Status</th>
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-right">Price Cap (KRW)</th>
                    <th className="px-8 py-6"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-8 py-24 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-9 h-9 border-4 border-blue-600 border-t-transparent rounded-full"
                          />
                          <p className="font-black text-slate-300 uppercase tracking-widest text-sm">Loading approval records</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <AnimatePresence mode="popLayout">
                      {filteredData.map((item) => (
                        <motion.tr 
                          key={item.permitNo || item.id}
                          layout
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          tabIndex={0}
                          onClick={() => openDetail(item.permitNo)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              openDetail(item.permitNo);
                            }
                          }}
                          className="group hover:bg-slate-50/80 transition-all cursor-pointer relative"
                        >
                          <td className="px-8 py-6 whitespace-nowrap">
                            <div className="flex flex-col">
                              <span className="text-xs font-black text-slate-300 uppercase tracking-tighter mb-0.5">PERMIT</span>
                              <span className="text-[13px] font-black text-slate-900 tabular-nums tracking-tight">{item.date}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex flex-col">
                              <div className="flex items-center gap-2 mb-1.5">
                                <span className="text-base font-black text-slate-900 group-hover:text-blue-600 transition-colors leading-tight">{item.name}</span>
                                <ArrowUpRight size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-all -translate-x-1 group-hover:translate-x-0" />
                              </div>
                              <div className="flex items-center space-x-3">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.company}</span>
                                <span className="w-1.5 h-1.5 bg-slate-200 rounded-full" />
                                <span className={cn(
                                  "text-[9px] px-2 py-0.5 rounded font-black tracking-widest uppercase transition-all",
                                  getGradeStyles(item.grade)
                                )}>
                                  {item.grade}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap text-center">
                            <span className={cn(
                              "inline-flex items-center justify-center min-w-[60px] px-2.5 py-1.5 rounded-lg text-[10px] font-black tracking-widest uppercase",
                              item.hira === '급여'
                                ? "bg-blue-600 text-white shadow-lg shadow-blue-100" 
                                : "bg-slate-100 text-slate-400"
                            )}>
                              {item.hira}
                            </span>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap text-right">
                            <span className="text-sm font-black text-slate-900 tabular-nums tracking-tighter">
                              {item.price}
                            </span>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap text-right">
                            <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-slate-200 group-hover:text-blue-600 group-hover:shadow-md transition-all">
                              <ChevronRight size={18} strokeWidth={3} />
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  )}
                  {!loading && filteredData.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-8 py-32 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                            <Search size={32} />
                          </div>
                          <p className="font-black text-slate-300 uppercase tracking-widest text-sm">No Results matching your search</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Table Footer / Pagination - Geometric Style */}
            <div className="px-8 py-6 bg-slate-50/30 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                총 {pagination.total || summary?.total || filteredData.length}건 중 {firstVisibleItem}-{lastVisibleItem}건 표시 · {pagination.page}/{pagination.totalPages} 페이지
              </span>
              <div className="flex gap-2">
                <button
                  disabled={!canGoPrev}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  className={cn(
                    "px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    canGoPrev
                      ? "text-slate-900 shadow-sm border-b-4 active:border-b active:translate-y-0.5 hover:border-blue-200"
                      : "text-slate-300 cursor-not-allowed"
                  )}
                >
                  Prev
                </button>
                <button
                  disabled={!canGoNext}
                  onClick={() => setCurrentPage((page) => Math.min(pagination.totalPages, page + 1))}
                  className={cn(
                    "px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    canGoNext
                      ? "text-slate-900 shadow-sm border-b-4 active:border-b active:translate-y-0.5 hover:border-blue-200"
                      : "text-slate-300 cursor-not-allowed"
                  )}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function MainMenuPage({
  onOpenMedicalDevices,
  onOpenDrugRecalls,
}: {
  onOpenMedicalDevices: () => void;
  onOpenDrugRecalls: () => void;
}) {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-100">
              <Activity size={18} strokeWidth={2.5} />
            </div>
            <span className="font-black text-xl tracking-tighter text-slate-900">MediReport</span>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-14 lg:py-20 animate-in fade-in duration-700">
        <header className="border-b border-slate-200 pb-10 mb-10">
          <span className="inline-flex bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded tracking-widest uppercase mb-4">
            DATA DASHBOARD
          </span>
          <h1 className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tighter leading-tight mb-4">
            MediReport
          </h1>
          <p className="text-slate-500 font-medium text-base max-w-2xl">
            식품의약품안전처 공공데이터를 기준으로 의료기기 허가 정보와 의약품 회수·판매중지 정보를 확인합니다.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <MenuOption
            index="01"
            title="의료기기 허가 정보"
            description="월별 의료기기 허가 목록과 허가기본정보를 조회합니다."
            icon={<Database size={24} />}
            onClick={onOpenMedicalDevices}
          />
          <MenuOption
            index="02"
            title="식품의약품안전처_의약품 회수·판매중지 정보"
            description="일자별 의약품 회수 및 판매중지 정보를 조회합니다."
            icon={<AlertTriangle size={24} />}
            onClick={onOpenDrugRecalls}
          />
        </section>
      </main>
    </div>
  );
}

function MenuOption({
  index,
  title,
  description,
  icon,
  onClick,
}: {
  index: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group bg-white border border-slate-200 rounded-2xl p-6 text-left shadow-sm hover:shadow-xl hover:shadow-slate-200/60 hover:-translate-y-0.5 transition-all"
    >
      <div className="flex items-start justify-between gap-5 mb-8">
        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center group-hover:rotate-6 transition-transform">
          {icon}
        </div>
        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{index}</span>
      </div>
      <h2 className="text-xl font-black text-slate-900 tracking-tight mb-3 leading-snug">{title}</h2>
      <p className="text-sm font-semibold text-slate-500 leading-relaxed mb-6">{description}</p>
      <div className="inline-flex items-center gap-2 text-xs font-black text-blue-600 uppercase tracking-widest">
        Enter
        <ChevronRight size={16} strokeWidth={3} className="group-hover:translate-x-1 transition-transform" />
      </div>
    </button>
  );
}

function TopNavActions({
  active,
  onOpenMedicalDevices,
  onOpenDrugRecalls,
}: {
  active?: AppView;
  onOpenMedicalDevices: () => void;
  onOpenDrugRecalls: () => void;
}) {
  return (
    <div className="hidden md:flex items-center gap-2">
      <button
        onClick={onOpenMedicalDevices}
        className={cn(
          "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all",
          active === 'medical-devices'
            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
            : "bg-white text-slate-500 border-slate-200 hover:text-blue-600 hover:border-blue-200"
        )}
      >
        의료기기허가정보
      </button>
      <button
        onClick={onOpenDrugRecalls}
        className={cn(
          "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all",
          active === 'drug-recalls'
            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
            : "bg-white text-slate-500 border-slate-200 hover:text-blue-600 hover:border-blue-200"
        )}
      >
        의약품회수, 판매중지 정보
      </button>
    </div>
  );
}

function DrugRecallsPage({
  onBack,
  onOpenMedicalDevices,
  onOpenDrugRecalls,
  category,
  onCategoryChange,
  selectedDate,
  onDateChange,
  recalls,
  summary,
  pagination,
  loading,
  onPageChange,
  onOpenDetail,
}: {
  onBack: () => void;
  onOpenMedicalDevices: () => void;
  onOpenDrugRecalls: () => void;
  category: DrugRecallCategory;
  onCategoryChange: (category: DrugRecallCategory) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  recalls: DrugRecall[];
  summary: DrugRecallSummary | null;
  pagination: PaginationInfo;
  loading: boolean;
  onPageChange: (page: number) => void;
  onOpenDetail: (category: DrugRecallCategory, detailPage: number) => void;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [classificationFilter, setClassificationFilter] = useState<DrugClassificationFilter>('all');

  const filteredRecalls = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return recalls.filter((item) => {
      const matchesSearch =
        !keyword ||
        item.name.toLowerCase().includes(keyword) ||
        item.company.toLowerCase().includes(keyword);
      const classification = item.classification || '미분류';
      const matchesClassification =
        classificationFilter === 'all' ||
        (classificationFilter === 'prescription' && classification === '전문의약품') ||
        (classificationFilter === 'otc' && classification === '일반의약품') ||
        (classificationFilter === 'unclassified' && classification === '미분류');

      return matchesSearch && matchesClassification;
    });
  }, [classificationFilter, recalls, searchTerm]);

  const firstVisibleItem = filteredRecalls.length > 0 ? (pagination.page - 1) * pagination.pageSize + 1 : 0;
  const lastVisibleItem = filteredRecalls.length > 0 ? firstVisibleItem + filteredRecalls.length - 1 : 0;
  const canGoPrev = pagination.page > 1 && !loading;
  const canGoNext = pagination.page < pagination.totalPages && !loading;

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20 selection:bg-blue-100 selection:text-blue-900">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center space-x-3 group cursor-pointer">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-100 group-hover:rotate-12 transition-transform duration-300">
              <Activity size={18} strokeWidth={2.5} />
            </div>
            <span className="font-black text-xl tracking-tighter text-slate-900">MediReport</span>
          </button>
          <TopNavActions
            active="drug-recalls"
            onOpenMedicalDevices={onOpenMedicalDevices}
            onOpenDrugRecalls={onOpenDrugRecalls}
          />
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10 lg:py-14 animate-in fade-in duration-700">
        <header className="mb-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8 border-b border-slate-200 pb-10">
          <div className="space-y-3">
            <button
              onClick={onBack}
              className="flex w-fit items-center gap-2 text-sm font-black text-slate-400 hover:text-blue-600 transition-colors mb-4"
            >
              <ArrowLeft size={18} />
              Menu
            </button>
            <span className="inline-flex bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded tracking-widest uppercase">
              MFDS RECALL
            </span>
            <h1 className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tighter leading-none">
              의약품 회수·판매중지 <br className="sm:hidden" /> 정보
            </h1>
            <p className="text-slate-500 font-medium text-base max-w-2xl">
              식품의약품안전처 공공데이터를 연결해 의약품 및 의약품외 회수·판매중지 처분 정보를 일자별로 확인합니다.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-1 shadow-sm flex">
              {([
                ['medicine', '의약품'],
                ['etc', '의약품외'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => onCategoryChange(value)}
                  className={cn(
                    "px-5 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all",
                    category === value ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-blue-600"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="bg-white px-5 py-3 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <Calendar size={10} />
                회수명령일자
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => onDateChange(event.target.value)}
                className="font-black text-blue-600 text-base tracking-tight bg-transparent outline-none"
              />
            </div>
            {selectedDate && (
              <button
                onClick={() => onDateChange('')}
                className="px-4 py-3 bg-white border border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all"
              >
                전체보기
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
          <StatCard
            icon={<AlertTriangle size={22} />}
            label="조회 건수"
            value={summary?.total ? `${summary.total}건` : recalls.length ? `${recalls.length}건` : '-'}
            trend={summary?.category || 'MFDS'}
            color="text-rose-600"
            bgColor="bg-rose-50"
          />
          <StatCard
            icon={<ShieldCheck size={22} />}
            label="강제 회수"
            value={summary ? `${summary.enforced}건` : '-'}
            trend="ENFORCED"
            color="text-amber-600"
            bgColor="bg-amber-50"
          />
          <StatCard
            icon={<Calendar size={22} />}
            label={selectedDate ? '선택 일자' : '최근 명령일'}
            value={selectedDate || summary?.latestDate || '-'}
            trend={selectedDate ? 'FILTERED' : 'LATEST'}
            color="text-blue-600"
            bgColor="bg-blue-50"
          />
        </div>

        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <Database className="text-blue-600" size={24} />
                회수·판매중지 목록
              </h2>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest pl-9">
                MFDS Recall and Sales Suspension Records
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <div className="relative flex-1 lg:w-72 group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} />
                <input
                  type="text"
                  placeholder="제품명 또는 제약회사 검색"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-400 placeholder:text-slate-300 transition-all shadow-sm"
                />
              </div>
              {category === 'medicine' && (
                <div className="bg-white border border-slate-200 rounded-2xl p-1 shadow-sm flex overflow-x-auto">
                  {([
                    ['all', '전체'],
                    ['prescription', '전문'],
                    ['otc', '일반'],
                    ['unclassified', '미분류'],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      onClick={() => setClassificationFilter(value)}
                      className={cn(
                        "px-4 py-2.5 rounded-xl text-[10px] font-black tracking-widest whitespace-nowrap transition-all",
                        classificationFilter === value
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-slate-400 hover:text-blue-600"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-[32px] shadow-2xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">Product & Company</th>
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">Classification</th>
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">Recall Reason</th>
                    <th className="px-8 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">Type</th>
                    <th className="px-8 py-6"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-24 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-9 h-9 border-4 border-blue-600 border-t-transparent rounded-full"
                          />
                          <p className="font-black text-slate-300 uppercase tracking-widest text-sm">Loading recall records</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <AnimatePresence mode="popLayout">
                      {filteredRecalls.map((item) => (
                        <motion.tr
                          key={`${category}-${item.detailPage}`}
                          layout
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          tabIndex={0}
                          onClick={() => onOpenDetail(category, item.detailPage)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              onOpenDetail(category, item.detailPage);
                            }
                          }}
                          className="group hover:bg-slate-50/80 transition-all cursor-pointer"
                        >
                          <td className="px-8 py-6 whitespace-nowrap">
                            <span className="text-[13px] font-black text-slate-900 tabular-nums tracking-tight">
                              {item.recallCommandDate}
                            </span>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex flex-col">
                              <div className="flex items-center gap-2 mb-1.5">
                                <span className="text-base font-black text-slate-900 group-hover:text-blue-600 transition-colors leading-tight">
                                  {item.name}
                                </span>
                                <ArrowUpRight size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-all -translate-x-1 group-hover:translate-x-0" />
                              </div>
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.company}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap text-center">
                            {category === 'medicine' ? (
                              <span className={cn(
                                "inline-flex items-center justify-center min-w-[76px] px-2.5 py-1.5 rounded-lg text-[10px] font-black",
                                item.classification === '전문의약품'
                                  ? "bg-blue-50 text-blue-600 border border-blue-100"
                                  : item.classification === '일반의약품'
                                    ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                                    : "bg-slate-100 text-slate-400"
                              )}>
                                {item.classification || '미분류'}
                              </span>
                            ) : (
                              <span className="text-xs font-black text-slate-300">-</span>
                            )}
                          </td>
                          <td className="px-8 py-6 min-w-[320px]">
                            <p className="text-sm font-semibold text-slate-500 line-clamp-2">{item.reason}</p>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap text-center">
                            <span className={cn(
                              "inline-flex items-center justify-center min-w-[58px] px-2.5 py-1.5 rounded-lg text-[10px] font-black tracking-widest",
                              item.enforced === '강제' ? "bg-rose-50 text-rose-600 border border-rose-100" : "bg-slate-100 text-slate-400"
                            )}>
                              {item.enforced}
                            </span>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap text-right">
                            <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-center text-slate-200 group-hover:text-blue-600 group-hover:shadow-md transition-all">
                              <ChevronRight size={18} strokeWidth={3} />
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  )}
                  {!loading && filteredRecalls.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-8 py-32 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                            <Search size={32} />
                          </div>
                          <p className="font-black text-slate-300 uppercase tracking-widest text-sm">No recall records found</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-8 py-6 bg-slate-50/30 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                총 {pagination.total}건 중 {firstVisibleItem}-{lastVisibleItem}건 표시 · {pagination.page}/{pagination.totalPages} 페이지
              </span>
              <div className="flex gap-2">
                <button
                  disabled={!canGoPrev}
                  onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
                  className={cn(
                    "px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    canGoPrev ? "text-slate-900 shadow-sm border-b-4 active:border-b active:translate-y-0.5 hover:border-blue-200" : "text-slate-300 cursor-not-allowed"
                  )}
                >
                  Prev
                </button>
                <button
                  disabled={!canGoNext}
                  onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
                  className={cn(
                    "px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    canGoNext ? "text-slate-900 shadow-sm border-b-4 active:border-b active:translate-y-0.5 hover:border-blue-200" : "text-slate-300 cursor-not-allowed"
                  )}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function DrugRecallDetailPage({
  category,
  detailPage,
  onBack,
  onHome,
  onOpenMedicalDevices,
  onOpenDrugRecalls,
}: {
  category: DrugRecallCategory;
  detailPage: number;
  onBack: () => void;
  onHome: () => void;
  onOpenMedicalDevices: () => void;
  onOpenDrugRecalls: () => void;
}) {
  const [detail, setDetail] = useState<DrugRecallDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams({
          category,
          detailPage: String(detailPage),
        });
        const response = await fetch(`/api/v1/drug-recall-detail?${query.toString()}`);
        const json = await response.json();

        if (!response.ok || json.status !== 'success') {
          throw new Error(json.message || `HTTP error! status: ${response.status}`);
        }

        setDetail(json.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '상세 정보를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [category, detailPage]);

  const fields = detail
    ? [
        { label: '분류', value: detail.category, icon: <Database size={18} /> },
        { label: '회수명령일자', value: detail.recallCommandDate, icon: <Calendar size={18} /> },
        { label: '회수 구분', value: detail.enforced, icon: <ShieldCheck size={18} /> },
        { label: '업체명', value: detail.company, icon: <Building2 size={18} /> },
        { label: '업체 전화번호', value: detail.companyPhone, icon: <Activity size={18} /> },
        { label: '사업자등록번호', value: detail.businessNo, icon: <Hash size={18} /> },
        { label: '품목기준코드', value: detail.standardCode, icon: <FileText size={18} /> },
        { label: '제조번호', value: detail.manufactureNo, icon: <Factory size={18} /> },
        { label: '제조일자', value: detail.manufactureDate, icon: <Calendar size={18} /> },
        { label: '사용기한', value: detail.expiry, icon: <BadgeCheck size={18} /> },
        { label: '포장단위', value: detail.packageUnit, icon: <CreditCard size={18} /> },
        { label: '공개종료일', value: detail.openEndDate, icon: <Calendar size={18} /> },
        { label: '업체 주소', value: detail.companyAddress, icon: <Building2 size={18} /> },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20 selection:bg-blue-100 selection:text-blue-900">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <button onClick={onHome} className="flex items-center space-x-3 group cursor-pointer">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-100 group-hover:rotate-12 transition-transform duration-300">
              <Activity size={18} strokeWidth={2.5} />
            </div>
            <span className="font-black text-xl tracking-tighter text-slate-900">MediReport</span>
          </button>
          <TopNavActions
            active="drug-recalls"
            onOpenMedicalDevices={onOpenMedicalDevices}
            onOpenDrugRecalls={onOpenDrugRecalls}
          />
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10 lg:py-14 animate-in fade-in duration-700">
        {loading && (
          <div className="min-h-[420px] flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full"
            />
          </div>
        )}

        {!loading && error && (
          <div className="bg-white border border-rose-100 rounded-[28px] p-10 shadow-sm">
            <p className="text-sm font-black text-rose-600 uppercase tracking-widest mb-3">Detail Load Failed</p>
            <h1 className="text-3xl font-black tracking-tight mb-4">회수 상세 정보를 찾지 못했습니다</h1>
            <p className="text-slate-500 font-semibold">{error}</p>
          </div>
        )}

        {!loading && detail && (
          <div className="space-y-8">
            <header className="border-b border-slate-200 pb-8">
              <button
                onClick={onBack}
                className="inline-flex items-center gap-2 text-sm font-black text-slate-400 hover:text-blue-600 transition-colors mb-8"
              >
                <ArrowLeft size={18} />
                회수·판매중지 목록으로 돌아가기
              </button>
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-3">
                  <span className="inline-flex w-fit bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded tracking-widest uppercase">
                    MFDS RECALL DETAIL
                  </span>
                  <h1 className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tighter leading-tight">
                    {detail.name}
                  </h1>
                  <p className="text-slate-500 font-bold">{detail.company}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-sm">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Item Seq.</p>
                  <p className="text-lg font-black text-blue-600 tracking-tight">{detail.itemSeq}</p>
                </div>
              </div>
            </header>

            <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-sm">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Recall Reason</p>
              <p className="text-lg font-black text-slate-900 leading-relaxed">{detail.reason}</p>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {fields.map((field) => (
                <DetailField key={field.label} label={field.label} value={field.value} icon={field.icon} />
              ))}
            </section>

            {detail.remark !== '-' && (
              <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-sm">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Remark</p>
                <p className="text-base font-bold text-slate-600 leading-relaxed">{detail.remark}</p>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function DeviceDetailPage({
  permitNo,
  onBack,
  onHome,
  onOpenMedicalDevices,
  onOpenDrugRecalls,
}: {
  permitNo: string;
  onBack: () => void;
  onHome: () => void;
  onOpenMedicalDevices: () => void;
  onOpenDrugRecalls: () => void;
}) {
  const [detail, setDetail] = useState<MedicalDeviceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`/api/v1/device-detail?permitNo=${encodeURIComponent(permitNo)}`);
        const json = await response.json();

        if (!response.ok || json.status !== 'success') {
          throw new Error(json.message || `HTTP error! status: ${response.status}`);
        }

        setDetail(json.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '상세 정보를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [permitNo]);

  const fields = detail
    ? [
        { label: '품목허가번호', value: detail.permitNo, icon: <Hash size={18} /> },
        { label: '허가구분', value: detail.permitType, icon: <BadgeCheck size={18} /> },
        { label: '허가일자', value: detail.permitDate, icon: <Calendar size={18} /> },
        { label: '업체명', value: detail.company, icon: <Building2 size={18} /> },
        { label: '제조원', value: detail.manufacturer, icon: <Factory size={18} /> },
        { label: '품목일련번호', value: detail.itemSerialNo, icon: <Database size={18} /> },
        { label: '추적관리대상', value: detail.trackingManaged, icon: <ShieldCheck size={18} /> },
        { label: '취소/취하 구분', value: detail.cancellationType, icon: <FileText size={18} /> },
        { label: '취소/취하 일자', value: detail.cancellationDate, icon: <Calendar size={18} /> },
        { label: '최종변경일', value: detail.changedDate, icon: <Activity size={18} /> },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20 selection:bg-blue-100 selection:text-blue-900">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <button onClick={onHome} className="flex items-center space-x-3 group cursor-pointer">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-100 group-hover:rotate-12 transition-transform duration-300">
              <Activity size={18} strokeWidth={2.5} />
            </div>
            <span className="font-black text-xl tracking-tighter text-slate-900">MediReport</span>
          </button>
          <TopNavActions
            active="medical-devices"
            onOpenMedicalDevices={onOpenMedicalDevices}
            onOpenDrugRecalls={onOpenDrugRecalls}
          />
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-10 lg:py-14 animate-in fade-in duration-700">
        {loading && (
          <div className="min-h-[420px] flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full"
            />
          </div>
        )}

        {!loading && error && (
          <div className="bg-white border border-rose-100 rounded-[28px] p-10 shadow-sm">
            <p className="text-sm font-black text-rose-600 uppercase tracking-widest mb-3">Detail Load Failed</p>
            <h1 className="text-3xl font-black tracking-tight mb-4">허가상세 정보를 찾지 못했습니다</h1>
            <p className="text-slate-500 font-semibold">{error}</p>
          </div>
        )}

        {!loading && detail && (
          <div className="space-y-8">
            <header className="border-b border-slate-200 pb-8">
              <button
                onClick={onBack}
                className="inline-flex items-center gap-2 text-sm font-black text-slate-400 hover:text-blue-600 transition-colors mb-8"
              >
                <ArrowLeft size={18} />
                월별 허가 목록으로 돌아가기
              </button>
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-3">
                  <span className="inline-flex w-fit bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded tracking-widest uppercase">
                    MFDS APPROVAL DETAIL
                  </span>
                  <h1 className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tighter leading-tight">
                    {detail.name}
                  </h1>
                  <p className="text-slate-500 font-bold">{detail.company}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-sm">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Permit No.</p>
                  <p className="text-lg font-black text-blue-600 tracking-tight">{detail.permitNo}</p>
                </div>
              </div>
            </header>

            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {fields.map((field) => (
                <DetailField key={field.label} label={field.label} value={field.value} icon={field.icon} />
              ))}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

const DetailField: React.FC<{ label: string; value: string; icon: React.ReactNode }> = ({ label, value, icon }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm min-w-0">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
      </div>
      <p className="text-base font-black text-slate-900 leading-snug whitespace-normal break-words [overflow-wrap:anywhere]">
        {value || '-'}
      </p>
    </div>
  );
};

// NavLink Helper
function NavLink({ children, active = false }: { children: React.ReactNode, active?: boolean }) {
  return (
    <button className={cn(
      "text-xs font-black uppercase tracking-widest transition-all relative py-1",
      active ? "text-slate-900" : "text-slate-400 hover:text-blue-600"
    )}>
      {children}
      {active && <motion.div layoutId="navline" className="absolute -bottom-1 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />}
    </button>
  );
}

// Subcomponents - Geometric Balance Refinement
function StatCard({ icon, label, value, trend, isPositive, color, bgColor }: { icon: React.ReactNode, label: string, value: string, trend: string, isPositive?: boolean, color: string, bgColor: string }) {
  return (
    <motion.div 
      whileHover={{ y: -4 }}
      className="bg-white p-7 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-6 group transition-all duration-300 relative overflow-hidden"
    >
      <div className="flex items-start justify-between relative z-10">
        <div className={cn(bgColor, color, "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:rotate-12")}>
          {icon}
        </div>
        <div className={cn(
          "px-2 py-1 rounded-lg text-[9px] font-black tracking-widest uppercase",
          isPositive === true ? "bg-emerald-50 text-emerald-600" : isPositive === false ? "bg-rose-50 text-rose-600" : "bg-slate-50 text-slate-400"
        )}>
          {trend}
        </div>
      </div>
      <div className="relative z-10">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1.5">{label}</p>
        <p className="text-3xl font-black text-slate-900 tracking-tighter tabular-nums leading-none">{value}</p>
      </div>
      
      {/* Background Decor - Geometric Pattern */}
      <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-slate-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
    </motion.div>
  );
}

function getGradeStyles(grade: string) {
  switch (grade) {
    case '허가구분 1': return 'bg-slate-100 text-slate-400 border border-slate-200';
    case '허가구분 2': return 'bg-blue-50 text-blue-600 border border-blue-200';
    case '허가구분 3': return 'bg-amber-50 text-amber-600 border border-amber-200';
    case '허가구분 4': return 'bg-rose-50 text-rose-600 border border-rose-200';
    default: return 'bg-slate-100 text-slate-400';
  }
}
