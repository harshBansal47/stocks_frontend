import React, { useState } from 'react';

interface TableProps {
  title?: string;
  description?: string;
  headers?: string[];
  data?: (React.ReactNode[])[];
  showSearch?: boolean;
  showDownload?: boolean;
  showPagination?: boolean;
  currentPage?: number;
  totalPages?: number;
  onSearch?: (query: string) => void;
  onDownload?: () => void;
  onPageChange?: (page: number) => void;
}

const Table: React.FC<TableProps> = ({
  title = 'Recent Transactions',
  description = 'These are details about the last transactions',
  headers = [],
  data = [],
  showSearch = true,
  showDownload = true,
  showPagination = true,
  currentPage = 1,
  totalPages = 1,
  onSearch,
  onDownload,
  onPageChange,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = () => {
    if (onSearch) onSearch(searchTerm);
  };

  

  return (
    <div className="relative flex flex-col w-full h-full text-gray-700 bg-white shadow-md rounded-xl bg-clip-border">
      <div className="relative mx-4 mt-4 overflow-hidden text-gray-700 bg-white rounded-none bg-clip-border">
        <div className="flex flex-col justify-between gap-8 mb-4 md:flex-row md:items-center">
          <div>
            <h5 className="block font-sans text-xl font-semibold leading-snug text-blue-gray-900">
              {title}
            </h5>
            <p className="mt-1 text-base font-normal text-gray-700">
              {description}
            </p>
          </div>
          {(showSearch || showDownload) && (
            <div className="flex w-full gap-2 md:w-max">
              {showSearch && (
                <div className="w-full md:w-72 relative">
                  <input
                    className="peer h-10 w-full rounded-md border border-blue-gray-200 px-3 pr-10 text-sm text-blue-gray-700 focus:border-2 focus:border-gray-900 focus:outline-none"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <button
                    onClick={handleSearch}
                    className="absolute top-1/2 right-3 transform -translate-y-1/2 text-blue-gray-500"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                    </svg>
                  </button>
                </div>
              )}
              {showDownload && (
                <button
                  className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-xs font-bold uppercase text-white shadow-md hover:shadow-lg transition-all"
                  onClick={onDownload}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  Download
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="p-6 px-0 overflow-auto">
        <table className="w-full table-auto text-left min-w-max">
          <thead>
            <tr>
              {headers.map((header, index) => (
                <th key={index} className="p-4 border-y bg-blue-gray-50/50 text-sm font-normal text-blue-gray-900 opacity-70">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className={`p-4 ${rowIndex !== data.length - 1 ? 'border-b border-blue-gray-50' : ''}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showPagination && onPageChange && totalPages > 1 && (
        <div className="flex items-center justify-between p-4 border-t border-blue-gray-50">
          <button
            className="rounded-lg border border-gray-900 px-4 py-2 text-xs font-bold uppercase text-gray-900 transition-all hover:opacity-75"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          <div className="flex items-center gap-2">
            {Array.from({ length: totalPages }).map((_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  onClick={() => onPageChange(pageNum)}
                  className={`h-8 w-8 rounded-lg text-xs font-medium text-center ${pageNum === currentPage
                    ? 'border border-gray-900'
                    : 'hover:bg-gray-200'
                    }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
          <button
            className="rounded-lg border border-gray-900 px-4 py-2 text-xs font-bold uppercase text-gray-900 transition-all hover:opacity-75"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Table;