import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { formatNumber, formatDate } from '@/utils/formatters';
import { DocumentTextIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/common/LoadingSpinner';

interface TaxReport {
  id: string;
  year: number;
  period_start: string;
  period_end: string;
  total_profit: number;
  total_loss: number;
  net_profit_loss: number;
  total_dividends: number;
  tax_obligation: number;
  generated_at: string;
}

const TaxReports: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [reports, setReports] = useState<TaxReport[]>([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchReports();
    }
  }, [isAuthenticated]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ reports: TaxReport[] }>('/tax');
      setReports(response.data.reports);
    } catch (error: any) {
      toast.error('Gagal memuat laporan pajak');
      console.error('Tax reports error:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async () => {
    try {
      setGenerating(true);
      await api.post('/tax/generate', null, { params: { year: selectedYear } });
      toast.success('Laporan pajak berhasil dibuat');
      fetchReports();
    } catch (error: any) {
      toast.error('Gagal membuat laporan pajak');
      console.error('Generate tax report error:', error);
    } finally {
      setGenerating(false);
    }
  };

  const downloadPDF = async (year: number) => {
    try {
      const response = await api.get(`/tax/${year}/export/pdf`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `tax-report-${year}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('PDF berhasil diunduh');
    } catch (error: any) {
      toast.error('Gagal mengunduh PDF');
      console.error('Download PDF error:', error);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Laporan Pajak</h1>
          <p className="mt-2 text-sm text-gray-600">
            Silakan login untuk mengakses laporan pajak
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <LoadingSpinner fullScreen text="Memuat laporan pajak..." />;
  }

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Laporan Pajak</h1>
          <p className="mt-2 text-sm text-gray-600">
            Generate dan download laporan pajak untuk keperluan pelaporan
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            className="input"
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          <button
            onClick={generateReport}
            disabled={generating}
            className="btn-primary"
          >
            {generating ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="card text-center py-12">
          <DocumentTextIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-2">Belum ada laporan pajak</p>
          <p className="text-sm text-gray-500 mb-4">
            Generate laporan pajak untuk tahun yang dipilih
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {reports.map((report) => (
            <div key={report.id} className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-900">
                  Tax Report {report.year}
                </h3>
                <button
                  onClick={() => downloadPDF(report.year)}
                  className="p-2 text-gray-600 hover:text-primary-600"
                  title="Download PDF"
                >
                  <ArrowDownTrayIcon className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Profit:</span>
                  <span className="font-semibold text-success-600">
                    Rp {formatNumber(report.total_profit)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Loss:</span>
                  <span className="font-semibold text-danger-600">
                    Rp {formatNumber(report.total_loss)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-3">
                  <span className="text-gray-600">Net Profit/Loss:</span>
                  <span className={`font-semibold ${
                    report.net_profit_loss >= 0 ? 'text-success-600' : 'text-danger-600'
                  }`}>
                    Rp {formatNumber(report.net_profit_loss)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Dividends:</span>
                  <span className="font-semibold">
                    Rp {formatNumber(report.total_dividends)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-3">
                  <span className="text-gray-600">Tax Obligation:</span>
                  <span className="font-semibold text-primary-600">
                    Rp {formatNumber(report.tax_obligation)}
                  </span>
                </div>
                <div className="text-xs text-gray-500 mt-4">
                  Generated: {formatDate(report.generated_at)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TaxReports;