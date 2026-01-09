import React, { useState } from 'react';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';

interface CustomCriteria {
  field: string;
  operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
  value: number;
}

interface CustomCriteriaBuilderProps {
  criteria: CustomCriteria[];
  onChange: (criteria: CustomCriteria[]) => void;
}

const CustomCriteriaBuilder: React.FC<CustomCriteriaBuilderProps> = ({ criteria, onChange }) => {
  const availableFields = [
    { value: 'price', label: 'Price' },
    { value: 'volume', label: 'Volume' },
    { value: 'pe_ratio', label: 'P/E Ratio' },
    { value: 'pb_ratio', label: 'P/B Ratio' },
    { value: 'roe', label: 'ROE' },
    { value: 'roa', label: 'ROA' },
    { value: 'debt_to_equity', label: 'Debt/Equity' },
    { value: 'dividend_yield', label: 'Dividend Yield' },
    { value: 'rsi', label: 'RSI' },
    { value: 'market_cap', label: 'Market Cap' },
  ];

  const operators = [
    { value: 'gt', label: '>' },
    { value: 'gte', label: '>=' },
    { value: 'eq', label: '=' },
    { value: 'lte', label: '<=' },
    { value: 'lt', label: '<' },
  ];

  const addCriteria = () => {
    onChange([
      ...criteria,
      {
        field: availableFields[0].value,
        operator: 'gt',
        value: 0,
      },
    ]);
  };

  const updateCriteria = (index: number, updates: Partial<CustomCriteria>) => {
    const newCriteria = [...criteria];
    newCriteria[index] = { ...newCriteria[index], ...updates };
    onChange(newCriteria);
  };

  const removeCriteria = (index: number) => {
    onChange(criteria.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Custom Criteria</h3>
        <button
          type="button"
          onClick={addCriteria}
          className="flex items-center space-x-1 text-sm text-primary-600 hover:text-primary-700"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Add Criteria</span>
        </button>
      </div>

      {criteria.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">
          Belum ada custom criteria. Klik "Add Criteria" untuk menambahkan.
        </p>
      ) : (
        <div className="space-y-2">
          {criteria.map((criterion, index) => (
            <div key={index} className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
              <select
                className="input flex-1"
                value={criterion.field}
                onChange={(e) => updateCriteria(index, { field: e.target.value })}
              >
                {availableFields.map((field) => (
                  <option key={field.value} value={field.value}>
                    {field.label}
                  </option>
                ))}
              </select>

              <select
                className="input w-20"
                value={criterion.operator}
                onChange={(e) => updateCriteria(index, { operator: e.target.value as any })}
              >
                {operators.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>

              <input
                type="number"
                className="input w-32"
                value={criterion.value}
                onChange={(e) => updateCriteria(index, { value: parseFloat(e.target.value) || 0 })}
                step="0.01"
              />

              <button
                type="button"
                onClick={() => removeCriteria(index)}
                className="p-1 text-danger-600 hover:text-danger-700"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomCriteriaBuilder;