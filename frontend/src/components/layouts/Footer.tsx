import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">IDStock Analysis</h3>
            <p className="text-sm text-gray-600">
              Platform analisis saham Indonesia dengan AI integration untuk membantu keputusan investasi Anda.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 mb-4">Fitur</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li><Link to="/screener" className="hover:text-primary-600 transition-colors">Stock Screener</Link></li>
              <li><Link to="/backtest" className="hover:text-primary-600 transition-colors">Backtesting</Link></li>
              <li><Link to="/portfolio" className="hover:text-primary-600 transition-colors">Portfolio</Link></li>
              <li><Link to="/watchlist" className="hover:text-primary-600 transition-colors">Watchlist</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 mb-4">Legal</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li><Link to="/disclaimer" className="hover:text-primary-600 transition-colors">Disclaimer</Link></li>
              <li><Link to="/privacy" className="hover:text-primary-600 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-primary-600 transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 mb-4">Kontak</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>Email: support@idstock.com</li>
              <li>Support: 24/7</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t border-gray-200 text-center text-sm text-gray-600">
          <p>&copy; {new Date().getFullYear()} IDStock Analysis. All rights reserved.</p>
          <p className="mt-2 text-xs text-gray-500">
            Disclaimer: Platform ini hanya untuk tujuan edukasi dan analisis, bukan rekomendasi finansial resmi.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;